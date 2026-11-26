using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using POSSystem.Application.DTOs;
using POSSystem.Application.Interfaces;
using POSSystem.Domain.Entities;

namespace POSSystem.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class OrderSourcesController : ControllerBase
    {
        private readonly IGenericRepository<OrderSource> _repository;

        public OrderSourcesController(IGenericRepository<OrderSource> repository)
        {
            _repository = repository;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var sources = (await _repository.GetAllAsync())
                .Where(s => !s.IsDeleted)
                .OrderBy(s => s.Name)
                .Select(s => new OrderSourceDto
                {
                    Id = s.Id,
                    Code = s.Code,
                    Name = s.Name,
                    IsActive = s.IsActive
                }).ToList();

            return Ok(sources);
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateOrderSourceDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name))
                return BadRequest(new { message = "Tên nguồn đơn không được để trống." });

            var dup = await _repository.FindAsync(s => s.Code == dto.Code.ToUpper() && !s.IsDeleted);
            if (!string.IsNullOrWhiteSpace(dto.Code) && dup.Any())
                return BadRequest(new { message = "Mã nguồn đơn đã tồn tại." });

            var newSource = new OrderSource
            {
                Code = dto.Code.ToUpper(),
                Name = dto.Name,
                IsActive = dto.IsActive,
                CreatedAt = DateTime.UtcNow,
                IsDeleted = false
            };

            await _repository.AddAsync(newSource);
            await _repository.SaveChangesAsync();
            return Ok(new { message = "Tạo nguồn đơn hàng thành công.", id = newSource.Id });
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateOrderSourceDto dto)
        {
            var source = await _repository.GetByIdAsync(id);
            if (source == null || source.IsDeleted)
                return NotFound(new { message = "Không tìm thấy nguồn đơn hàng." });

            source.Name = dto.Name;
            source.IsActive = dto.IsActive;
            source.UpdatedAt = DateTime.UtcNow;

            _repository.Update(source);
            await _repository.SaveChangesAsync();
            return Ok(new { message = "Cập nhật nguồn đơn hàng thành công." });
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var source = await _repository.GetByIdAsync(id);
            if (source == null || source.IsDeleted)
                return NotFound(new { message = "Không tìm thấy nguồn đơn hàng." });

            source.IsDeleted = true;
            source.IsActive = false;
            source.UpdatedAt = DateTime.UtcNow;

            _repository.Update(source);
            await _repository.SaveChangesAsync();
            return Ok(new { message = "Xóa nguồn đơn hàng thành công." });
        }
    }
}
