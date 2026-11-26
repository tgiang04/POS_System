using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    public class Unit : BaseEntity<int>
    {
        public string Name { get; set; } = string.Empty;
    }
}
