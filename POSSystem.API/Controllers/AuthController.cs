using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using POSSystem.Application.DTOs;
using POSSystem.Application.Interfaces;
using POSSystem.Domain.Entities;
using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Security.Claims;
using System.Text;
using System.Threading.Tasks;

namespace POSSystem.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly IGenericRepository<Employee> _employeeRepository;
        private readonly IGenericRepository<EmployeeRole> _roleRepository;
        private readonly IGenericRepository<Branch> _branchRepository;
        private readonly IConfiguration _configuration;

        public AuthController(
            IGenericRepository<Employee> employeeRepository,
            IGenericRepository<EmployeeRole> roleRepository,
            IGenericRepository<Branch> branchRepository,
            IConfiguration configuration)
        {
            _employeeRepository = employeeRepository;
            _roleRepository = roleRepository;
            _branchRepository = branchRepository;
            _configuration = configuration;
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login(LoginDto dto)
        {
            var employees = await _employeeRepository.FindAsync(
                e => e.Email == dto.Email && e.Status == "ACTIVE");

            var employee = employees.FirstOrDefault();

            if (employee == null || dto.Password != "123456")
            {
                return Unauthorized("Email hoặc Mật khẩu không chính xác.");
            }

            var role = await _roleRepository.GetByIdAsync(employee.RoleId);
            if (role == null)
            {
                return BadRequest("Tài khoản chưa được gán chức vụ hợp lệ. Vui lòng liên hệ quản trị viên.");
            }

            // Phạm vi đăng nhập: "POS", "WEB_ADMIN", "BOTH"
            var loginScope = role.LoginScope ?? string.Empty;
            var needsBranch = loginScope == "POS" || loginScope == "BOTH";

            Branch? branch = null;
            if (employee.BranchId != Guid.Empty)
            {
                branch = await _branchRepository.GetByIdAsync(employee.BranchId);
            }

            // Tài khoản dùng cho màn hình bán hàng bắt buộc phải được gán chi nhánh hợp lệ,
            // nếu không màn hình POS sẽ không tải được sơ đồ bàn / ca làm việc (lỗi kết nối).
            if (needsBranch && branch == null)
            {
                return BadRequest(
                    "Tài khoản chưa được gán chi nhánh hợp lệ. Vui lòng liên hệ quản trị viên để cấp chi nhánh trước khi đăng nhập vào hệ thống bán hàng.");
            }

            // Tạo các thông tin (Claims) sẽ được gói bên trong Token
            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, employee.Id.ToString()),
                new Claim(ClaimTypes.Name, employee.Name),
                new Claim(ClaimTypes.Email, employee.Email),
                new Claim(ClaimTypes.Role, role.Name),
                new Claim("LoginScope", loginScope),
                new Claim("BranchId", employee.BranchId.ToString()) // Gắn chặt nhân viên với cửa hàng
            };

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuration["Jwt:Key"]!));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var token = new JwtSecurityToken(
                issuer: _configuration["Jwt:Issuer"],
                audience: _configuration["Jwt:Audience"],
                claims: claims,
                expires: DateTime.Now.AddDays(Convert.ToDouble(_configuration["Jwt:ExpireDays"])),
                signingCredentials: creds
            );

            return Ok(new LoginResultDto
            {
                Token = new JwtSecurityTokenHandler().WriteToken(token),
                EmployeeId = employee.Id,
                EmployeeName = employee.Name,
                RoleId = employee.RoleId,
                Role = role.Name,
                LoginScope = loginScope,
                BranchId = branch?.Id,
                BranchName = branch?.Name ?? string.Empty
            });
        }
    }
}
