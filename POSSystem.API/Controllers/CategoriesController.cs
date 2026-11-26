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
    public class CategoriesController : ControllerBase
    {
        private readonly IGenericRepository<ProductCategory> _categoryRepository;
        private readonly IMapper _mapper;

        public CategoriesController(IGenericRepository<ProductCategory> categoryRepository, IMapper mapper)
        {
            _categoryRepository = categoryRepository;
            _mapper = mapper;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] string? keyword)
        {
            var categories = await _categoryRepository.GetAllAsync();

            categories = categories.Where(c => c.Status != "DELETED");

            if (!string.IsNullOrWhiteSpace(keyword))
            {
                categories = categories.Where(c =>
                    c.Name.Contains(keyword, StringComparison.OrdinalIgnoreCase) ||
                    c.Code.Contains(keyword, StringComparison.OrdinalIgnoreCase));
            }

            var dtos = _mapper.Map<IEnumerable<ProductCategoryDto>>(categories.OrderBy(c => c.Name));
            return Ok(dtos);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id) 
        {
            var category = await _categoryRepository.GetByIdAsync(id);
            if (category == null || category.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy nhóm món." });

            var dto = _mapper.Map<ProductCategoryDto>(category);
            return Ok(dto);
        }

        [Authorize(Policy = "AdminArea")]
        [HttpPost]
        public async Task<IActionResult> Create(CreateProductCategoryDto dto)
        {
            var category = _mapper.Map<ProductCategory>(dto);

            category.Status = dto.IsActive ? "ACTIVE" : "INACTIVE";

            await _categoryRepository.AddAsync(category);
            await _categoryRepository.SaveChangesAsync();

            return Ok(new { message = "Tạo nhóm món thành công." });
        }

        [Authorize(Policy = "AdminArea")]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, UpdateProductCategoryDto dto)
        {
            var category = await _categoryRepository.GetByIdAsync(id);
            if (category == null || category.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy nhóm món." });

            _mapper.Map(dto, category);

            category.Status = dto.IsActive ? "ACTIVE" : "INACTIVE";

            _categoryRepository.Update(category);
            await _categoryRepository.SaveChangesAsync();

            return Ok(new { message = "Cập nhật thành công." });
        }

        [Authorize(Policy = "AdminArea")]
        [HttpPut("{id}/toggle-status")]
        public async Task<IActionResult> ToggleStatus(int id)
        {
            var category = await _categoryRepository.GetByIdAsync(id);
            if (category == null || category.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy nhóm món." });

            category.Status = category.Status == "ACTIVE" ? "INACTIVE" : "ACTIVE";

            _categoryRepository.Update(category);
            await _categoryRepository.SaveChangesAsync();

            return Ok(new { message = "Đã cập nhật trạng thái nhóm món.", status = category.Status });
        }

        [Authorize(Policy = "AdminArea")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var category = await _categoryRepository.GetByIdAsync(id);
            if (category == null || category.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy nhóm món." });

            category.Status = "DELETED";

            _categoryRepository.Update(category);
            await _categoryRepository.SaveChangesAsync();

            return Ok(new { message = "Xóa nhóm món thành công." });
        }
    }
}