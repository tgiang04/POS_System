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
    public class CombosController : ControllerBase
    {
        private readonly IGenericRepository<Combo> _comboRepository;
        private readonly IMapper _mapper;

        public CombosController(IGenericRepository<Combo> comboRepository, IMapper mapper)
        {
            _comboRepository = comboRepository;
            _mapper = mapper;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll(
            [FromQuery] string? keyword,
            [FromQuery] Guid? branchId)
        {
            var combos = await _comboRepository.GetAllAsync();

            combos = combos.Where(c => c.Status != "DELETED");

            if (!string.IsNullOrWhiteSpace(keyword))
            {
                combos = combos.Where(c =>
                    c.Name.Contains(keyword, StringComparison.OrdinalIgnoreCase) ||
                    c.Code.Contains(keyword, StringComparison.OrdinalIgnoreCase));
            }

            if (branchId.HasValue)
            {
                combos = combos.Where(c => c.AppliedBranchId == branchId.Value || c.AppliedBranchId == null);
            }

            var dtos = _mapper.Map<IEnumerable<ComboDto>>(combos.OrderBy(c => c.Name));
            return Ok(dtos);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var combo = await _comboRepository.GetByIdAsync(id);
            if (combo == null || combo.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy Combo." });

            var dto = _mapper.Map<ComboDto>(combo);
            return Ok(dto);
        }

        [HttpPost]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> Create(CreateComboDto dto)
        {
            var combo = _mapper.Map<Combo>(dto);
            combo.Id = Guid.NewGuid();
            combo.Status = dto.IsActive ? "ACTIVE" : "INACTIVE";

            await _comboRepository.AddAsync(combo);
            await _comboRepository.SaveChangesAsync();

            return Ok(new { message = "Tạo Combo thành công.", code = combo.Code });
        }

        [HttpPut("{id}")]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> Update(Guid id, UpdateComboDto dto)
        {
            var combo = await _comboRepository.GetByIdAsync(id);
            if (combo == null || combo.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy Combo." });

            _mapper.Map(dto, combo);
            combo.Status = dto.IsActive ? "ACTIVE" : "INACTIVE";

            _comboRepository.Update(combo);
            await _comboRepository.SaveChangesAsync();

            return Ok(new { message = "Cập nhật Combo thành công." });
        }

        [HttpPut("{id}/toggle-status")]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> ToggleStatus(Guid id)
        {
            var combo = await _comboRepository.GetByIdAsync(id);
            if (combo == null || combo.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy Combo." });

            combo.Status = combo.Status == "ACTIVE" ? "INACTIVE" : "ACTIVE";

            _comboRepository.Update(combo);
            await _comboRepository.SaveChangesAsync();

            return Ok(new { message = "Đã thay đổi trạng thái.", status = combo.Status });
        }

        [HttpDelete("{id}")]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> Delete(Guid id)
        {
            var combo = await _comboRepository.GetByIdAsync(id);
            if (combo == null || combo.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy Combo." });

            combo.Status = "DELETED";

            _comboRepository.Update(combo);
            await _comboRepository.SaveChangesAsync();

            return Ok(new { message = "Xóa Combo thành công." });
        }
    }
}