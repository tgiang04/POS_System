using System;
using System.Threading.Tasks;
using AutoMapper;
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
    [Authorize]
    public class InvoiceSettingsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IMapper _mapper;
        private readonly IDateTimeHelper _clock;

        public InvoiceSettingsController(ApplicationDbContext context, IMapper mapper, IDateTimeHelper clock)
        {
            _context = context;
            _mapper = mapper;
            _clock = clock;
        }

        // Lấy cấu hình của 1 chi nhánh. Chưa cấu hình -> trả về mặc định (kèm HeaderText suy ra từ chi nhánh).
        [HttpGet("branch/{branchId}")]
        public async Task<IActionResult> GetByBranch(Guid branchId)
        {
            var branch = await _context.Branches.FirstOrDefaultAsync(b => b.Id == branchId && !b.IsDeleted);
            if (branch == null) return NotFound(new { message = "Không tìm thấy chi nhánh." });

            var setting = await _context.InvoiceSettings.FirstOrDefaultAsync(s => s.BranchId == branchId);
            var dto = setting != null
                ? _mapper.Map<InvoiceSettingDto>(setting)
                : new InvoiceSettingDto { BranchId = branchId };

            if (string.IsNullOrWhiteSpace(dto.HeaderText))
                dto.HeaderText = $"{branch.Name}\n{branch.Address}\nĐT: {branch.Phone}";

            return Ok(dto);
        }

        // Upsert cấu hình cho 1 chi nhánh.
        [HttpPut("branch/{branchId}")]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> Upsert(Guid branchId, InvoiceSettingDto dto)
        {
            if (!await _context.Branches.AnyAsync(b => b.Id == branchId && !b.IsDeleted))
                return NotFound(new { message = "Không tìm thấy chi nhánh." });

            if (dto.FontScale < 50 || dto.FontScale > 200)
                return BadRequest(new { message = "Cỡ chữ chỉ nhận 50–200%." });
            if (dto.PaperWidthMm != 58 && dto.PaperWidthMm != 80)
                return BadRequest(new { message = "Khổ giấy chỉ nhận 58mm hoặc 80mm." });

            var setting = await _context.InvoiceSettings.FirstOrDefaultAsync(s => s.BranchId == branchId);
            if (setting == null)
            {
                setting = new InvoiceSetting { Id = Guid.NewGuid(), BranchId = branchId };
                await _context.InvoiceSettings.AddAsync(setting);
            }

            _mapper.Map(dto, setting);
            setting.BranchId = branchId;
            setting.UpdatedAt = _clock.UtcNow;

            await _context.SaveChangesAsync();
            return Ok(new { message = "Đã lưu cấu hình mẫu hoá đơn." });
        }
    }
}
