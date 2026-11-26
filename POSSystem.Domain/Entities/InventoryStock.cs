using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    public class InventoryStock : BaseEntity<Guid>
    {
        public Guid BranchId { get; set; }
        public Guid ProductId { get; set; }
        public decimal CurrentQuantity { get; set; } = 0; // Tồn kho hiện tại

        public Branch Branch { get; set; } = null!;
        public Product Product { get; set; } = null!;
    }
}
