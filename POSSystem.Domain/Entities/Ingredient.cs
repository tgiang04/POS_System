using System;
using System.Collections.Generic;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    // Nguyên liệu dùng để pha chế / chế biến (sữa, trà, trân châu, cà phê hạt...).
    // Không bán trực tiếp cho khách; tồn kho theo dõi qua IngredientStock.
    public class Ingredient : BaseEntity<Guid>
    {
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;

        public int UnitId { get; set; } // Đơn vị kho cơ bản: g, ml, cái...

        public decimal MinQuantity { get; set; } = 0;  // Ngưỡng cảnh báo tồn thấp
        public decimal CostPrice { get; set; } = 0;    // Giá vốn tham chiếu (lần nhập gần nhất)

        public string Status { get; set; } = "ACTIVE"; // ACTIVE, INACTIVE, DELETED

        // Navigation
        public Unit Unit { get; set; } = null!;
        public ICollection<ProductRecipe> Recipes { get; set; } = new List<ProductRecipe>();
        public ICollection<IngredientStock> Stocks { get; set; } = new List<IngredientStock>();
    }
}
