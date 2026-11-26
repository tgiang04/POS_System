using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    public class Customization : BaseEntity<int>
    {
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty; // VD: Thêm Trân Châu, Size L
        public decimal Price { get; set; } = 0; // Giá cộng thêm nếu có
        public string Status { get; set; } = "ACTIVE";
    }
}
