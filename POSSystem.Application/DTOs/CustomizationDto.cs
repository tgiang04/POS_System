using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace POSSystem.Application.DTOs
{
    // 1. DTO trả về cho giao diện hiển thị
    public class CustomizationDto
    {
        public int Id { get; set; }
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public decimal Price { get; set; }
        public string Status { get; set; } = string.Empty;

        // Tự động suy luận sang Boolean cho React UI
        public bool IsActive => Status == "ACTIVE";
    }

    // 2. DTO nhận dữ liệu khi Tạo mới
    public class CreateCustomizationDto
    {
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public decimal Price { get; set; }

        // Nhận giá trị true/false từ form React
        public bool IsActive { get; set; }
    }

    // 3. DTO nhận dữ liệu khi Cập nhật
    public class UpdateCustomizationDto
    {
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public decimal Price { get; set; }

        // Nhận giá trị true/false từ form React
        public bool IsActive { get; set; }
    }
}
