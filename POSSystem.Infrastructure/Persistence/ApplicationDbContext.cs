using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using POSSystem.Domain.Entities;

namespace POSSystem.Infrastructure.Persistence
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
            : base(options) { }

        public DbSet<Branch> Branches { get; set; }
        public DbSet<Area> Areas { get; set; }
        public DbSet<StoreTable> StoreTables { get; set; }
        public DbSet<OrderSource> OrderSources { get; set; }
        public DbSet<PaymentMethod> PaymentMethods { get; set; }
        public DbSet<ProductCategory> ProductCategories { get; set; }
        public DbSet<ProductType> ProductTypes { get; set; }
        public DbSet<Unit> Units { get; set; }
        public DbSet<Customization> Customizations { get; set; }
        public DbSet<Product> Products { get; set; }
        public DbSet<ProductCustomization> ProductCustomizations { get; set; }
        public DbSet<MenuSchedule> MenuSchedules { get; set; }
        public DbSet<MenuScheduleDetail> MenuScheduleDetails { get; set; }
        public DbSet<Promotion> Promotions { get; set; }
        public DbSet<Combo> Combos { get; set; }
        public DbSet<MemberDiscount> MemberDiscounts { get; set; }
        public DbSet<EmployeeRole> EmployeeRoles { get; set; }
        public DbSet<Employee> Employees { get; set; }
        public DbSet<Shift> Shifts { get; set; }
        public DbSet<Order> Orders { get; set; }
        public DbSet<OrderDetail> OrderDetails { get; set; }
        public DbSet<InventoryStock> InventoryStocks { get; set; }
        public DbSet<InventoryTransaction> InventoryTransactions { get; set; }
        public DbSet<InventoryTransactionDetail> InventoryTransactionDetails { get; set; }
        public DbSet<Ingredient> Ingredients { get; set; }
        public DbSet<ProductRecipe> ProductRecipes { get; set; }
        public DbSet<IngredientStock> IngredientStocks { get; set; }
        public DbSet<InvoiceSetting> InvoiceSettings { get; set; }
        public DbSet<BranchPaymentConfig> BranchPaymentConfigs { get; set; }
        public DbSet<Bank> Banks { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // 1. Cấu hình khóa chính kép cho bảng trung gian
            modelBuilder.Entity<ProductCustomization>()
                .HasKey(pc => new { pc.ProductId, pc.CustomizationId });

            modelBuilder.Entity<Product>().Property(p => p.Price).HasColumnType("decimal(18,2)");
            modelBuilder.Entity<Product>().Property(p => p.VAT).HasColumnType("decimal(18,2)");
            modelBuilder.Entity<Customization>().Property(c => c.Price).HasColumnType("decimal(18,2)");
            modelBuilder.Entity<MenuScheduleDetail>().Property(m => m.DiscountAmount).HasColumnType("decimal(18,2)");
            modelBuilder.Entity<MenuScheduleDetail>().Property(m => m.DiscountPercentage).HasColumnType("decimal(18,2)");
            modelBuilder.Entity<MemberDiscount>().Property(m => m.WeekdayDiscountRate).HasColumnType("decimal(18,2)");
            modelBuilder.Entity<MemberDiscount>().Property(m => m.BirthdayDiscountRate).HasColumnType("decimal(18,2)");

            modelBuilder.Entity<Shift>().Property(s => s.StartingBalance).HasColumnType("decimal(18,2)");
            modelBuilder.Entity<Shift>().Property(s => s.EndingBalance).HasColumnType("decimal(18,2)");
            modelBuilder.Entity<Shift>().Property(s => s.NetRevenue).HasColumnType("decimal(18,2)");

            modelBuilder.Entity<Order>().Property(o => o.SubTotal).HasColumnType("decimal(18,2)");
            modelBuilder.Entity<Order>().Property(o => o.BillDiscountPercent).HasColumnType("decimal(18,2)");
            modelBuilder.Entity<Order>().Property(o => o.DiscountAmount).HasColumnType("decimal(18,2)");
            modelBuilder.Entity<Order>().Property(o => o.NetTotal).HasColumnType("decimal(18,2)");
            modelBuilder.Entity<OrderDetail>().Property(o => o.UnitPrice).HasColumnType("decimal(18,2)");
            modelBuilder.Entity<OrderDetail>().Property(o => o.DiscountPercent).HasColumnType("decimal(18,2)");
            modelBuilder.Entity<OrderDetail>().Property(o => o.SubTotal).HasColumnType("decimal(18,2)");

            modelBuilder.Entity<InventoryStock>().Property(i => i.CurrentQuantity).HasColumnType("decimal(18,2)");
            modelBuilder.Entity<InventoryTransactionDetail>().Property(i => i.Quantity).HasColumnType("decimal(18,2)");
            modelBuilder.Entity<InventoryTransactionDetail>().Property(i => i.Price).HasColumnType("decimal(18,2)");

            modelBuilder.Entity<Promotion>().Property(p => p.DiscountPercentage).HasColumnType("decimal(18,2)");
            modelBuilder.Entity<Promotion>().Property(p => p.MinOrderAmount).HasColumnType("decimal(18,2)");

            modelBuilder.Entity<Promotion>().Property(p => p.MaxDiscountAmount).HasColumnType("decimal(18,2)");

            // ===== Module Kho & Định lượng =====
            modelBuilder.Entity<Ingredient>().Property(i => i.MinQuantity).HasColumnType("decimal(18,3)");
            modelBuilder.Entity<Ingredient>().Property(i => i.CostPrice).HasColumnType("decimal(18,2)");
            modelBuilder.Entity<ProductRecipe>().Property(r => r.Quantity).HasColumnType("decimal(18,3)");
            modelBuilder.Entity<IngredientStock>().Property(s => s.CurrentQuantity).HasColumnType("decimal(18,3)");

            // Mỗi (sản phẩm, nguyên liệu) chỉ có 1 dòng định lượng
            modelBuilder.Entity<ProductRecipe>()
                .HasIndex(r => new { r.ProductId, r.IngredientId })
                .IsUnique();

            // Mỗi (chi nhánh, nguyên liệu) chỉ có 1 dòng tồn
            modelBuilder.Entity<IngredientStock>()
                .HasIndex(s => new { s.BranchId, s.IngredientId })
                .IsUnique();

            // Mỗi (chi nhánh, sản phẩm) chỉ có 1 dòng tồn (trước đây thiếu -> sinh dòng trùng)
            modelBuilder.Entity<InventoryStock>()
                .HasIndex(s => new { s.BranchId, s.ProductId })
                .IsUnique();

            // Mỗi chi nhánh chỉ có 1 cấu hình mẫu hoá đơn
            modelBuilder.Entity<InvoiceSetting>()
                .HasIndex(s => s.BranchId)
                .IsUnique();

            // Mỗi chi nhánh chỉ có 1 cấu hình nhận tiền CK/MoMo
            modelBuilder.Entity<BranchPaymentConfig>()
                .HasIndex(s => s.BranchId)
                .IsUnique();

            // Mã BIN ngân hàng là duy nhất
            modelBuilder.Entity<Bank>()
                .HasIndex(b => b.Bin)
                .IsUnique();

            // Chi tiết phiếu kho: 2 FK tùy chọn (nguyên liệu HOẶC sản phẩm)
            modelBuilder.Entity<InventoryTransactionDetail>()
                .HasOne(d => d.Ingredient)
                .WithMany()
                .HasForeignKey(d => d.IngredientId)
                .IsRequired(false);
            modelBuilder.Entity<InventoryTransactionDetail>()
                .HasOne(d => d.Product)
                .WithMany()
                .HasForeignKey(d => d.ProductId)
                .IsRequired(false);

            // 3. Tắt cascade delete để tránh lỗi vòng lặp khóa ngoại
            foreach (var relationship in modelBuilder.Model.GetEntityTypes().SelectMany(e => e.GetForeignKeys()))
            {
                relationship.DeleteBehavior = DeleteBehavior.Restrict;
            }
        }
    }
}
