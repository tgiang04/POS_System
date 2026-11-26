using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace POSSystem.Application.DTOs
{
    public class ShiftDto
    {
        public Guid Id { get; set; }
        public string ShiftCode { get; set; } = string.Empty;
        public Guid EmployeeId { get; set; }
        public Guid BranchId { get; set; }

        public decimal StartingBalance { get; set; } // Tiền lẻ để thối đầu ca
        public decimal EndingBalance { get; set; } // Kế toán/Quản lý chốt tiền cuối ca
        public decimal NetRevenue { get; set; } // Doanh thu bán được trong ca
        public int TotalOrders { get; set; }

        public DateTime OpenTime { get; set; }
        public DateTime? CloseTime { get; set; }
        public string Status { get; set; } = string.Empty;
    }

    // DTO nhận dữ liệu khi nhân viên bấm "Mở ca"
    public class OpenShiftDto
    {
        public Guid EmployeeId { get; set; }
        public Guid BranchId { get; set; }
        public decimal StartingBalance { get; set; } // Xác nhận số tiền lẻ đầu ca trong két
    }

    // DTO nhận dữ liệu khi nhân viên bấm "Chốt ca"
    public class CloseShiftDto
    {
        public decimal ActualEndingBalance { get; set; } // Số tiền mặt thực tế nhân viên đếm được tại quầy
    }
}
