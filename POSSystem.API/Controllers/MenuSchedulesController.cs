using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using POSSystem.Application.Common;
using POSSystem.Application.DTOs;
using POSSystem.Domain.Entities;
using POSSystem.Infrastructure.Persistence;

namespace POSSystem.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Policy = "AdminArea")]
    public class MenuSchedulesController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IDateTimeHelper _clock;

        public MenuSchedulesController(ApplicationDbContext context, IDateTimeHelper clock)
        {
            _context = context;
            _clock = clock;
        }

        // GET: /api/menuschedules?branchId=&status=upcoming|ongoing|ended
        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] Guid? branchId, [FromQuery] string? status)
        {
            var query = _context.MenuSchedules
                .Include(s => s.ScheduleDetails)
                .Where(s => s.Status != "DELETED");

            if (branchId.HasValue)
                query = query.Where(s => s.BranchId == branchId.Value);

            var now = _clock.UtcNow;
            query = status switch
            {
                "upcoming" => query.Where(s => s.FromDate > now),
                "ongoing" => query.Where(s => s.FromDate <= now && s.ToDate >= now),
                "ended" => query.Where(s => s.ToDate < now),
                _ => query,
            };

            var schedules = await query.OrderByDescending(s => s.FromDate).ToListAsync();

            var branches = await _context.Branches.ToDictionaryAsync(b => b.Id, b => b.Name);
            var productIds = schedules.SelectMany(s => s.ScheduleDetails).Select(d => d.ProductId).Distinct().ToList();
            var products = await _context.Products.Where(p => productIds.Contains(p.Id))
                .ToDictionaryAsync(p => p.Id, p => p.Name);

            var dtos = schedules.Select(s => ToDto(s, branches, products)).ToList();
            return Ok(dtos);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var schedule = await _context.MenuSchedules
                .Include(s => s.ScheduleDetails)
                .FirstOrDefaultAsync(s => s.Id == id && s.Status != "DELETED");
            if (schedule == null) return NotFound(new { message = "Không tìm thấy lịch thực đơn." });

            var branches = await _context.Branches.ToDictionaryAsync(b => b.Id, b => b.Name);
            var productIds = schedule.ScheduleDetails.Select(d => d.ProductId).ToList();
            var products = await _context.Products.Where(p => productIds.Contains(p.Id))
                .ToDictionaryAsync(p => p.Id, p => p.Name);

            return Ok(ToDto(schedule, branches, products));
        }

        [HttpPost]
        public async Task<IActionResult> Create(SaveMenuScheduleDto dto)
        {
            var error = await Validate(dto);
            if (error != null) return BadRequest(new { message = error });

            var schedule = new MenuSchedule
            {
                Id = Guid.NewGuid(),
                Name = dto.Name,
                BranchId = dto.BranchId,
                FromDate = dto.FromDate,
                ToDate = dto.ToDate,
                Status = dto.IsActive ? "ACTIVE" : "INACTIVE",
            };
            foreach (var line in dto.Details ?? new())
            {
                schedule.ScheduleDetails.Add(new MenuScheduleDetail
                {
                    Id = Guid.NewGuid(),
                    MenuScheduleId = schedule.Id,
                    ProductId = line.ProductId,
                    DiscountAmount = line.DiscountAmount,
                    DiscountPercentage = line.DiscountPercentage,
                });
            }

            await _context.MenuSchedules.AddAsync(schedule);
            await _context.SaveChangesAsync();
            return Ok(new { message = "Tạo lịch thực đơn thành công.", id = schedule.Id });
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(Guid id, SaveMenuScheduleDto dto)
        {
            var schedule = await _context.MenuSchedules
                .Include(s => s.ScheduleDetails)
                .FirstOrDefaultAsync(s => s.Id == id && s.Status != "DELETED");
            if (schedule == null) return NotFound(new { message = "Không tìm thấy lịch thực đơn." });

            var error = await Validate(dto);
            if (error != null) return BadRequest(new { message = error });

            schedule.Name = dto.Name;
            schedule.BranchId = dto.BranchId;
            schedule.FromDate = dto.FromDate;
            schedule.ToDate = dto.ToDate;
            schedule.Status = dto.IsActive ? "ACTIVE" : "INACTIVE";

            _context.MenuScheduleDetails.RemoveRange(schedule.ScheduleDetails);
            schedule.ScheduleDetails.Clear();
            foreach (var line in dto.Details ?? new())
            {
                schedule.ScheduleDetails.Add(new MenuScheduleDetail
                {
                    Id = Guid.NewGuid(),
                    MenuScheduleId = schedule.Id,
                    ProductId = line.ProductId,
                    DiscountAmount = line.DiscountAmount,
                    DiscountPercentage = line.DiscountPercentage,
                });
            }

            await _context.SaveChangesAsync();
            return Ok(new { message = "Cập nhật lịch thực đơn thành công." });
        }

        [HttpPut("{id}/toggle-status")]
        public async Task<IActionResult> ToggleStatus(Guid id)
        {
            var schedule = await _context.MenuSchedules.FirstOrDefaultAsync(s => s.Id == id && s.Status != "DELETED");
            if (schedule == null) return NotFound(new { message = "Không tìm thấy lịch thực đơn." });

            schedule.Status = schedule.Status == "ACTIVE" ? "INACTIVE" : "ACTIVE";
            await _context.SaveChangesAsync();
            return Ok(new { message = "Đã đổi trạng thái.", status = schedule.Status });
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(Guid id)
        {
            var schedule = await _context.MenuSchedules.FirstOrDefaultAsync(s => s.Id == id && s.Status != "DELETED");
            if (schedule == null) return NotFound(new { message = "Không tìm thấy lịch thực đơn." });

            schedule.Status = "DELETED";
            await _context.SaveChangesAsync();
            return Ok(new { message = "Đã xóa lịch thực đơn." });
        }

        private async Task<string?> Validate(SaveMenuScheduleDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name)) return "Tên lịch không được để trống.";
            if (dto.ToDate <= dto.FromDate) return "Ngày kết thúc phải sau ngày bắt đầu.";
            if (!await _context.Branches.AnyAsync(b => b.Id == dto.BranchId && !b.IsDeleted))
                return "Chi nhánh không tồn tại.";

            var lines = dto.Details ?? new();
            if (lines.GroupBy(l => l.ProductId).Any(g => g.Count() > 1))
                return "Sản phẩm bị trùng trong danh sách.";
            if (lines.Any(l => l.DiscountAmount < 0 || l.DiscountPercentage < 0 || l.DiscountPercentage > 100))
                return "Giá trị giảm giá không hợp lệ.";

            var ids = lines.Select(l => l.ProductId).ToList();
            var valid = await _context.Products.Where(p => ids.Contains(p.Id) && p.Status != "DELETED")
                .Select(p => p.Id).ToListAsync();
            if (ids.Except(valid).Any()) return "Có sản phẩm không tồn tại.";
            return null;
        }

        private static MenuScheduleDto ToDto(MenuSchedule s,
            IDictionary<Guid, string> branches, IDictionary<Guid, string> products) => new()
        {
            Id = s.Id,
            Name = s.Name,
            BranchId = s.BranchId,
            BranchName = branches.TryGetValue(s.BranchId, out var bn) ? bn : string.Empty,
            FromDate = s.FromDate,
            ToDate = s.ToDate,
            Status = s.Status,
            Details = s.ScheduleDetails.Select(d => new MenuScheduleLineDto
            {
                ProductId = d.ProductId,
                ProductName = products.TryGetValue(d.ProductId, out var pn) ? pn : string.Empty,
                DiscountAmount = d.DiscountAmount,
                DiscountPercentage = d.DiscountPercentage,
            }).ToList(),
        };
    }
}
