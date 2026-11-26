using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    public class EmployeeRole : BaseEntity<int>
    {
        public string Name { get; set; } = string.Empty; // VD: Quản lý, Thu ngân, Pha chế
        public string Description { get; set; } = string.Empty;

        // Phạm vi đăng nhập: "POS", "WEB_ADMIN", "BOTH"
        public string LoginScope { get; set; } = "POS";
        public string Status { get; set; } = "ACTIVE";
    }
}
