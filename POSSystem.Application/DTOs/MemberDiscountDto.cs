using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace POSSystem.Application.DTOs
{
    // DTO trả về cho React
    public class MemberDiscountDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string MemberTier { get; set; } = string.Empty;
        public string Customization { get; set; } = string.Empty;
        public decimal WeekdayDiscountRate { get; set; }
        public decimal BirthdayDiscountRate { get; set; }
        public Guid? AppliedBranchId { get; set; }
        public string Status { get; set; } = string.Empty;

        public bool IsActive => Status == "ACTIVE";
    }

    // DTO Tạo mới
    public class CreateMemberDiscountDto
    {
        public string Name { get; set; } = string.Empty;
        public string MemberTier { get; set; } = string.Empty;
        public string Customization { get; set; } = string.Empty;
        public decimal WeekdayDiscountRate { get; set; }
        public decimal BirthdayDiscountRate { get; set; }
        public Guid? AppliedBranchId { get; set; }
        public bool IsActive { get; set; } = true;
    }

    // DTO Cập nhật
    public class UpdateMemberDiscountDto
    {
        public string Name { get; set; } = string.Empty;
        public string MemberTier { get; set; } = string.Empty;
        public string Customization { get; set; } = string.Empty;
        public decimal WeekdayDiscountRate { get; set; }
        public decimal BirthdayDiscountRate { get; set; }
        public Guid? AppliedBranchId { get; set; }
        public bool IsActive { get; set; }
    }
}
