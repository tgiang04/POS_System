using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace POSSystem.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddBankDirectory : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Banks",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Bin = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    ShortName = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Name = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    IsDeleted = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Banks", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Banks_Bin",
                table: "Banks",
                column: "Bin",
                unique: true);

            // Seed danh mục ngân hàng NAPAS (có thể sửa/thêm/xoá trong trang quản trị)
            migrationBuilder.Sql(@"
INSERT INTO [Banks] ([Bin],[ShortName],[Name],[IsActive],[SortOrder],[CreatedAt],[IsDeleted]) VALUES
('970436',N'VCB',N'Vietcombank - NH TMCP Ngoại thương Việt Nam',1,1,SYSUTCDATETIME(),0),
('970407',N'TCB',N'Techcombank - NH TMCP Kỹ thương Việt Nam',1,2,SYSUTCDATETIME(),0),
('970418',N'BIDV',N'BIDV - NH TMCP Đầu tư và Phát triển Việt Nam',1,3,SYSUTCDATETIME(),0),
('970415',N'VietinBank',N'VietinBank - NH TMCP Công thương Việt Nam',1,4,SYSUTCDATETIME(),0),
('970405',N'Agribank',N'Agribank - NH Nông nghiệp và Phát triển Nông thôn VN',1,5,SYSUTCDATETIME(),0),
('970422',N'MB',N'MB Bank - NH TMCP Quân đội',1,6,SYSUTCDATETIME(),0),
('970416',N'ACB',N'ACB - NH TMCP Á Châu',1,7,SYSUTCDATETIME(),0),
('970432',N'VPBank',N'VPBank - NH TMCP Việt Nam Thịnh Vượng',1,8,SYSUTCDATETIME(),0),
('970403',N'Sacombank',N'Sacombank - NH TMCP Sài Gòn Thương Tín',1,9,SYSUTCDATETIME(),0),
('970423',N'TPBank',N'TPBank - NH TMCP Tiên Phong',1,10,SYSUTCDATETIME(),0),
('970441',N'VIB',N'VIB - NH TMCP Quốc tế Việt Nam',1,11,SYSUTCDATETIME(),0),
('970443',N'SHB',N'SHB - NH TMCP Sài Gòn - Hà Nội',1,12,SYSUTCDATETIME(),0),
('970437',N'HDBank',N'HDBank - NH TMCP Phát triển TP.HCM',1,13,SYSUTCDATETIME(),0),
('970448',N'OCB',N'OCB - NH TMCP Phương Đông',1,14,SYSUTCDATETIME(),0),
('970426',N'MSB',N'MSB - NH TMCP Hàng Hải Việt Nam',1,15,SYSUTCDATETIME(),0),
('970440',N'SeABank',N'SeABank - NH TMCP Đông Nam Á',1,16,SYSUTCDATETIME(),0),
('970431',N'Eximbank',N'Eximbank - NH TMCP Xuất Nhập khẩu Việt Nam',1,17,SYSUTCDATETIME(),0),
('970449',N'LPBank',N'LPBank - NH TMCP Lộc Phát Việt Nam',1,18,SYSUTCDATETIME(),0),
('970428',N'Nam A Bank',N'Nam A Bank - NH TMCP Nam Á',1,19,SYSUTCDATETIME(),0),
('970429',N'SCB',N'SCB - NH TMCP Sài Gòn',1,20,SYSUTCDATETIME(),0),
('970409',N'Bac A Bank',N'Bac A Bank - NH TMCP Bắc Á',1,21,SYSUTCDATETIME(),0),
('970412',N'PVcomBank',N'PVcomBank - NH TMCP Đại Chúng Việt Nam',1,22,SYSUTCDATETIME(),0),
('970419',N'NCB',N'NCB - NH TMCP Quốc Dân',1,23,SYSUTCDATETIME(),0),
('970424',N'Shinhan',N'Shinhan Bank Việt Nam',1,24,SYSUTCDATETIME(),0),
('970425',N'ABBANK',N'ABBANK - NH TMCP An Bình',1,25,SYSUTCDATETIME(),0),
('970427',N'VietABank',N'VietABank - NH TMCP Việt Á',1,26,SYSUTCDATETIME(),0),
('970430',N'PGBank',N'PGBank - NH TMCP Thịnh vượng và Phát triển',1,27,SYSUTCDATETIME(),0),
('970433',N'VietBank',N'VietBank - NH TMCP Việt Nam Thương Tín',1,28,SYSUTCDATETIME(),0),
('970438',N'BaoViet Bank',N'BaoViet Bank - NH TMCP Bảo Việt',1,29,SYSUTCDATETIME(),0),
('970452',N'KienLongBank',N'KienLongBank - NH TMCP Kiên Long',1,30,SYSUTCDATETIME(),0),
('970400',N'SaigonBank',N'SaigonBank - NH TMCP Sài Gòn Công Thương',1,31,SYSUTCDATETIME(),0),
('970406',N'DongA Bank',N'DongA Bank - NH TMCP Đông Á',1,32,SYSUTCDATETIME(),0),
('970414',N'OceanBank',N'OceanBank - NH TM TNHH MTV Đại Dương',1,33,SYSUTCDATETIME(),0),
('970408',N'GPBank',N'GPBank - NH TM TNHH MTV Dầu Khí Toàn Cầu',1,34,SYSUTCDATETIME(),0),
('970439',N'PublicBank',N'Public Bank Việt Nam',1,35,SYSUTCDATETIME(),0),
('970442',N'Hong Leong',N'Hong Leong Bank Việt Nam',1,36,SYSUTCDATETIME(),0),
('970410',N'Standard Chartered',N'Standard Chartered Việt Nam',1,37,SYSUTCDATETIME(),0),
('970457',N'Woori',N'Woori Bank Việt Nam',1,38,SYSUTCDATETIME(),0),
('970458',N'UOB',N'United Overseas Bank Việt Nam',1,39,SYSUTCDATETIME(),0),
('970421',N'VRB',N'VRB - NH Liên doanh Việt - Nga',1,40,SYSUTCDATETIME(),0),
('970446',N'COOPBANK',N'Ngân hàng Hợp tác xã Việt Nam',1,41,SYSUTCDATETIME(),0),
('546034',N'Cake',N'Cake by VPBank',1,42,SYSUTCDATETIME(),0),
('546035',N'Ubank',N'Ubank by VPBank',1,43,SYSUTCDATETIME(),0),
('963388',N'Timo',N'Timo by Ban Viet Bank',1,44,SYSUTCDATETIME(),0),
('971005',N'Viettel Money',N'Viettel Money',1,45,SYSUTCDATETIME(),0),
('971011',N'VNPT Money',N'VNPT Money',1,46,SYSUTCDATETIME(),0);
");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Banks");
        }
    }
}
