using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using POSSystem.Application.DTOs;
using POSSystem.Application.Interfaces;
using POSSystem.Domain.Entities;

namespace POSSystem.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Policy = "AdminArea")]
    public class IngredientsController : ControllerBase
    {
        private readonly IGenericRepository<Ingredient> _ingredientRepository;
        private readonly IGenericRepository<Unit> _unitRepository;
        private readonly IMapper _mapper;

        public IngredientsController(
            IGenericRepository<Ingredient> ingredientRepository,
            IGenericRepository<Unit> unitRepository,
            IMapper mapper)
        {
            _ingredientRepository = ingredientRepository;
            _unitRepository = unitRepository;
            _mapper = mapper;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] string? keyword, [FromQuery] string? status)
        {
            var ingredients = (await _ingredientRepository.GetAllAsync())
                .Where(i => i.Status != "DELETED");

            if (!string.IsNullOrWhiteSpace(keyword))
                ingredients = ingredients.Where(i =>
                    i.Name.Contains(keyword, StringComparison.OrdinalIgnoreCase) ||
                    i.Code.Contains(keyword, StringComparison.OrdinalIgnoreCase));

            if (!string.IsNullOrWhiteSpace(status))
                ingredients = ingredients.Where(i => i.Status.Equals(status, StringComparison.OrdinalIgnoreCase));

            var list = ingredients.OrderBy(i => i.Name).ToList();
            var dtos = _mapper.Map<List<IngredientDto>>(list);
            await FillUnitNames(dtos);
            return Ok(dtos);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var ingredient = await _ingredientRepository.GetByIdAsync(id);
            if (ingredient == null || ingredient.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy nguyên liệu." });

            var dto = _mapper.Map<IngredientDto>(ingredient);
            await FillUnitNames(new[] { dto });
            return Ok(dto);
        }

        [HttpPost]
        public async Task<IActionResult> Create(CreateIngredientDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name))
                return BadRequest(new { message = "Tên nguyên liệu không được để trống." });
            if (await _unitRepository.GetByIdAsync(dto.UnitId) == null)
                return BadRequest(new { message = "Đơn vị tính không hợp lệ." });
            if (dto.MinQuantity < 0 || dto.CostPrice < 0)
                return BadRequest(new { message = "Số lượng tối thiểu / giá vốn không được âm." });

            var existing = await _ingredientRepository.FindAsync(i => i.Code == dto.Code && i.Status != "DELETED");
            if (!string.IsNullOrWhiteSpace(dto.Code) && existing.Any())
                return BadRequest(new { message = "Mã nguyên liệu đã tồn tại." });

            var ingredient = _mapper.Map<Ingredient>(dto);
            ingredient.Id = Guid.NewGuid();
            ingredient.Status = dto.IsActive ? "ACTIVE" : "INACTIVE";

            await _ingredientRepository.AddAsync(ingredient);
            await _ingredientRepository.SaveChangesAsync();
            return Ok(new { message = "Thêm nguyên liệu thành công.", id = ingredient.Id });
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(Guid id, UpdateIngredientDto dto)
        {
            var ingredient = await _ingredientRepository.GetByIdAsync(id);
            if (ingredient == null || ingredient.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy nguyên liệu." });
            if (await _unitRepository.GetByIdAsync(dto.UnitId) == null)
                return BadRequest(new { message = "Đơn vị tính không hợp lệ." });
            if (dto.MinQuantity < 0 || dto.CostPrice < 0)
                return BadRequest(new { message = "Số lượng tối thiểu / giá vốn không được âm." });

            _mapper.Map(dto, ingredient);
            ingredient.Status = dto.IsActive ? "ACTIVE" : "INACTIVE";

            _ingredientRepository.Update(ingredient);
            await _ingredientRepository.SaveChangesAsync();
            return Ok(new { message = "Cập nhật nguyên liệu thành công." });
        }

        [HttpPut("{id}/toggle-status")]
        public async Task<IActionResult> ToggleStatus(Guid id)
        {
            var ingredient = await _ingredientRepository.GetByIdAsync(id);
            if (ingredient == null || ingredient.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy nguyên liệu." });

            ingredient.Status = ingredient.Status == "ACTIVE" ? "INACTIVE" : "ACTIVE";
            _ingredientRepository.Update(ingredient);
            await _ingredientRepository.SaveChangesAsync();
            return Ok(new { message = "Đã cập nhật trạng thái.", status = ingredient.Status });
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(Guid id)
        {
            var ingredient = await _ingredientRepository.GetByIdAsync(id);
            if (ingredient == null || ingredient.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy nguyên liệu." });

            ingredient.Status = "DELETED";
            _ingredientRepository.Update(ingredient);
            await _ingredientRepository.SaveChangesAsync();
            return Ok(new { message = "Xóa nguyên liệu thành công." });
        }

        private async Task FillUnitNames(IEnumerable<IngredientDto> dtos)
        {
            var units = (await _unitRepository.GetAllAsync()).ToDictionary(u => u.Id, u => u.Name);
            foreach (var dto in dtos)
                dto.UnitName = units.GetValueOrDefault(dto.UnitId, string.Empty);
        }
    }
}
