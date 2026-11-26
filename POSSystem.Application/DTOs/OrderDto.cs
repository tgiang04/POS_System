using System;
using System.Collections.Generic;

namespace POSSystem.Application.DTOs
{
    // --------------------------------------------------------
    // TẠO MỚI (Frontend -> Backend)
    // --------------------------------------------------------
    public class CreateOrderDetailDto
    {
        public Guid ProductId { get; set; }
        public int Quantity { get; set; }
        public string? Note { get; set; }
        // % giảm giá thủ công cho riêng dòng món này (0–100). Khác với mã khuyến mãi.
        public decimal DiscountPercent { get; set; } = 0;
        // UnitPrice KHÔNG nhận từ client nữa — server tự chốt giá từ Product + lịch thực đơn.
    }

    public class CreateOrderDto
    {
        public Guid ShiftId { get; set; }
        public Guid EmployeeId { get; set; }
        public Guid BranchId { get; set; }
        public Guid? TableId { get; set; }

        public int? OrderSourceId { get; set; }
        public int? PaymentMethodId { get; set; }
        public int CustomerCount { get; set; } = 1;

        public string? PromoCode { get; set; }
        // % giảm giá thủ công trên TỔNG hoá đơn (0–100). Áp sau giảm giá từng món, khác mã KM.
        public decimal BillDiscountPercent { get; set; } = 0;

        // Nội dung chuyển khoản khách đã dùng (khi thanh toán CK/MoMo) — để đối soát sao kê
        public string? PaymentReference { get; set; }

        public List<CreateOrderDetailDto> Details { get; set; } = new();
    }

    // Sửa hóa đơn đã tạo (đổi món, đổi bàn/nguồn, đổi phương thức thanh toán, số khách...).
    // Server chốt lại giá từ Product + lịch thực đơn, trừ/hoàn kho chênh lệch, cập nhật doanh thu ca.
    public class UpdateOrderDto
    {
        public Guid? TableId { get; set; }
        public int? OrderSourceId { get; set; }
        public int? PaymentMethodId { get; set; }
        public int CustomerCount { get; set; } = 1;
        public string? PromoCode { get; set; }
        public decimal BillDiscountPercent { get; set; } = 0;
        public List<CreateOrderDetailDto> Details { get; set; } = new();
    }

    // --------------------------------------------------------
    // HIỂN THỊ (Backend -> Frontend)
    // --------------------------------------------------------
    public class OrderDetailDto
    {
        public Guid ProductId { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public string UnitName { get; set; } = string.Empty;
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
        public decimal DiscountPercent { get; set; }       // % giảm của dòng
        public decimal GrossAmount { get; set; }           // UnitPrice * Quantity (trước giảm)
        public decimal LineDiscount { get; set; }          // Số tiền giảm của dòng
        public decimal SubTotal { get; set; }              // Sau giảm (GrossAmount - LineDiscount)
        public string? Note { get; set; }
    }

    public class OrderDto
    {
        public Guid Id { get; set; }
        public string OrderCode { get; set; } = string.Empty;

        public Guid BranchId { get; set; }
        public Guid ShiftId { get; set; }
        public Guid EmployeeId { get; set; }
        public string EmployeeName { get; set; } = string.Empty;

        public Guid? TableId { get; set; }
        public string TableName { get; set; } = string.Empty;
        public int? OrderSourceId { get; set; }
        public string OrderSourceName { get; set; } = string.Empty;
        public int? PaymentMethodId { get; set; }
        public string PaymentMethodName { get; set; } = string.Empty;
        public string PaymentMethodCode { get; set; } = string.Empty;

        public int CustomerCount { get; set; }
        public decimal SubTotal { get; set; }              // Tổng tiền hàng trước giảm
        public decimal ItemDiscountAmount { get; set; }    // Tổng giảm theo từng món
        public decimal BillDiscountPercent { get; set; }   // % giảm trên tổng hoá đơn
        public decimal BillDiscountAmount { get; set; }    // Tiền giảm trên tổng hoá đơn
        public decimal PromoDiscountAmount { get; set; }   // Tiền giảm từ mã khuyến mãi
        public decimal DiscountAmount { get; set; }        // = Item + Bill + Promo
        public decimal NetTotal { get; set; }

        public DateTime CheckInTime { get; set; }
        public DateTime? CheckOutTime { get; set; }
        public string Status { get; set; } = string.Empty;
        public string? PaymentReference { get; set; }

        public List<OrderDetailDto> OrderDetails { get; set; } = new();
    }

    // Bản rút gọn cho danh sách đơn hàng ở trang quản trị
    public class OrderListDto
    {
        public Guid Id { get; set; }
        public string OrderCode { get; set; } = string.Empty;
        public Guid BranchId { get; set; }
        public Guid ShiftId { get; set; }
        public string EmployeeName { get; set; } = string.Empty;
        public string TableName { get; set; } = string.Empty;
        public string OrderSourceName { get; set; } = string.Empty;
        public string PaymentMethodName { get; set; } = string.Empty;
        public int CustomerCount { get; set; }
        public decimal SubTotal { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal NetTotal { get; set; }
        public DateTime CheckInTime { get; set; }
        public string Status { get; set; } = string.Empty;
        public int ItemCount { get; set; }
    }
}
