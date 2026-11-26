using System;
using System.Linq;
using System.Text.RegularExpressions;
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
    [Authorize]
    public class BanksController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IDateTimeHelper _clock;

        public BanksController(ApplicationDbContext context, IDateTimeHelper clock)
        {
            _context = context;
            _clock = clock;
        }

        // Danh sách ngân hàng (dùng cho trang quản trị + dropdown Cấu hình thanh toán QR)
        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] bool activeOnly = false, [FromQuery] string? keyword = null)
        {
            var q = _context.Banks.Where(b => !b.IsDeleted);
            if (activeOnly) q = q.Where(b => b.IsActive);
            if (!string.IsNullOrWhiteSpace(keyword))
            {
                var k = keyword.Trim();
                q = q.Where(b => b.Name.Contains(k) || b.ShortName.Contains(k) || b.Bin.Contains(k));
            }

            var list = await q
                .OrderBy(b => b.SortOrder).ThenBy(b => b.ShortName)
                .Select(b => new BankDto
                {
                    Id = b.Id,
                    Bin = b.Bin,
                    ShortName = b.ShortName,
                    Name = b.Name,
                    IsActive = b.IsActive,
                    SortOrder = b.SortOrder
                }).ToListAsync();

            return Ok(list);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var b = await _context.Banks.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
            if (b == null) return NotFound(new { message = "Không tìm thấy ngân hàng." });
            return Ok(new BankDto { Id = b.Id, Bin = b.Bin, ShortName = b.ShortName, Name = b.Name, IsActive = b.IsActive, SortOrder = b.SortOrder });
        }

        [HttpPost]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> Create(SaveBankDto dto)
        {
            var err = Validate(dto);
            if (err != null) return BadRequest(new { message = err });

            var bin = dto.Bin.Trim();
            var existing = await _context.Banks.FirstOrDefaultAsync(b => b.Bin == bin);
            if (existing != null && !existing.IsDeleted)
                return BadRequest(new { message = $"Mã BIN {bin} đã tồn tại." });

            // BIN từng bị xoá -> khôi phục thay vì tạo mới (tránh đụng unique index)
            var bank = existing ?? new Bank { Bin = bin, CreatedAt = _clock.UtcNow };
            bank.ShortName = dto.ShortName.Trim();
            bank.Name = dto.Name.Trim();
            bank.IsActive = dto.IsActive;
            bank.SortOrder = dto.SortOrder;
            bank.IsDeleted = false;
            bank.UpdatedAt = _clock.UtcNow;
            if (existing == null) await _context.Banks.AddAsync(bank);

            await _context.SaveChangesAsync();
            return Ok(new { message = "Đã thêm ngân hàng.", id = bank.Id });
        }

        [HttpPut("{id}")]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> Update(int id, SaveBankDto dto)
        {
            var bank = await _context.Banks.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
            if (bank == null) return NotFound(new { message = "Không tìm thấy ngân hàng." });

            var err = Validate(dto);
            if (err != null) return BadRequest(new { message = err });

            var bin = dto.Bin.Trim();
            if (await _context.Banks.AnyAsync(b => b.Bin == bin && b.Id != id && !b.IsDeleted))
                return BadRequest(new { message = $"Mã BIN {bin} đã dùng cho ngân hàng khác." });

            bank.Bin = bin;
            bank.ShortName = dto.ShortName.Trim();
            bank.Name = dto.Name.Trim();
            bank.IsActive = dto.IsActive;
            bank.SortOrder = dto.SortOrder;
            bank.UpdatedAt = _clock.UtcNow;

            await _context.SaveChangesAsync();
            return Ok(new { message = "Đã cập nhật ngân hàng." });
        }

        [HttpPut("{id}/toggle-status")]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> Toggle(int id)
        {
            var bank = await _context.Banks.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
            if (bank == null) return NotFound(new { message = "Không tìm thấy ngân hàng." });
            bank.IsActive = !bank.IsActive;
            bank.UpdatedAt = _clock.UtcNow;
            await _context.SaveChangesAsync();
            return Ok(new { message = "Đã cập nhật trạng thái.", isActive = bank.IsActive });
        }

        [HttpDelete("{id}")]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> Delete(int id)
        {
            var bank = await _context.Banks.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
            if (bank == null) return NotFound(new { message = "Không tìm thấy ngân hàng." });

            var used = await _context.BranchPaymentConfigs.AnyAsync(c => c.BankBin == bank.Bin);
            if (used)
                return BadRequest(new { message = "Ngân hàng này đang được một chi nhánh sử dụng. Hãy tắt (ẩn) thay vì xoá." });

            _context.Banks.Remove(bank);
            await _context.SaveChangesAsync();
            return Ok(new { message = "Đã xoá ngân hàng khỏi danh mục." });
        }

        private static string? Validate(SaveBankDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Bin) || !Regex.IsMatch(dto.Bin.Trim(), @"^\d{6}$"))
                return "Mã BIN phải gồm đúng 6 chữ số.";
            if (string.IsNullOrWhiteSpace(dto.ShortName))
                return "Vui lòng nhập tên viết tắt.";
            if (string.IsNullOrWhiteSpace(dto.Name))
                return "Vui lòng nhập tên ngân hàng.";
            return null;
        }
    }
}
