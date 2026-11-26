using System;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    // Thông tin nhận tiền chuyển khoản / MoMo của từng chi nhánh (1 chi nhánh = 1 bản ghi).
    // Dùng để sinh mã QR động (đã gắn sẵn số tiền) khi khách thanh toán không dùng tiền mặt.
    public class BranchPaymentConfig : BaseEntity<Guid>
    {
        public Guid BranchId { get; set; }

        // ===== Chuyển khoản ngân hàng (VietQR / NAPAS) =====
        public bool BankEnabled { get; set; } = false;
        public string? BankBin { get; set; }          // Mã BIN NAPAS 6 số (vd 970436 = Vietcombank)
        public string? BankName { get; set; }         // Tên ngân hàng để hiển thị
        public string? BankAccountNo { get; set; }
        public string? BankAccountName { get; set; }  // Tên chủ tài khoản (in hoa, không dấu)

        // ===== Ví MoMo =====
        public bool MomoEnabled { get; set; } = false;
        public string? MomoPhone { get; set; }        // Số điện thoại đăng ký MoMo
        public string? MomoName { get; set; }         // Tên chủ ví

        public Branch Branch { get; set; } = null!;
    }
}
