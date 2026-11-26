using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    public class MenuScheduleDetail : BaseEntity<Guid>
    {
        public Guid MenuScheduleId { get; set; }
        public Guid ProductId { get; set; }

        public decimal DiscountAmount { get; set; } = 0; // Số tiền giảm
        public decimal DiscountPercentage { get; set; } = 0; // % giảm

        public MenuSchedule MenuSchedule { get; set; } = null!;
        public Product Product { get; set; } = null!;
    }
}
