using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using POSSystem.Application.Interfaces;
using POSSystem.Domain.Entities;

namespace POSSystem.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class UnitsController : ControllerBase
    {
        private readonly IGenericRepository<Unit> _unitRepository;

        public UnitsController(IGenericRepository<Unit> unitRepository)
        {
            _unitRepository = unitRepository;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var units = (await _unitRepository.GetAllAsync())
                .OrderBy(u => u.Name)
                .Select(u => new { u.Id, u.Name })
                .ToList();
            return Ok(units);
        }

        [HttpPost]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> Create([FromBody] UnitInputDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name))
                return BadRequest(new { message = "Tên đơn vị không được để trống." });

            var dup = await _unitRepository.FindAsync(u => u.Name == dto.Name.Trim());
            if (dup.Any())
                return BadRequest(new { message = "Đơn vị đã tồn tại." });

            var unit = new Unit { Name = dto.Name.Trim() };
            await _unitRepository.AddAsync(unit);
            await _unitRepository.SaveChangesAsync();
            return Ok(new { message = "Tạo đơn vị thành công.", id = unit.Id });
        }

        [HttpPut("{id}")]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> Update(int id, [FromBody] UnitInputDto dto)
        {
            var unit = await _unitRepository.GetByIdAsync(id);
            if (unit == null) return NotFound(new { message = "Không tìm thấy đơn vị." });
            if (string.IsNullOrWhiteSpace(dto.Name))
                return BadRequest(new { message = "Tên đơn vị không được để trống." });

            unit.Name = dto.Name.Trim();
            _unitRepository.Update(unit);
            await _unitRepository.SaveChangesAsync();
            return Ok(new { message = "Cập nhật đơn vị thành công." });
        }

        public class UnitInputDto
        {
            public string Name { get; set; } = string.Empty;
        }
    }
}
