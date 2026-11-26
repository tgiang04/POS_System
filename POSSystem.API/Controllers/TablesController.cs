using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using POSSystem.Application.DTOs;
using POSSystem.Infrastructure.Persistence;

namespace POSSystem.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class TablesController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public TablesController(ApplicationDbContext context)
        {
            _context = context;
        }

        // 1. DANH SÁCH BÀN (trang quản trị) — bắt buộc lọc theo chi nhánh
        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] Guid branchId, [FromQuery] Guid? areaId)
        {
            if (branchId == Guid.Empty)
                return BadRequest(new { message = "Thiếu branchId." });

            var query = _context.StoreTables
                .Include(t => t.Area)
                .Where(t => !t.IsDeleted && t.Area.BranchId == branchId);

            if (areaId.HasValue)
                query = query.Where(t => t.AreaId == areaId.Value);

            var tables = await query.OrderBy(t => t.Area.Name).ThenBy(t => t.Name).ToListAsync();

            var dtos = tables.Select(t => new AdminTableDto
            {
                Id = t.Id,
                Code = t.Code,
                Name = t.Name,
                AreaId = t.AreaId,
                AreaName = t.Area.Name,
                BranchId = t.Area.BranchId,
                IsActive = t.IsActive,
                Status = t.Status
            }).ToList();

            return Ok(dtos);
        }

        // 2. TẠO BÀN
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateTableDto dto)
        {
            var area = await _context.Areas.FirstOrDefaultAsync(a => a.Id == dto.AreaId);
            if (area == null) return BadRequest(new { message = "Khu vực không tồn tại." });

            var codeExists = await _context.StoreTables
                .AnyAsync(t => !t.IsDeleted && t.AreaId == dto.AreaId && t.Code == dto.Code.ToUpper());
            if (!string.IsNullOrWhiteSpace(dto.Code) && codeExists)
                return BadRequest(new { message = "Mã bàn đã tồn tại trong khu vực này." });

            var table = new Domain.Entities.StoreTable
            {
                Id = Guid.NewGuid(),
                Code = dto.Code.ToUpper(),
                Name = dto.Name,
                AreaId = dto.AreaId,
                IsActive = dto.IsActive,
                Status = "AVAILABLE"
            };

            await _context.StoreTables.AddAsync(table);
            await _context.SaveChangesAsync();
            return Ok(new { message = "Tạo bàn mới thành công.", id = table.Id });
        }

        // 3. CẬP NHẬT BÀN
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(Guid id, [FromBody] UpdateTableDto dto)
        {
            var table = await _context.StoreTables.FirstOrDefaultAsync(t => t.Id == id);
            if (table == null || table.IsDeleted)
                return NotFound(new { message = "Không tìm thấy thông tin bàn." });

            if (!await _context.Areas.AnyAsync(a => a.Id == dto.AreaId))
                return BadRequest(new { message = "Khu vực không tồn tại." });

            table.Name = dto.Name;
            table.AreaId = dto.AreaId;
            table.IsActive = dto.IsActive;

            await _context.SaveChangesAsync();
            return Ok(new { message = "Cập nhật bàn thành công." });
        }

        // 4. XÓA MỀM BÀN
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(Guid id)
        {
            var table = await _context.StoreTables.FirstOrDefaultAsync(t => t.Id == id);
            if (table == null || table.IsDeleted)
                return NotFound(new { message = "Không tìm thấy thông tin bàn." });

            table.IsDeleted = true;
            await _context.SaveChangesAsync();
            return Ok(new { message = "Đã xóa bàn thành công." });
        }
    }
}
