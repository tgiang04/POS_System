using System;
using System.Collections.Generic;

namespace POSSystem.Application.DTOs
{
    // ===== Tạo phiếu nhập/xuất kho thủ công =====
    public class CreateInventoryTransactionDetailDto
    {
        // Chỉ định ĐÚNG MỘT: IngredientId (nguyên liệu) hoặc ProductId (hàng bán trực tiếp)
        public Guid? IngredientId { get; set; }
        public Guid? ProductId { get; set; }

        public decimal Quantity { get; set; }
        public decimal Price { get; set; } // Giá vốn / đơn vị (chủ yếu dùng khi IMPORT)
    }

    public class CreateInventoryTransactionDto
    {
        public Guid BranchId { get; set; }

        // Xem POSSystem.Domain.Constants.InventoryTransactionTypes
        public string TransactionType { get; set; } = string.Empty;
        public string? Note { get; set; }

        public List<CreateInventoryTransactionDetailDto> Details { get; set; } = new();
    }

    // ===== Đọc tồn kho hiện tại =====
    public class InventoryStockDto
    {
        public Guid BranchId { get; set; }
        public string ItemType { get; set; } = string.Empty; // INGREDIENT | PRODUCT
        public Guid ItemId { get; set; }
        public string ItemCode { get; set; } = string.Empty;
        public string ItemName { get; set; } = string.Empty;
        public string UnitName { get; set; } = string.Empty;

        public decimal CurrentQuantity { get; set; }
        public decimal MinQuantity { get; set; }
        public bool IsLow => MinQuantity > 0 && CurrentQuantity <= MinQuantity;
    }

    // ===== Đọc lịch sử phiếu kho =====
    public class InventoryTransactionDto
    {
        public Guid Id { get; set; }
        public string TransactionCode { get; set; } = string.Empty;
        public Guid BranchId { get; set; }
        public string TransactionType { get; set; } = string.Empty;
        public DateTime TransactionDate { get; set; }
        public string? Note { get; set; }
        public List<InventoryTransactionLineDto> Details { get; set; } = new();
    }

    public class InventoryTransactionLineDto
    {
        public string ItemType { get; set; } = string.Empty; // INGREDIENT | PRODUCT
        public Guid ItemId { get; set; }
        public string ItemName { get; set; } = string.Empty;
        public string UnitName { get; set; } = string.Empty;
        public decimal Quantity { get; set; }
        public decimal Price { get; set; }
    }
}
