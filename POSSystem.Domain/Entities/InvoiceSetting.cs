using System;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    // Cấu hình mẫu in hoá đơn cho từng chi nhánh (1 chi nhánh = 1 bản ghi).
    public class InvoiceSetting : BaseEntity<Guid>
    {
        public Guid BranchId { get; set; }

        // Nội dung chữ
        public string HeaderText { get; set; } = string.Empty;   // Tên/địa chỉ quán in đầu bill (rỗng = lấy từ Branch)
        public string FooterText { get; set; } = "Cảm ơn quý khách và hẹn gặp lại!";

        // Bố cục
        public int FontScale { get; set; } = 100;   // % cỡ chữ
        public int PaperWidthMm { get; set; } = 80; // khổ giấy 58 hoặc 80mm
        public bool ShowLogo { get; set; } = true;
        public bool ShowBorder { get; set; } = true;

        // Thông tin đơn
        public bool ShowCashier { get; set; } = true;
        public bool ShowTable { get; set; } = true;
        public bool ShowCustomerCount { get; set; } = true;
        public bool ShowOrderSource { get; set; } = true;
        public bool ShowCheckInOutTime { get; set; } = true;
        public bool ShowPaymentMethod { get; set; } = true;

        // Chi tiết món
        public bool ShowUnit { get; set; } = false;
        public bool ShowItemNote { get; set; } = true;
        public bool ShowItemDiscount { get; set; } = false;
        public bool ShowVat { get; set; } = true;

        public Branch Branch { get; set; } = null!;
    }
}
