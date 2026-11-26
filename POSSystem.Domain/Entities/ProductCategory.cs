using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    // Nhóm món (Ví dụ: Đồ uống, Đồ ăn vặt)
    public class ProductCategory : BaseEntity<int>
    {
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string Status { get; set; } = "ACTIVE"; // ACTIVE, INACTIVE
    }

}
