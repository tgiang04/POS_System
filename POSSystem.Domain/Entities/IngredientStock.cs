using System;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    // Tồn kho nguyên liệu hiện tại theo từng chi nhánh.
    public class IngredientStock : BaseEntity<Guid>
    {
        public Guid BranchId { get; set; }
        public Guid IngredientId { get; set; }
        public decimal CurrentQuantity { get; set; } = 0;

        // Navigation
        public Branch Branch { get; set; } = null!;
        public Ingredient Ingredient { get; set; } = null!;
    }
}
