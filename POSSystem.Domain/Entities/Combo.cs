using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    public class Combo : BaseEntity<Guid>
    {
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public Guid? AppliedBranchId { get; set; }
        public string Status { get; set; } = "ACTIVE";

        public Branch? AppliedBranch { get; set; }
    }
}
