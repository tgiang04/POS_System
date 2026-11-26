namespace POSSystem.Application.Interfaces
{
    // Sinh ảnh QR (PNG data-uri) từ nội dung chuỗi. Cài đặt ở tầng Infrastructure (QRCoder).
    public interface IQrCodeService
    {
        string ToPngDataUri(string payload, int pixelsPerModule = 8);
    }
}
