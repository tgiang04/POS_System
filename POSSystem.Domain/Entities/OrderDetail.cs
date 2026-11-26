using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    public class OrderDetail : BaseEntity<Guid>
    {
        public Guid OrderId { get; set; }
        public Guid ProductId { get; set; }

        public int Quantity { get; set; } = 1;
        public decimal UnitPrice { get; set; } = 0; // Giá tại thời điểm bán (Snapshot)
        public decimal DiscountPercent { get; set; } = 0; // % giảm giá thủ công cho riêng dòng món này
        public decimal SubTotal { get; set; } = 0; // = UnitPrice*Quantity - (giảm giá dòng). Số tiền dòng SAU giảm.

        public string? Note { get; set; } // Ghi chú thêm (ít đá, nhiều đường...)

        public Order Order { get; set; } = null!;
        public Product Product { get; set; } = null!;
    }
}
