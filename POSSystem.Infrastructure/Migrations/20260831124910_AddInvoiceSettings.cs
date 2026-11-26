using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace POSSystem.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddInvoiceSettings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "InvoiceSettings",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    BranchId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    HeaderText = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    FooterText = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    FontScale = table.Column<int>(type: "int", nullable: false),
                    PaperWidthMm = table.Column<int>(type: "int", nullable: false),
                    ShowLogo = table.Column<bool>(type: "bit", nullable: false),
                    ShowBorder = table.Column<bool>(type: "bit", nullable: false),
                    ShowCashier = table.Column<bool>(type: "bit", nullable: false),
                    ShowTable = table.Column<bool>(type: "bit", nullable: false),
                    ShowCustomerCount = table.Column<bool>(type: "bit", nullable: false),
                    ShowOrderSource = table.Column<bool>(type: "bit", nullable: false),
                    ShowCheckInOutTime = table.Column<bool>(type: "bit", nullable: false),
                    ShowPaymentMethod = table.Column<bool>(type: "bit", nullable: false),
                    ShowUnit = table.Column<bool>(type: "bit", nullable: false),
                    ShowItemNote = table.Column<bool>(type: "bit", nullable: false),
                    ShowItemDiscount = table.Column<bool>(type: "bit", nullable: false),
                    ShowVat = table.Column<bool>(type: "bit", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    IsDeleted = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_InvoiceSettings", x => x.Id);
                    table.ForeignKey(
                        name: "FK_InvoiceSettings_Branches_BranchId",
                        column: x => x.BranchId,
                        principalTable: "Branches",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_InvoiceSettings_BranchId",
                table: "InvoiceSettings",
                column: "BranchId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "InvoiceSettings");
        }
    }
}
