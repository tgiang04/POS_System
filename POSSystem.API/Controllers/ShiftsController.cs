using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using POSSystem.Application.Common;
using POSSystem.Application.DTOs;
using POSSystem.Application.Interfaces;
using POSSystem.Domain.Constants;
using POSSystem.Domain.Entities;
using POSSystem.Infrastructure.Persistence;

namespace POSSystem.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class ShiftsController : ControllerBase
    {
        private readonly IGenericRepository<Shift> _shiftRepository;
        private readonly ApplicationDbContext _context;
        private readonly IDateTimeHelper _clock;
        private readonly IMapper _mapper;

        public ShiftsController(
            IGenericRepository<Shift> shiftRepository,
            ApplicationDbContext context,
            IDateTimeHelper clock,
            IMapper mapper)
        {
            _shiftRepository = shiftRepository;
            _context = context;
            _clock = clock;
            _mapper = mapper;
        }

        // 1. MỞ CA
        [HttpPost("open")]
        public async Task<IActionResult> OpenShift(OpenShiftDto dto)
        {
            var existingShifts = await _shiftRepository.FindAsync(s =>
                s.EmployeeId == dto.EmployeeId && s.Status == "OPEN");
            if (existingShifts.Any())
                return BadRequest(new { message = "Nhân viên đang có ca chưa đóng. Vui lòng chốt ca cũ trước." });

            var shift = _mapper.Map<Shift>(dto);
            shift.Id = Guid.NewGuid();
            shift.ShiftCode = "SHIFT-" + _clock.LocalNow.ToString("yyyyMMddHHmmss");
            shift.OpenTime = _clock.UtcNow;
            shift.Status = "OPEN";
            shift.NetRevenue = 0;
            shift.TotalOrders = 0;

            await _shiftRepository.AddAsync(shift);
            await _shiftRepository.SaveChangesAsync();

            return Ok(new { message = "Mở ca thành công.", shiftId = shift.Id, shiftCode = shift.ShiftCode });
        }

        // 2. CHỐT CA
        [HttpPost("{id}/close")]
        public async Task<IActionResult> CloseShift(Guid id, CloseShiftDto dto)
        {
            var shift = await _shiftRepository.GetByIdAsync(id);
            if (shift == null) return NotFound(new { message = "Không tìm thấy ca làm việc." });
            if (shift.Status == "CLOSED") return BadRequest(new { message = "Ca làm việc này đã được chốt." });

            var (netRevenue, totalOrders) = await ComputeShiftTotals(id);

            shift.CloseTime = _clock.UtcNow;
            shift.Status = "CLOSED";
            shift.EndingBalance = dto.ActualEndingBalance;
            shift.NetRevenue = netRevenue;   // chốt lại theo dữ liệu đơn hàng thực tế
            shift.TotalOrders = totalOrders;

            _shiftRepository.Update(shift);
            await _shiftRepository.SaveChangesAsync();

            var expectedCash = shift.StartingBalance + netRevenue;
            return Ok(new
            {
                message = "Chốt ca thành công.",
                netRevenue,
                totalOrders,
                expectedCash,
                difference = dto.ActualEndingBalance - expectedCash
            });
        }

        // 3. DANH SÁCH CA — số liệu tính lại từ bảng Orders
        [HttpGet]
        public async Task<IActionResult> GetShifts([FromQuery] Guid? branchId, [FromQuery] Guid? employeeId)
        {
            var shifts = (await _shiftRepository.GetAllAsync()).AsEnumerable();
            if (branchId.HasValue) shifts = shifts.Where(s => s.BranchId == branchId.Value);
            if (employeeId.HasValue) shifts = shifts.Where(s => s.EmployeeId == employeeId.Value);

            var shiftList = shifts.OrderByDescending(s => s.OpenTime).ToList();
            var shiftIds = shiftList.Select(s => s.Id).ToList();

            var totals = await _context.Orders
                .Where(o => shiftIds.Contains(o.ShiftId) && o.Status == OrderStatuses.Completed)
                .GroupBy(o => o.ShiftId)
                .Select(g => new { ShiftId = g.Key, Net = g.Sum(o => o.NetTotal), Count = g.Count() })
                .ToDictionaryAsync(x => x.ShiftId);

            var dtos = shiftList.Select(s =>
            {
                var dto = _mapper.Map<ShiftDto>(s);
                if (totals.TryGetValue(s.Id, out var t))
                {
                    dto.NetRevenue = t.Net;
                    dto.TotalOrders = t.Count;
                }
                else
                {
                    dto.NetRevenue = 0;
                    dto.TotalOrders = 0;
                }
                return dto;
            }).ToList();

            return Ok(dtos);
        }

        // 4. CHI TIẾT 1 CA
        [HttpGet("{id}")]
        public async Task<IActionResult> GetShift(Guid id)
        {
            var shift = await _shiftRepository.GetByIdAsync(id);
            if (shift == null) return NotFound(new { message = "Không tìm thấy ca làm việc." });

            var (netRevenue, totalOrders) = await ComputeShiftTotals(id);
            var dto = _mapper.Map<ShiftDto>(shift);
            dto.NetRevenue = netRevenue;
            dto.TotalOrders = totalOrders;

            return Ok(new
            {
                shift = dto,
                expectedCash = shift.StartingBalance + netRevenue
            });
        }

        private async Task<(decimal netRevenue, int totalOrders)> ComputeShiftTotals(Guid shiftId)
        {
            var data = await _context.Orders
                .Where(o => o.ShiftId == shiftId && o.Status == OrderStatuses.Completed)
                .GroupBy(o => 1)
                .Select(g => new { Net = g.Sum(o => o.NetTotal), Count = g.Count() })
                .FirstOrDefaultAsync();
            return (data?.Net ?? 0, data?.Count ?? 0);
        }
    }
}
