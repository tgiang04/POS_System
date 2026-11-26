using System;
using System.Collections.Generic;

namespace POSSystem.Application.DTOs
{
    // Một dòng định lượng: nguyên liệu + số lượng cho 1 đơn vị sản phẩm
    public class ProductRecipeLineDto
    {
        public Guid IngredientId { get; set; }
        public string IngredientName { get; set; } = string.Empty;
        public string UnitName { get; set; } = string.Empty;
        public decimal Quantity { get; set; }
    }

    // Body của PUT /api/products/{id}/recipe — thay toàn bộ công thức
    public class SetProductRecipeDto
    {
        public List<SetProductRecipeLineDto> Lines { get; set; } = new();
    }

    public class SetProductRecipeLineDto
    {
        public Guid IngredientId { get; set; }
        public decimal Quantity { get; set; }
    }
}
