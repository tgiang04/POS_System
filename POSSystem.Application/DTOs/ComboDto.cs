using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace POSSystem.Application.DTOs
{
    // 1. DTO Trả dữ liệu ra (GET)
    public class ComboDto
    {
        public Guid Id { get; set; }
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public Guid? AppliedBranchId { get; set; }
        public string Status { get; set; } = string.Empty;

        // Trợ thủ cho React UI
        public bool IsActive => Status == "ACTIVE";
    }

    // 2. DTO Tạo mới (POST)
    public class CreateComboDto
    {
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public Guid? AppliedBranchId { get; set; }
        public bool IsActive { get; set; } = true;
    }

    // 3. DTO Cập nhật (PUT)
    public class UpdateComboDto
    {
        public string Name { get; set; } = string.Empty;
        public Guid? AppliedBranchId { get; set; }
        public bool IsActive { get; set; }
    }
}
