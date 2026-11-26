using System;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    // Định lượng: 1 dòng = 1 nguyên liệu cần cho 1 đơn vị sản phẩm.
    // VD: 1 ly "Trà sữa" cần 150 ml Sữa tươi + 20 g Trà + 30 g Trân châu.
    public class ProductRecipe : BaseEntity<Guid>
    {
        public Guid ProductId { get; set; }
        public Guid IngredientId { get; set; }

        public decimal Quantity { get; set; } = 0; // Lượng nguyên liệu cho 1 đơn vị sản phẩm

        // Navigation
        public Product Product { get; set; } = null!;
        public Ingredient Ingredient { get; set; } = null!;
    }
}
