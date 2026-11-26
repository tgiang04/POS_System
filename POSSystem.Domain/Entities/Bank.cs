using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    // Danh mục ngân hàng (mã BIN NAPAS) — quản lý trong trang quản trị,
    // không hard-code trong frontend. Dùng cho dropdown ở "Cấu hình thanh toán QR".
    public class Bank : BaseEntity<int>
    {
        public string Bin { get; set; } = string.Empty;        // Mã BIN NAPAS 6 số (duy nhất)
        public string ShortName { get; set; } = string.Empty;  // VCB, TCB, MB...
        public string Name { get; set; } = string.Empty;       // Tên đầy đủ
        public bool IsActive { get; set; } = true;
        public int SortOrder { get; set; } = 0;                // số nhỏ hiện trước
    }
}
