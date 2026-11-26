using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using POSSystem.Application.Common;
using POSSystem.Application.Interfaces;
using POSSystem.Infrastructure.Persistence;
using POSSystem.Infrastructure.Repositories;
using POSSystem.Infrastructure.Services;

var builder = WebApplication.CreateBuilder(args);

// ===== MVC / Swagger =====
builder.Services.AddControllers()
    .AddJsonOptions(o =>
    {
        // Xuất mọi DateTime ở UTC kèm 'Z' để frontend đổi đúng giờ địa phương
        o.JsonSerializerOptions.Converters.Add(new POSSystem.API.Json.UtcDateTimeConverter());
        o.JsonSerializerOptions.Converters.Add(new POSSystem.API.Json.NullableUtcDateTimeConverter());
    });
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "Nhập 'Bearer [khoảng trắng] [token_của_bạn]'. Ví dụ: Bearer eyJhbGci...",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" },
                Scheme = "oauth2",
                Name = "Bearer",
                In = ParameterLocation.Header
            },
            new List<string>()
        }
    });
});

// ===== Persistence / DI =====
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection"),
        b => b.MigrationsAssembly("POSSystem.Infrastructure")));

builder.Services.AddScoped(typeof(IGenericRepository<>), typeof(GenericRepository<>));
builder.Services.AddScoped<IInventoryService, InventoryService>();
builder.Services.AddSingleton<IQrCodeService, QrCodeService>();

builder.Services.AddSingleton<IDateTimeHelper>(
    new DateTimeHelper(builder.Configuration["App:TimeZone"] ?? "SE Asia Standard Time"));

builder.Services.AddAutoMapper(
    cfg => { },
    typeof(POSSystem.Application.Mappings.MappingProfile).Assembly);

// ===== JWT =====
var jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("Thiếu cấu hình 'Jwt:Key' trong appsettings.json.");
var jwtKeyBytes = Encoding.UTF8.GetBytes(jwtKey);

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidAudience = builder.Configuration["Jwt:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(jwtKeyBytes)
        };
    });

// ===== Phân quyền theo phạm vi đăng nhập (LoginScope) =====
// "AdminArea": mọi tài khoản vào được khu vực quản trị (LoginScope WEB_ADMIN hoặc BOTH) —
// gồm cả Quản lý, Chủ nhượng quyền và mọi chức vụ quản trị tạo sau này. Loại trừ Thu ngân (POS).
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("AdminArea", policy => policy.RequireAssertion(ctx =>
    {
        var scope = ctx.User.FindFirst("LoginScope")?.Value;
        return scope == "WEB_ADMIN" || scope == "BOTH";
    }));
});

// ===== CORS =====
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
        policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod());
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Không dùng UseHttpsRedirection: dev chạy http, redirect 307 sang https (chưa cấu hình cổng)
// có thể làm mất body của request POST từ React.

app.UseRouting();
app.UseCors("AllowAll");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
