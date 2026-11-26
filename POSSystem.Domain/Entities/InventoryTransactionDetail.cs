using System;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    // Một dòng chi tiết trong phiếu kho. Tham chiếu ĐÚNG MỘT trong hai:
    // - IngredientId: nhập/xuất nguyên liệu (đa số trường hợp)
    // - ProductId   : nhập/xuất hàng bán trực tiếp (Product.ManageStock = true)
    public class InventoryTransactionDetail : BaseEntity<Guid>
    {
        public Guid TransactionId { get; set; }

        public Guid? IngredientId { get; set; }
        public Guid? ProductId { get; set; }

        public decimal Quantity { get; set; } = 0;
        public decimal Price { get; set; } = 0; // Giá vốn nhập/xuất trên 1 đơn vị

        public InventoryTransaction Transaction { get; set; } = null!;
        public Ingredient? Ingredient { get; set; }
        public Product? Product { get; set; }
    }
}
