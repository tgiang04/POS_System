using System;

namespace POSSystem.Application.DTOs
{
    // Dùng chung cho GET (trả về) và PUT (nhận vào).
    public class InvoiceSettingDto
    {
        public Guid BranchId { get; set; }

        public string HeaderText { get; set; } = string.Empty;
        public string FooterText { get; set; } = "Cảm ơn quý khách và hẹn gặp lại!";

        public int FontScale { get; set; } = 100;
        public int PaperWidthMm { get; set; } = 80;
        public bool ShowLogo { get; set; } = true;
        public bool ShowBorder { get; set; } = true;

        public bool ShowCashier { get; set; } = true;
        public bool ShowTable { get; set; } = true;
        public bool ShowCustomerCount { get; set; } = true;
        public bool ShowOrderSource { get; set; } = true;
        public bool ShowCheckInOutTime { get; set; } = true;
        public bool ShowPaymentMethod { get; set; } = true;

        public bool ShowUnit { get; set; } = false;
        public bool ShowItemNote { get; set; } = true;
        public bool ShowItemDiscount { get; set; } = false;
        public bool ShowVat { get; set; } = true;
    }
}
