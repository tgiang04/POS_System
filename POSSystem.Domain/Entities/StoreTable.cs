using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    public class StoreTable : BaseEntity<Guid>
    {
        public Guid AreaId { get; set; }
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;

        // Trạng thái vận hành thời gian thực: AVAILABLE (trống) / OCCUPIED (có khách)
        public string Status { get; set; } = "AVAILABLE";

        // Bật/tắt bàn từ trang quản trị (khác với Status vận hành)
        public bool IsActive { get; set; } = true;

        public Area Area { get; set; } = null!;
    }
}
