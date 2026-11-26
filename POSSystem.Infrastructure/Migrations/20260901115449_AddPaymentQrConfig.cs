using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace POSSystem.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddPaymentQrConfig : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "PaymentReference",
                table: "Orders",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "BranchPaymentConfigs",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    BranchId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    BankEnabled = table.Column<bool>(type: "bit", nullable: false),
                    BankBin = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    BankName = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    BankAccountNo = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    BankAccountName = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    MomoEnabled = table.Column<bool>(type: "bit", nullable: false),
                    MomoPhone = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    MomoName = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    IsDeleted = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BranchPaymentConfigs", x => x.Id);
                    table.ForeignKey(
                        name: "FK_BranchPaymentConfigs_Branches_BranchId",
                        column: x => x.BranchId,
                        principalTable: "Branches",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_BranchPaymentConfigs_BranchId",
                table: "BranchPaymentConfigs",
                column: "BranchId",
                unique: true);

            // Bật sẵn "Chuyển khoản" và thêm "Ví MoMo" vào danh mục phương thức thanh toán
            migrationBuilder.Sql(@"
                UPDATE [PaymentMethods] SET [IsActive] = 1 WHERE [Code] = 'BANK';
                IF NOT EXISTS (SELECT 1 FROM [PaymentMethods] WHERE [Code] = 'MOMO')
                    INSERT INTO [PaymentMethods] ([Code], [Name], [IsActive], [CreatedAt], [IsDeleted])
                    VALUES ('MOMO', N'Ví MoMo', 1, SYSUTCDATETIME(), 0);
            ");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "BranchPaymentConfigs");

            migrationBuilder.DropColumn(
                name: "PaymentReference",
                table: "Orders");
        }
    }
}
