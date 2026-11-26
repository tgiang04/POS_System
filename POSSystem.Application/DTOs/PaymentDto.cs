using System;

namespace POSSystem.Application.DTOs
{
    // Cấu hình nhận tiền CK/MoMo của chi nhánh
    public class BranchPaymentConfigDto
    {
        public Guid BranchId { get; set; }

        public bool BankEnabled { get; set; }
        public string? BankBin { get; set; }
        public string? BankName { get; set; }
        public string? BankAccountNo { get; set; }
        public string? BankAccountName { get; set; }

        public bool MomoEnabled { get; set; }
        public string? MomoPhone { get; set; }
        public string? MomoName { get; set; }
    }

    // Kết quả sinh mã QR cho 1 lần thanh toán
    public class PaymentQrDto
    {
        public string Method { get; set; } = string.Empty;   // BANK | MOMO
        public decimal Amount { get; set; }
        public string Description { get; set; } = string.Empty; // nội dung chuyển khoản

        public string QrPayload { get; set; } = string.Empty;   // chuỗi gốc trong QR
        public string QrImage { get; set; } = string.Empty;     // data:image/png;base64,...

        // Thông tin hiển thị kèm QR để khách đối chiếu / nhập tay khi cần
        public string? BankName { get; set; }
        public string? AccountNo { get; set; }
        public string? AccountName { get; set; }
        public string? MomoPhone { get; set; }
        public string Note { get; set; } = string.Empty;       // hướng dẫn ngắn cho thu ngân
    }
}
