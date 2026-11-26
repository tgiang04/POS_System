using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    public class Employee : BaseEntity<Guid>
    {
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string PhoneNumber { get; set; } = string.Empty;

        public int RoleId { get; set; }
        public Guid BranchId { get; set; } // Nhân viên thuộc cửa hàng nào

        public string Status { get; set; } = "ACTIVE"; // ACTIVE, INACTIVE

        // Navigation Properties
        public EmployeeRole Role { get; set; } = null!;
        public Branch Branch { get; set; } = null!;
    }
}
