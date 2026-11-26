using System;
using POSSystem.Application.Interfaces;
using QRCoder;

namespace POSSystem.Infrastructure.Services
{
    public class QrCodeService : IQrCodeService
    {
        public string ToPngDataUri(string payload, int pixelsPerModule = 8)
        {
            using var generator = new QRCodeGenerator();
            using var data = generator.CreateQrCode(payload, QRCodeGenerator.ECCLevel.M);
            var png = new PngByteQRCode(data).GetGraphic(pixelsPerModule);
            return "data:image/png;base64," + Convert.ToBase64String(png);
        }
    }
}
