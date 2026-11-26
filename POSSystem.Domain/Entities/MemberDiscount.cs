using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    public class MemberDiscount : BaseEntity<Guid>
    {
        public string Name { get; set; } = string.Empty;
        public string MemberTier { get; set; } = string.Empty; // VD: Silver, Gold, Diamond
        public string Customization { get; set; } = string.Empty; // Các tùy chỉnh thêm

        public decimal WeekdayDiscountRate { get; set; } = 0; // % giảm ngày thường
        public decimal BirthdayDiscountRate { get; set; } = 0; // % giảm sinh nhật

        public Guid? AppliedBranchId { get; set; }
        public string Status { get; set; } = "ACTIVE";

        public Branch? AppliedBranch { get; set; }
    }
}
