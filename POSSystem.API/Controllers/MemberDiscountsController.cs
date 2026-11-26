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
    [Authorize]
    public class MemberDiscountsController : ControllerBase
    {
        private readonly IGenericRepository<MemberDiscount> _memberDiscountRepository;
        private readonly IMapper _mapper;

        public MemberDiscountsController(IGenericRepository<MemberDiscount> memberDiscountRepository, IMapper mapper)
        {
            _memberDiscountRepository = memberDiscountRepository;
            _mapper = mapper;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] string? keyword, [FromQuery] Guid? branchId)
        {
            var discounts = await _memberDiscountRepository.GetAllAsync();
            discounts = discounts.Where(d => d.Status != "DELETED");

            if (!string.IsNullOrWhiteSpace(keyword))
            {
                discounts = discounts.Where(d =>
                    d.Name.Contains(keyword, StringComparison.OrdinalIgnoreCase) ||
                    d.MemberTier.Contains(keyword, StringComparison.OrdinalIgnoreCase));
            }

            if (branchId.HasValue)
            {
                discounts = discounts.Where(d => d.AppliedBranchId == branchId.Value || d.AppliedBranchId == null);
            }

            var dtos = _mapper.Map<IEnumerable<MemberDiscountDto>>(discounts.OrderBy(d => d.MemberTier));
            return Ok(dtos);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var discount = await _memberDiscountRepository.GetByIdAsync(id);
            if (discount == null || discount.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy chương trình." });

            return Ok(_mapper.Map<MemberDiscountDto>(discount));
        }

        [HttpPost]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> Create(CreateMemberDiscountDto dto)
        {
            var discount = _mapper.Map<MemberDiscount>(dto);
            discount.Id = Guid.NewGuid();
            discount.Status = dto.IsActive ? "ACTIVE" : "INACTIVE";

            await _memberDiscountRepository.AddAsync(discount);
            await _memberDiscountRepository.SaveChangesAsync();

            return Ok(new { message = "Tạo chương trình thành công." });
        }

        [HttpPut("{id}")]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> Update(Guid id, UpdateMemberDiscountDto dto)
        {
            var discount = await _memberDiscountRepository.GetByIdAsync(id);
            if (discount == null || discount.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy chương trình." });

            _mapper.Map(dto, discount);
            discount.Status = dto.IsActive ? "ACTIVE" : "INACTIVE";

            _memberDiscountRepository.Update(discount);
            await _memberDiscountRepository.SaveChangesAsync();

            return Ok(new { message = "Cập nhật thành công." });
        }

        [HttpPut("{id}/toggle-status")]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> ToggleStatus(Guid id)
        {
            var discount = await _memberDiscountRepository.GetByIdAsync(id);
            if (discount == null || discount.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy chương trình." });

            discount.Status = discount.Status == "ACTIVE" ? "INACTIVE" : "ACTIVE";

            _memberDiscountRepository.Update(discount);
            await _memberDiscountRepository.SaveChangesAsync();

            return Ok(new { message = "Đã thay đổi trạng thái.", status = discount.Status });
        }

        [HttpDelete("{id}")]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> Delete(Guid id)
        {
            var discount = await _memberDiscountRepository.GetByIdAsync(id);
            if (discount == null || discount.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy chương trình." });

            discount.Status = "DELETED";

            _memberDiscountRepository.Update(discount);
            await _memberDiscountRepository.SaveChangesAsync();

            return Ok(new { message = "Xóa chương trình thành công." });
        }
    }
}