using System;
using System.Globalization;
using System.Text;

namespace POSSystem.Application.Common
{
    public static class PaymentQr
    {
        public static string BuildVietQr(string bankBin, string accountNo, decimal amount, string? addInfo)
        {
            if (string.IsNullOrWhiteSpace(bankBin) || string.IsNullOrWhiteSpace(accountNo))
                throw new ArgumentException("Thiếu BIN ngân hàng hoặc số tài khoản.");

            var acquirer = Tlv("00", bankBin) + Tlv("01", accountNo);
            var merchantAccount =
                Tlv("00", "A000000727") +
                Tlv("01", acquirer) +   
                Tlv("02", "QRIBFTTA");   // chuyển tới TÀI KHOẢN

            var sb = new StringBuilder();
            sb.Append(Tlv("00", "01"));                     
            sb.Append(Tlv("01", amount > 0 ? "12" : "11")); // 12 = QR động (1 lần), 11 = tĩnh
            sb.Append(Tlv("38", merchantAccount));
            sb.Append(Tlv("53", "704"));               // VND
            if (amount > 0)
                sb.Append(Tlv("54", ((long)Math.Round(amount)).ToString(CultureInfo.InvariantCulture)));
            sb.Append(Tlv("58", "VN"));
            if (!string.IsNullOrWhiteSpace(addInfo))
            {
                var info = Sanitize(addInfo);
                if (info.Length > 25) info = info.Substring(0, 25);
                sb.Append(Tlv("62", Tlv("08", info)));  
            }   

            sb.Append("6304");                        
            sb.Append(Crc16(sb.ToString()));
            return sb.ToString();
        }

        public static string BuildMomoP2P(string phone, string? name, decimal amount, string? note)
        {
            if (string.IsNullOrWhiteSpace(phone))
                throw new ArgumentException("Thiếu số điện thoại MoMo.");

            var amt = ((long)Math.Round(amount)).ToString(CultureInfo.InvariantCulture);
            var nm = Sanitize(name ?? string.Empty);
            var nt = Sanitize(note ?? string.Empty);
            // 2|99|{sđt}|{tên}||0|0|{tiền}|{lời nhắn}|transfer_p2p
            return $"2|99|{phone}|{nm}||0|0|{amt}|{nt}|transfer_p2p";
        }

        // ------------------------------------------------------------------
        private static string Tlv(string id, string value)
            => id + value.Length.ToString("D2", CultureInfo.InvariantCulture) + value;

        // Bỏ dấu tiếng Việt + ký tự đặc biệt (QR ngân hàng chỉ nhận ASCII cơ bản)
        private static string Sanitize(string s)
        {
            var normalized = s.Normalize(NormalizationForm.FormD);
            var sb = new StringBuilder();
            foreach (var c in normalized)
            {
                var cat = CharUnicodeInfo.GetUnicodeCategory(c);
                if (cat == UnicodeCategory.NonSpacingMark) continue;
                if (c == 'đ') { sb.Append('d'); continue; }
                if (c == 'Đ') { sb.Append('D'); continue; }
                sb.Append(c);
            }
            var ascii = sb.ToString().Normalize(NormalizationForm.FormC);
            var outSb = new StringBuilder();
            foreach (var c in ascii)
                if (c < 128 && c != '|') outSb.Append(c);
            return outSb.ToString().Trim();
        }

        // CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF) — chuẩn của VietQR
        private static string Crc16(string data)
        {
            const ushort poly = 0x1021;
            ushort crc = 0xFFFF;
            foreach (var b in Encoding.ASCII.GetBytes(data))
            {
                crc ^= (ushort)(b << 8);
                for (var i = 0; i < 8; i++)
                    crc = (crc & 0x8000) != 0 ? (ushort)((crc << 1) ^ poly) : (ushort)(crc << 1);
            }
            return crc.ToString("X4", CultureInfo.InvariantCulture);
        }
    }
}
