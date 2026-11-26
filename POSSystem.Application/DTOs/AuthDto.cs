using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace POSSystem.Application.DTOs
{
    public class LoginDto
    {
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }

    // Kết quả trả về sau khi đăng nhập thành công
    public class LoginResultDto
    {
        public string Token { get; set; } = string.Empty;

        public Guid EmployeeId { get; set; }
        public string EmployeeName { get; set; } = string.Empty;

        public int RoleId { get; set; }
        public string Role { get; set; } = string.Empty;
        public string LoginScope { get; set; } = string.Empty;

        // Chi nhánh gắn với tài khoản – màn hình bán hàng (POS) bắt buộc phải có
        public Guid? BranchId { get; set; }
        public string BranchName { get; set; } = string.Empty;
    }
}
