using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using POSSystem.Application.DTOs;
using POSSystem.Application.Interfaces;
using POSSystem.Domain.Entities;
using POSSystem.Infrastructure.Persistence;

namespace POSSystem.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class AreasController : ControllerBase
    {
        private readonly IGenericRepository<Area> _areaRepository;
        private readonly ApplicationDbContext _context;
        private readonly IMapper _mapper;

        public AreasController(
            IGenericRepository<Area> areaRepository,
            ApplicationDbContext context,
            IMapper mapper)
        {
            _areaRepository = areaRepository;
            _context = context;
            _mapper = mapper;
        }

        // 1. SƠ ĐỒ BÀN THEO CHI NHÁNH (màn hình POS) — chỉ khu vực & bàn đang hoạt động
        [HttpGet("branch/{branchId}/map")]
        public async Task<IActionResult> GetTableMapByBranch(Guid branchId)
        {
            var areas = await _context.Areas
                .Where(a => a.BranchId == branchId && a.IsActive && !a.IsDeleted)
                .Include(a => a.Tables)
                .ToListAsync();

            var dtos = areas.Select(a => new AreaDto
            {
                Id = a.Id,
                BranchId = a.BranchId,
                Code = a.Code,
                Name = a.Name,
                IsActive = a.IsActive,
                Tables = a.Tables
                    .Where(t => t.IsActive && !t.IsDeleted)
                    .OrderBy(t => t.Name)
                    .Select(t => new TableDto
                    {
                        Id = t.Id,
                        Code = t.Code,
                        Name = t.Name,
                        Status = t.Status
                    }).ToList()
            }).OrderBy(a => a.Name).ToList();

            return Ok(dtos);
        }

        // 2. DANH SÁCH KHU VỰC (trang quản trị)
        [HttpGet]
        public async Task<IActionResult> GetAreas([FromQuery] Guid branchId)
        {
            if (branchId == Guid.Empty)
                return BadRequest(new { message = "Thiếu branchId." });

            var areas = (await _areaRepository.FindAsync(a => a.BranchId == branchId && !a.IsDeleted))
                .OrderBy(a => a.Name).ToList();
            return Ok(_mapper.Map<List<AreaDto>>(areas));
        }

        // 3. TẠO KHU VỰC
        [HttpPost]
        public async Task<IActionResult> CreateArea(CreateAreaDto dto)
        {
            if (!await _context.Branches.AnyAsync(b => b.Id == dto.BranchId))
                return BadRequest(new { message = "Chi nhánh không tồn tại." });

            var area = _mapper.Map<Area>(dto);
            area.Id = Guid.NewGuid();

            await _areaRepository.AddAsync(area);
            await _areaRepository.SaveChangesAsync();
            return Ok(new { message = "Tạo khu vực thành công.", id = area.Id });
        }

        // 4. CẬP NHẬT KHU VỰC
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateArea(Guid id, [FromBody] UpdateAreaDto dto)
        {
            var area = await _areaRepository.GetByIdAsync(id);
            if (area == null)
                return NotFound(new { message = "Không tìm thấy khu vực cần cập nhật." });
            if (!await _context.Branches.AnyAsync(b => b.Id == dto.BranchId))
                return BadRequest(new { message = "Chi nhánh không tồn tại." });

            area.Name = dto.Name;
            area.Code = dto.Code;
            area.BranchId = dto.BranchId;
            area.IsActive = dto.IsActive;

            _areaRepository.Update(area);
            await _areaRepository.SaveChangesAsync();
            return Ok(new { message = "Cập nhật khu vực thành công." });
        }

        // 5. XÓA MỀM KHU VỰC (chặn khi còn bàn chưa xóa)
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteArea(Guid id)
        {
            var area = await _areaRepository.GetByIdAsync(id);
            if (area == null || area.IsDeleted)
                return NotFound(new { message = "Không tìm thấy khu vực." });

            var hasTables = await _context.StoreTables.AnyAsync(t => t.AreaId == id && !t.IsDeleted);
            if (hasTables)
                return BadRequest(new { message = "Khu vực còn bàn, vui lòng xóa hết bàn trước." });

            area.IsDeleted = true;
            area.IsActive = false;
            _areaRepository.Update(area);
            await _areaRepository.SaveChangesAsync();
            return Ok(new { message = "Đã xóa khu vực." });
        }
    }
}
