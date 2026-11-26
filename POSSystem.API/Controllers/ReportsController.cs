using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using POSSystem.Application.Common;
using POSSystem.Application.DTOs;
using POSSystem.Domain.Constants;
using POSSystem.Infrastructure.Persistence;

namespace POSSystem.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Policy = "AdminArea")]
    public class ReportsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IDateTimeHelper _clock;

        public ReportsController(ApplicationDbContext context, IDateTimeHelper clock)
        {
            _context = context;
            _clock = clock;
        }

        // 0. TỔNG QUAN — nguồn số liệu chung cho quản trị & POS (cùng công thức)
        [HttpGet("summary")]
        public async Task<IActionResult> GetSummary(
            [FromQuery] DateTime startDate,
            [FromQuery] DateTime endDate,
            [FromQuery] Guid? branchId)
        {
            var (fromUtc, toUtc) = LocalRangeToUtc(startDate, endDate);
            var query = CompletedOrders(fromUtc, toUtc, branchId);

            var agg = await query
                .GroupBy(o => 1)
                .Select(g => new
                {
                    TotalRevenue = g.Sum(o => o.NetTotal),
                    TotalDiscount = g.Sum(o => o.DiscountAmount),
                    TotalOrders = g.Count(),
                    TotalCustomers = g.Sum(o => o.CustomerCount)
                })
                .FirstOrDefaultAsync();

            var totalRevenue = agg?.TotalRevenue ?? 0;
            var totalOrders = agg?.TotalOrders ?? 0;

            return Ok(new
            {
                totalRevenue,
                totalDiscount = agg?.TotalDiscount ?? 0,
                totalOrders,
                totalCustomers = agg?.TotalCustomers ?? 0,
                averageOrderValue = totalOrders > 0 ? Math.Round(totalRevenue / totalOrders, 2) : 0
            });
        }

        // 1. DOANH THU THEO NGÀY (theo giờ địa phương)
        [HttpGet("revenue-by-day")]
        public async Task<IActionResult> GetRevenueByDay(
            [FromQuery] DateTime startDate,
            [FromQuery] DateTime endDate,
            [FromQuery] Guid? branchId)
        {
            var (fromUtc, toUtc) = LocalRangeToUtc(startDate, endDate);
            var raw = await CompletedOrders(fromUtc, toUtc, branchId)
                .Select(o => new { o.CheckInTime, o.NetTotal, o.CustomerCount })
                .ToListAsync();

            var report = raw
                .GroupBy(o => _clock.ToLocal(o.CheckInTime).Date)
                .OrderBy(g => g.Key)
                .Select(g => new RevenueByDayDto
                {
                    Date = g.Key.ToString("dd/MM/yyyy"),
                    TotalRevenue = g.Sum(o => o.NetTotal),
                    TotalOrders = g.Count(),
                    CustomerCount = g.Sum(o => o.CustomerCount)
                })
                .ToList();

            return Ok(report);
        }

        // 2. TOP 5 MÓN BÁN CHẠY
        [HttpGet("top-selling-products")]
        public async Task<IActionResult> GetTopSellingProducts(
            [FromQuery] DateTime startDate,
            [FromQuery] DateTime endDate,
            [FromQuery] Guid? branchId)
        {
            var (fromUtc, toUtc) = LocalRangeToUtc(startDate, endDate);

            var query = _context.OrderDetails
                .Include(od => od.Product)
                .Include(od => od.Order)
                .Where(od => od.Order.Status == OrderStatuses.Completed &&
                             od.Order.CheckInTime >= fromUtc && od.Order.CheckInTime <= toUtc);

            if (branchId.HasValue)
                query = query.Where(od => od.Order.BranchId == branchId.Value);

            var top = await query
                .GroupBy(od => new { od.ProductId, od.Product.Name })
                .Select(g => new TopSellingProductDto
                {
                    ProductId = g.Key.ProductId,
                    ProductName = g.Key.Name,
                    TotalQuantitySold = g.Sum(od => od.Quantity),
                    TotalRevenue = g.Sum(od => od.SubTotal)
                })
                .OrderByDescending(p => p.TotalQuantitySold)
                .Take(5)
                .ToListAsync();

            return Ok(top);
        }

        // 3. DOANH SỐ THEO MÓN / NHÓM MÓN / NGUỒN ĐƠN (cho báo cáo phân tích & tổng quan)
        [HttpGet("product-sales")]
        public async Task<IActionResult> GetProductSales(
            [FromQuery] DateTime startDate,
            [FromQuery] DateTime endDate,
            [FromQuery] Guid? branchId,
            [FromQuery] string groupBy = "product") // product | category | source | payment
        {
            var (fromUtc, toUtc) = LocalRangeToUtc(startDate, endDate);

            var lines = _context.OrderDetails
                .Include(od => od.Order)
                .Include(od => od.Product)
                .Where(od => od.Order.Status == OrderStatuses.Completed &&
                             od.Order.CheckInTime >= fromUtc && od.Order.CheckInTime <= toUtc);
            if (branchId.HasValue)
                lines = lines.Where(od => od.Order.BranchId == branchId.Value);

            var raw = await lines.Select(od => new
            {
                od.ProductId,
                ProductName = od.Product.Name,
                od.Product.CategoryId,
                od.Order.OrderSourceId,
                od.Order.PaymentMethodId,
                od.Quantity,
                od.SubTotal
            }).ToListAsync();

            if (groupBy == "category")
            {
                var cats = await _context.ProductCategories.ToDictionaryAsync(c => c.Id, c => c.Name);
                var g = raw.GroupBy(x => x.CategoryId).Select(x => new
                {
                    Id = x.Key,
                    Name = cats.GetValueOrDefault(x.Key, "(Không rõ)"),
                    Quantity = x.Sum(i => i.Quantity),
                    Revenue = x.Sum(i => i.SubTotal)
                }).OrderByDescending(x => x.Revenue);
                return Ok(g);
            }
            if (groupBy == "source")
            {
                var src = await _context.OrderSources.ToDictionaryAsync(s => s.Id, s => s.Name);
                var g = raw.GroupBy(x => x.OrderSourceId).Select(x => new
                {
                    Id = x.Key,
                    Name = x.Key.HasValue ? src.GetValueOrDefault(x.Key.Value, "(Không rõ)") : "Tại chỗ",
                    Quantity = x.Sum(i => i.Quantity),
                    Revenue = x.Sum(i => i.SubTotal)
                }).OrderByDescending(x => x.Revenue);
                return Ok(g);
            }
            if (groupBy == "payment")
            {
                var pm = await _context.PaymentMethods.ToDictionaryAsync(p => p.Id, p => p.Name);
                var g = raw.GroupBy(x => x.PaymentMethodId).Select(x => new
                {
                    Id = x.Key,
                    Name = x.Key.HasValue ? pm.GetValueOrDefault(x.Key.Value, "(Không rõ)") : "(Không rõ)",
                    Quantity = x.Sum(i => i.Quantity),
                    Revenue = x.Sum(i => i.SubTotal)
                }).OrderByDescending(x => x.Revenue);
                return Ok(g);
            }

            var byProduct = raw.GroupBy(x => new { x.ProductId, x.ProductName }).Select(x => new
            {
                Id = x.Key.ProductId,
                Name = x.Key.ProductName,
                Quantity = x.Sum(i => i.Quantity),
                Revenue = x.Sum(i => i.SubTotal)
            }).OrderByDescending(x => x.Revenue);
            return Ok(byProduct);
        }

        private IQueryable<Domain.Entities.Order> CompletedOrders(DateTime fromUtc, DateTime toUtc, Guid? branchId)
        {
            var query = _context.Orders.Where(o =>
                o.Status == OrderStatuses.Completed &&
                o.CheckInTime >= fromUtc && o.CheckInTime <= toUtc);
            if (branchId.HasValue)
                query = query.Where(o => o.BranchId == branchId.Value);
            return query;
        }

        private (DateTime fromUtc, DateTime toUtc) LocalRangeToUtc(DateTime startDate, DateTime endDate)
            => (_clock.StartOfLocalDayUtc(startDate), _clock.EndOfLocalDayUtc(endDate));
    }
}
