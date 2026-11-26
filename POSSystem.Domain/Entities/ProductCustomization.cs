using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace POSSystem.Domain.Entities
{
    public class ProductCustomization
    {
        public Guid ProductId { get; set; }
        public Product Product { get; set; } = null!;

        public int CustomizationId { get; set; }
        public Customization Customization { get; set; } = null!;
    }
}
