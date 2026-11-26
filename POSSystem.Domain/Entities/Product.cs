using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    public class Product : BaseEntity<Guid>
    {
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public decimal Price { get; set; } = 0;
        public decimal VAT { get; set; } = 0; // % Thuế VAT (VD: 8, 10)

        public int CategoryId { get; set; }
        public int ProductTypeId { get; set; }
        public int UnitId { get; set; }

        public string Status { get; set; } = "ACTIVE"; // ACTIVE, INACTIVE, DELETED

        // true  = hàng bán trực tiếp (retail, VD pet shop) -> tồn theo InventoryStock của chính sản phẩm.
        // false = món pha chế/chế biến -> khi bán trừ nguyên liệu theo ProductRecipe (định lượng).
        public bool ManageStock { get; set; } = false;

        // Navigation Properties
        public ProductCategory Category { get; set; } = null!;
        public ProductType ProductType { get; set; } = null!;
        public Unit Unit { get; set; } = null!;

        // Mối quan hệ N-N với Customization (Một món có nhiều tùy chỉnh)
        public ICollection<ProductCustomization> ProductCustomizations { get; set; } = new List<ProductCustomization>();

        // Định lượng nguyên liệu cho món này
        public ICollection<ProductRecipe> Recipes { get; set; } = new List<ProductRecipe>();
    }
}
