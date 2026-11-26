using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    public class MenuSchedule : BaseEntity<Guid>
    {
        public string Name { get; set; } = string.Empty; // VD: Lịch giảm giá Mùa Hè
        public Guid BranchId { get; set; } // Áp dụng cho cửa hàng nào
        public DateTime FromDate { get; set; }
        public DateTime ToDate { get; set; }
        public string Status { get; set; } = "ACTIVE";

        public Branch Branch { get; set; } = null!;
        public ICollection<MenuScheduleDetail> ScheduleDetails { get; set; } = new List<MenuScheduleDetail>();
    }
}
