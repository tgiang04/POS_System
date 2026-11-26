using System;

namespace POSSystem.Application.DTOs
{
    public class ProductDto
    {
        public Guid Id { get; set; }
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public decimal Price { get; set; }
        public decimal Vat { get; set; } // Khớp Product.VAT (AutoMapper không phân biệt hoa/thường)

        public int CategoryId { get; set; }
        public string CategoryName { get; set; } = string.Empty;

        public int ProductTypeId { get; set; }
        public string ProductTypeName { get; set; } = string.Empty;

        public int UnitId { get; set; }
        public string UnitName { get; set; } = string.Empty;

        public bool ManageStock { get; set; }

        // Số dòng định lượng (nguyên liệu) đã khai báo cho món này
        public int RecipeLineCount { get; set; }
        public bool HasRecipe => RecipeLineCount > 0;

        public string Status { get; set; } = string.Empty;
        public bool IsActive => Status == "ACTIVE";
    }

    public class CreateProductDto
    {
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public decimal Price { get; set; }
        public decimal Vat { get; set; }
        public int CategoryId { get; set; }
        public int ProductTypeId { get; set; }
        public int UnitId { get; set; }
        public bool ManageStock { get; set; } = false;
        public string Status { get; set; } = "ACTIVE"; // ACTIVE | INACTIVE
    }

    public class UpdateProductDto
    {
        public string Name { get; set; } = string.Empty;
        public decimal Price { get; set; }
        public decimal Vat { get; set; }
        public int CategoryId { get; set; }
        public int ProductTypeId { get; set; }
        public int UnitId { get; set; }
        public bool ManageStock { get; set; }
        public string Status { get; set; } = string.Empty; // ACTIVE | INACTIVE
    }

    // DTO cho màn hình bán hàng (POS): chỉ món ACTIVE, kèm giá hiệu lực + tình trạng còn hàng
    public class ProductMenuDto
    {
        public Guid Id { get; set; }
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public int CategoryId { get; set; }
        public string CategoryName { get; set; } = string.Empty;
        public decimal Price { get; set; }          // Giá đã áp khuyến mãi lịch thực đơn (nếu có)
        public decimal ListPrice { get; set; }      // Giá niêm yết gốc
        public decimal Vat { get; set; }
        public bool IsAvailable { get; set; } = true;
    }
}
