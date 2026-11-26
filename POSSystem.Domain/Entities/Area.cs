using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using POSSystem.Domain.Common;
using POSSystem.Domain.Entities;


namespace POSSystem.Domain.Entities
{
    public class Area : BaseEntity<Guid>
    {
        public Guid BranchId { get; set; }
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty; // VD: Tầng 1, Ngoài trời
        public bool IsActive { get; set; } = true;

        public Branch Branch { get; set; } = null!;
        public ICollection<StoreTable> Tables { get; set; } = new List<StoreTable>();
    }
}
