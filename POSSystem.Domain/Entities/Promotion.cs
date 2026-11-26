using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    public class Promotion : BaseEntity<Guid>
    {
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public Guid? AppliedBranchId { get; set; } // Null = Áp dụng toàn hệ thống
        public string Status { get; set; } = "ACTIVE";

        public Branch? AppliedBranch { get; set; }
        public decimal DiscountPercentage { get; set; } = 0; // Phần trăm giảm giá
        public decimal MinOrderAmount { get; set; } = 0;     // Đơn tối thiểu để áp dụng
        public DateTime ValidFrom { get; set; }
        public DateTime ValidTo { get; set; }

        public decimal MaxDiscountAmount { get; set; } = 0; // Giảm tối đa
    }
}
