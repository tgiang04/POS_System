using System;

namespace POSSystem.Application.Common
{
    // Quy ước: DB luôn lưu UTC. Báo cáo / mã chứng từ hiển thị theo giờ địa phương của cửa hàng.
    // Cấu hình qua appsettings "App:TimeZone" (mặc định "SE Asia Standard Time" = UTC+7).
    public interface IDateTimeHelper
    {
        DateTime UtcNow { get; }
        DateTime LocalNow { get; }
        DateTime ToLocal(DateTime utc);

        // Đầu/cuối của một ngày địa phương, quy đổi về UTC để lọc cột lưu UTC.
        DateTime StartOfLocalDayUtc(DateTime localDate);
        DateTime EndOfLocalDayUtc(DateTime localDate);
    }

    public class DateTimeHelper : IDateTimeHelper
    {
        private readonly TimeZoneInfo _tz;

        public DateTimeHelper(string timeZoneId)
        {
            _tz = ResolveTimeZone(timeZoneId);
        }

        public DateTime UtcNow => DateTime.UtcNow;

        public DateTime LocalNow => TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, _tz);

        public DateTime ToLocal(DateTime utc)
        {
            var asUtc = DateTime.SpecifyKind(utc, DateTimeKind.Utc);
            return TimeZoneInfo.ConvertTimeFromUtc(asUtc, _tz);
        }

        public DateTime StartOfLocalDayUtc(DateTime localDate)
        {
            var startLocal = DateTime.SpecifyKind(localDate.Date, DateTimeKind.Unspecified);
            return TimeZoneInfo.ConvertTimeToUtc(startLocal, _tz);
        }

        public DateTime EndOfLocalDayUtc(DateTime localDate)
        {
            var endLocal = DateTime.SpecifyKind(localDate.Date.AddDays(1).AddTicks(-1), DateTimeKind.Unspecified);
            return TimeZoneInfo.ConvertTimeToUtc(endLocal, _tz);
        }

        private static TimeZoneInfo ResolveTimeZone(string id)
        {
            if (string.IsNullOrWhiteSpace(id)) id = "SE Asia Standard Time";
            try { return TimeZoneInfo.FindSystemTimeZoneById(id); }
            catch (TimeZoneNotFoundException)
            {
                // Fallback cho môi trường Linux (IANA id) hoặc ngược lại
                try { return TimeZoneInfo.FindSystemTimeZoneById("Asia/Ho_Chi_Minh"); }
                catch { return TimeZoneInfo.CreateCustomTimeZone("UTC+7", TimeSpan.FromHours(7), "UTC+7", "UTC+7"); }
            }
        }
    }
}
