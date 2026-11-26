using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    public class Order : BaseEntity<Guid>
    {
        public string OrderCode { get; set; } = string.Empty;
        public Guid ShiftId { get; set; }
        public Guid EmployeeId { get; set; }
        public Guid BranchId { get; set; }
        public Guid? TableId { get; set; } // Có thể null nếu bán mang về

        public int? OrderSourceId { get; set; } // Nguồn đơn
        public int? PaymentMethodId { get; set; } // Phương thức thanh toán

        public int CustomerCount { get; set; } = 1; // Số lượng khách

        public decimal SubTotal { get; set; } = 0; // Tổng tiền hàng TRƯỚC mọi giảm giá (gộp giá gốc từng dòng)
        public decimal BillDiscountPercent { get; set; } = 0; // % giảm giá thủ công trên tổng hoá đơn
        public decimal DiscountAmount { get; set; } = 0; // TỔNG mọi giảm giá (giảm theo món + giảm hoá đơn + mã KM)
        public decimal NetTotal { get; set; } = 0; // Doanh thu Net thực thu = SubTotal - DiscountAmount

        public DateTime CheckInTime { get; set; }
        public DateTime? CheckOutTime { get; set; }

        // Nội dung chuyển khoản khách dùng khi thanh toán CK/MoMo (để đối soát với sao kê).
        public string? PaymentReference { get; set; }

        public string Status { get; set; } = "COMPLETED"; // COMPLETED, CANCELLED (Hủy)

        public Shift Shift { get; set; } = null!;
        public StoreTable? Table { get; set; }
        public OrderSource? OrderSource { get; set; }
        public ICollection<OrderDetail> OrderDetails { get; set; } = new List<OrderDetail>();
    }
}
