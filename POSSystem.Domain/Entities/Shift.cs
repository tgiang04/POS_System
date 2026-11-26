using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    public class Shift : BaseEntity<Guid>
    {
        public string ShiftCode { get; set; } = string.Empty;
        public Guid EmployeeId { get; set; } // Nhân viên mở ca
        public Guid BranchId { get; set; }

        public decimal StartingBalance { get; set; } = 0; // Số dư đầu ca
        public decimal EndingBalance { get; set; } = 0;   // Số dư cuối ca
        public decimal NetRevenue { get; set; } = 0;      // Doanh thu Net trong ca
        public int TotalOrders { get; set; } = 0;         // Tổng hóa đơn

        public DateTime OpenTime { get; set; }
        public DateTime? CloseTime { get; set; }

        public string Status { get; set; } = "OPEN"; // OPEN, CLOSED

        public Employee Employee { get; set; } = null!;
        public Branch Branch { get; set; } = null!;
    }
}
