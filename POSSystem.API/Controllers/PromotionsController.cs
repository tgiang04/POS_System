using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using POSSystem.Application.DTOs;
using POSSystem.Application.Interfaces;
using POSSystem.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace POSSystem.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize] // Bắt buộc đăng nhập
    public class PromotionsController : ControllerBase
    {
        private readonly IGenericRepository<Promotion> _promotionRepository;
        private readonly IMapper _mapper;

        public PromotionsController(IGenericRepository<Promotion> promotionRepository, IMapper mapper)
        {
            _promotionRepository = promotionRepository;
            _mapper = mapper;
        }

        // =========================================================
        // 1. LẤY DANH SÁCH & TÌM KIẾM
        // =========================================================
        [HttpGet]
        public async Task<IActionResult> GetAll(
            [FromQuery] string? keyword,
            [FromQuery] Guid? branchId)
        {
            var promotions = await _promotionRepository.GetAllAsync();

            // Loại bỏ các CTKM đã bị xóa mềm
            promotions = promotions.Where(p => p.Status != "DELETED");

            // Lọc theo từ khóa (Mã hoặc Tên)
            if (!string.IsNullOrWhiteSpace(keyword))
            {
                promotions = promotions.Where(p =>
                    p.Name.Contains(keyword, StringComparison.OrdinalIgnoreCase) ||
                    p.Code.Contains(keyword, StringComparison.OrdinalIgnoreCase));
            }

            // Lọc theo Cửa hàng (Branch)
            if (branchId.HasValue)
            {
                promotions = promotions.Where(p => p.AppliedBranchId == branchId.Value || p.AppliedBranchId == null);
            }

            var dtos = _mapper.Map<IEnumerable<PromotionDto>>(promotions.OrderByDescending(p => p.ValidFrom));
            return Ok(dtos);
        }

        // =========================================================
        // 2. LẤY CHI TIẾT 1 CHƯƠNG TRÌNH
        // =========================================================
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var promotion = await _promotionRepository.GetByIdAsync(id);
            if (promotion == null || promotion.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy chương trình khuyến mãi." });

            var dto = _mapper.Map<PromotionDto>(promotion);
            return Ok(dto);
        }

        // =========================================================
        // 3. TẠO CHƯƠNG TRÌNH MỚI
        // =========================================================
        [HttpPost]
        [Authorize(Policy = "AdminArea")] // Chỉ quản lý mới được tạo khuyến mãi
        public async Task<IActionResult> CreatePromotion(CreatePromotionDto dto)
        {
            var promotion = _mapper.Map<Promotion>(dto);
            promotion.Id = Guid.NewGuid();
            promotion.Status = dto.IsActive ? "ACTIVE" : "INACTIVE";

            await _promotionRepository.AddAsync(promotion);
            await _promotionRepository.SaveChangesAsync();

            return Ok(new { message = "Tạo mã khuyến mãi thành công.", code = promotion.Code });
        }

        // =========================================================
        // 4. CẬP NHẬT CHƯƠNG TRÌNH
        // =========================================================
        [HttpPut("{id}")]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> UpdatePromotion(Guid id, UpdatePromotionDto dto)
        {
            var promotion = await _promotionRepository.GetByIdAsync(id);
            if (promotion == null || promotion.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy chương trình khuyến mãi." });

            _mapper.Map(dto, promotion);
            promotion.Status = dto.IsActive ? "ACTIVE" : "INACTIVE";

            _promotionRepository.Update(promotion);
            await _promotionRepository.SaveChangesAsync();

            return Ok(new { message = "Cập nhật thành công." });
        }

        // =========================================================
        // 5. CẬP NHẬT NHANH TRẠNG THÁI (CHO SWITCH TRÊN UI)
        // =========================================================
        [HttpPut("{id}/toggle-status")]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> ToggleStatus(Guid id)
        {
            var promotion = await _promotionRepository.GetByIdAsync(id);
            if (promotion == null || promotion.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy chương trình khuyến mãi." });

            promotion.Status = promotion.Status == "ACTIVE" ? "INACTIVE" : "ACTIVE";

            _promotionRepository.Update(promotion);
            await _promotionRepository.SaveChangesAsync();

            return Ok(new { message = "Đã thay đổi trạng thái.", status = promotion.Status });
        }

        // =========================================================
        // 6. XÓA MỀM CHƯƠNG TRÌNH
        // =========================================================
        [HttpDelete("{id}")]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> DeletePromotion(Guid id)
        {
            var promotion = await _promotionRepository.GetByIdAsync(id);
            if (promotion == null || promotion.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy chương trình khuyến mãi." });

            promotion.Status = "DELETED";

            _promotionRepository.Update(promotion);
            await _promotionRepository.SaveChangesAsync();

            return Ok(new { message = "Đã xóa chương trình khuyến mãi." });
        }

        // =========================================================
        // 7. KIỂM TRA MÃ & TÍNH TOÁN (Dành cho màn hình POS)
        // =========================================================
        [HttpGet("validate")]
        public async Task<IActionResult> ValidatePromotion(
            [FromQuery] string code,
            [FromQuery] decimal orderTotal,
            [FromQuery] Guid? branchId)
        {
            var promotions = await _promotionRepository.FindAsync(p => p.Code == code);
            var promo = promotions.FirstOrDefault();

            // Dùng chung PromotionCalculator để POS và lúc tạo hóa đơn luôn cho cùng kết quả
            var eval = POSSystem.Application.Common.PromotionCalculator.Evaluate(
                promo, orderTotal, branchId ?? Guid.Empty, DateTime.UtcNow);

            if (!eval.IsValid)
                return BadRequest(new { message = eval.Error });

            return Ok(new
            {
                message = "Áp dụng thành công",
                discountAmount = eval.DiscountAmount,
                finalTotal = orderTotal - eval.DiscountAmount
            });
        }
    }
}