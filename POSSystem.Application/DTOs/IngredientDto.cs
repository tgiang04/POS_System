using System;

namespace POSSystem.Application.DTOs
{
    public class IngredientDto
    {
        public Guid Id { get; set; }
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;

        public int UnitId { get; set; }
        public string UnitName { get; set; } = string.Empty;

        public decimal MinQuantity { get; set; }
        public decimal CostPrice { get; set; }

        public string Status { get; set; } = string.Empty;
        public bool IsActive => Status == "ACTIVE";
    }

    public class CreateIngredientDto
    {
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public int UnitId { get; set; }
        public decimal MinQuantity { get; set; }
        public decimal CostPrice { get; set; }
        public bool IsActive { get; set; } = true;
    }

    public class UpdateIngredientDto
    {
        public string Name { get; set; } = string.Empty;
        public int UnitId { get; set; }
        public decimal MinQuantity { get; set; }
        public decimal CostPrice { get; set; }
        public bool IsActive { get; set; }
    }
}
