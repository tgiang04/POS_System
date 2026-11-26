using System;
using POSSystem.Domain.Entities;

namespace POSSystem.Application.Common
{
    public class PromotionEvaluation
    {
        public bool IsValid { get; set; }
        public string? Error { get; set; }
        public decimal DiscountAmount { get; set; }
    }

    public static class PromotionCalculator
    {
        // Đánh giá 1 mã khuyến mãi cho 1 đơn. Dùng chung cho POS (validate) và lúc tạo hóa đơn
        // để 2 nơi luôn ra cùng kết quả.
        public static PromotionEvaluation Evaluate(Promotion? promo, decimal orderSubTotal, Guid branchId, DateTime nowUtc)
        {
            if (promo == null || promo.Status != "ACTIVE")
                return new PromotionEvaluation { IsValid = false, Error = "Mã khuyến mãi không tồn tại hoặc đã ngừng." };

            if (nowUtc < promo.ValidFrom || nowUtc > promo.ValidTo)
                return new PromotionEvaluation { IsValid = false, Error = "Mã khuyến mãi không trong thời gian áp dụng." };

            if (promo.AppliedBranchId != null && promo.AppliedBranchId != branchId)
                return new PromotionEvaluation { IsValid = false, Error = "Mã khuyến mãi không áp dụng cho chi nhánh này." };

            if (orderSubTotal < promo.MinOrderAmount)
                return new PromotionEvaluation { IsValid = false, Error = $"Đơn chưa đạt giá trị tối thiểu ({promo.MinOrderAmount:N0}) để áp dụng mã." };

            var discount = orderSubTotal * (promo.DiscountPercentage / 100m);
            if (promo.MaxDiscountAmount > 0 && discount > promo.MaxDiscountAmount)
                discount = promo.MaxDiscountAmount;

            return new PromotionEvaluation { IsValid = true, DiscountAmount = Math.Round(discount, 2) };
        }
    }
}
