using System;
using System.Collections.Generic;

namespace POSSystem.Application.DTOs
{
    public class MenuScheduleLineDto
    {
        public Guid ProductId { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public decimal DiscountAmount { get; set; }
        public decimal DiscountPercentage { get; set; }
    }

    public class MenuScheduleDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public Guid BranchId { get; set; }
        public string BranchName { get; set; } = string.Empty;
        public DateTime FromDate { get; set; }
        public DateTime ToDate { get; set; }
        public string Status { get; set; } = string.Empty;
        public bool IsActive => Status == "ACTIVE";
        public List<MenuScheduleLineDto> Details { get; set; } = new();
    }

    public class SaveMenuScheduleLineDto
    {
        public Guid ProductId { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal DiscountPercentage { get; set; }
    }

    public class SaveMenuScheduleDto
    {
        public string Name { get; set; } = string.Empty;
        public Guid BranchId { get; set; }
        public DateTime FromDate { get; set; }
        public DateTime ToDate { get; set; }
        public bool IsActive { get; set; } = true;
        public List<SaveMenuScheduleLineDto> Details { get; set; } = new();
    }
}
