using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace POSSystem.Application.DTOs
{
    public class RevenueByDayDto
    {
        public string Date { get; set; } = string.Empty; // Định dạng dd/MM/yyyy
        public decimal TotalRevenue { get; set; }
        public int TotalOrders { get; set; }
        public int CustomerCount { get; set; }
    }

    // DTO cho biểu đồ Top 5 món bán chạy
    public class TopSellingProductDto
    {
        public Guid ProductId { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public int TotalQuantitySold { get; set; }
        public decimal TotalRevenue { get; set; }
    }
}
