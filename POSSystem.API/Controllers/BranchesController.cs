using System;
using System.Linq;
using System.Threading.Tasks;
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
    public class BranchesController : ControllerBase
    {
        private readonly IGenericRepository<Branch> _branchRepository;
        private readonly ApplicationDbContext _context;

        // Trạng thái chi nhánh hợp lệ
        private static readonly string[] ValidStatuses = { "OPEN", "CLOSED", "MAINTENANCE" };

        public BranchesController(IGenericRepository<Branch> branchRepository, ApplicationDbContext context)
        {
            _branchRepository = branchRepository;
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var branches = (await _branchRepository.GetAllAsync())
                .Where(b => !b.IsDeleted)
                .OrderBy(b => b.Name);

            return Ok(branches.Select(ToDto).ToList());
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var branch = await _branchRepository.GetByIdAsync(id);
            if (branch == null || branch.IsDeleted) return NotFound(new { message = "Không tìm thấy chi nhánh này." });
            return Ok(ToDto(branch));
        }

        [Authorize(Policy = "AdminArea")]
        [HttpPost]
        public async Task<IActionResult> Create(CreateBranchDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name))
                return BadRequest(new { message = "Tên chi nhánh không được để trống." });

            var dup = await _branchRepository.FindAsync(b => b.Code == dto.Code && !b.IsDeleted);
            if (!string.IsNullOrWhiteSpace(dto.Code) && dup.Any())
                return BadRequest(new { message = "Mã chi nhánh đã tồn tại." });

            var branch = new Branch
            {
                Id = Guid.NewGuid(),
                Code = dto.Code,
                Name = dto.Name,
                Address = dto.Address,
                Phone = dto.Phone,
                Email = dto.Email,
                Status = "OPEN"
            };

            await _branchRepository.AddAsync(branch);
            await _branchRepository.SaveChangesAsync();
            return Ok(new { message = "Tạo chi nhánh thành công.", id = branch.Id });
        }

        [Authorize(Policy = "AdminArea")]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(Guid id, UpdateBranchDto dto)
        {
            var branch = await _branchRepository.GetByIdAsync(id);
            if (branch == null || branch.IsDeleted) return NotFound(new { message = "Không tìm thấy chi nhánh." });

            if (!string.IsNullOrWhiteSpace(dto.Status) && !ValidStatuses.Contains(dto.Status.ToUpper()))
                return BadRequest(new { message = $"Trạng thái chỉ nhận: {string.Join(", ", ValidStatuses)}." });

            branch.Name = dto.Name;
            branch.Address = dto.Address;
            branch.Phone = dto.Phone;
            branch.Email = dto.Email;
            if (!string.IsNullOrWhiteSpace(dto.Status))
                branch.Status = dto.Status.ToUpper();

            _branchRepository.Update(branch);
            await _branchRepository.SaveChangesAsync();
            return Ok(new { message = "Cập nhật thành công." });
        }

        // XÓA MỀM + chặn khi còn nhân viên đang hoạt động
        [Authorize(Policy = "AdminArea")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(Guid id)
        {
            var branch = await _branchRepository.GetByIdAsync(id);
            if (branch == null || branch.IsDeleted) return NotFound(new { message = "Không tìm thấy chi nhánh." });

            var hasActiveEmployees = await _context.Employees
                .AnyAsync(e => e.BranchId == id && e.Status == "ACTIVE");
            if (hasActiveEmployees)
                return BadRequest(new { message = "Chi nhánh còn nhân viên đang hoạt động, không thể xóa." });

            branch.IsDeleted = true;
            branch.Status = "CLOSED";
            _branchRepository.Update(branch);
            await _branchRepository.SaveChangesAsync();
            return Ok(new { message = "Đã đóng chi nhánh." });
        }

        private static BranchDto ToDto(Branch b) => new()
        {
            Id = b.Id,
            Code = b.Code,
            Name = b.Name,
            Address = b.Address,
            Phone = b.Phone,
            Email = b.Email,
            Status = b.Status
        };
    }
}
