using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace POSSystem.Application.DTOs
{
    public class EmployeeRoleDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string LoginScope { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;

        public bool IsActive => Status == "ACTIVE";
    }

    // 2. DTO Tạo mới
    public class CreateEmployeeRoleDto
    {
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string LoginScope { get; set; } = "POS";
        public bool IsActive { get; set; } = true;
    }

    // 3. DTO Cập nhật
    public class UpdateEmployeeRoleDto
    {
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string LoginScope { get; set; } = string.Empty;
        public bool IsActive { get; set; }
    }

    // DTO để hiển thị Danh sách Nhân viên
    public class EmployeeDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string PhoneNumber { get; set; } = string.Empty;

        public int RoleId { get; set; }
        public string RoleName { get; set; } = string.Empty; // Lấy từ bảng EmployeeRole

        public Guid? BranchId { get; set; }
        public string BranchName { get; set; } = string.Empty; // Lấy từ bảng Branch (Cửa hàng)

        public string Status { get; set; } = string.Empty;
        public bool IsActive => Status == "ACTIVE";
    }

    public class CreateEmployeeDto
    {
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string PhoneNumber { get; set; } = string.Empty;
        public int RoleId { get; set; }
        public Guid? BranchId { get; set; }
        public bool IsActive { get; set; } = true;
    }

    public class UpdateEmployeeDto
    {
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string PhoneNumber { get; set; } = string.Empty;
        public int RoleId { get; set; }
        public Guid? BranchId { get; set; }
        public bool IsActive { get; set; }
    }
}
