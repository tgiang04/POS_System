using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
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
    public class OrdersController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IInventoryService _inventory;
        private readonly IDateTimeHelper _clock;

        public OrdersController(ApplicationDbContext context, IInventoryService inventory, IDateTimeHelper clock)
        {
            _context = context;
            _inventory = inventory;
            _clock = clock;
        }

        // =========================================================
        // TẠO HÓA ĐƠN (POS)
        // =========================================================
        [HttpPost]
        public async Task<IActionResult> CreateOrder(CreateOrderDto dto)
        {
            if (dto.Details == null || !dto.Details.Any())
                return BadRequest(new { message = "Hóa đơn phải có ít nhất 1 món ăn." });
            if (dto.Details.Any(d => d.Quantity <= 0))
                return BadRequest(new { message = "Số lượng mỗi món phải lớn hơn 0." });

            var shift = await _context.Shifts.FirstOrDefaultAsync(s => s.Id == dto.ShiftId);
            if (shift == null) return NotFound(new { message = "Không tìm thấy ca làm việc." });
            if (shift.Status != "OPEN") return BadRequest(new { message = "Ca làm việc đã đóng, không thể tạo hóa đơn." });
            if (shift.BranchId != dto.BranchId)
                return BadRequest(new { message = "Chi nhánh của hóa đơn không khớp với ca làm việc." });

            if (!await _context.Employees.AnyAsync(e => e.Id == dto.EmployeeId))
                return BadRequest(new { message = "Nhân viên không hợp lệ." });
            if (dto.TableId.HasValue && !await _context.StoreTables.AnyAsync(t => t.Id == dto.TableId.Value))
                return BadRequest(new { message = "Bàn không hợp lệ." });

            var productIds = dto.Details.Select(d => d.ProductId).Distinct().ToList();
            var products = await _context.Products
                .Where(p => productIds.Contains(p.Id))
                .ToDictionaryAsync(p => p.Id);

            var missing = productIds.Where(id => !products.ContainsKey(id)).ToList();
            if (missing.Any()) return BadRequest(new { message = "Có món không tồn tại trong hệ thống." });
            var inactive = products.Values.Where(p => p.Status != "ACTIVE").Select(p => p.Name).ToList();
            if (inactive.Any())
                return BadRequest(new { message = $"Món đang ngừng bán: {string.Join(", ", inactive)}." });

            // Giá hiệu lực từ lịch thực đơn (giống ProductsController.GetMenu)
            var nowUtc = _clock.UtcNow;
            var scheduleDiscounts = await _context.MenuScheduleDetails
                .Where(d => productIds.Contains(d.ProductId))
                .Join(_context.MenuSchedules.Where(s =>
                        s.Status == "ACTIVE" && s.BranchId == dto.BranchId &&
                        s.FromDate <= nowUtc && s.ToDate >= nowUtc),
                    d => d.MenuScheduleId, s => s.Id, (d, s) => d)
                .ToListAsync();

            var order = new Order
            {
                Id = Guid.NewGuid(),
                OrderCode = "ORD-" + _clock.LocalNow.ToString("yyMMddHHmmssff"),
                ShiftId = dto.ShiftId,
                EmployeeId = dto.EmployeeId,
                BranchId = dto.BranchId,
                TableId = dto.TableId,
                OrderSourceId = dto.OrderSourceId,
                PaymentMethodId = dto.PaymentMethodId,
                CustomerCount = dto.CustomerCount <= 0 ? 1 : dto.CustomerCount,
                CheckInTime = nowUtc,
                PaymentReference = string.IsNullOrWhiteSpace(dto.PaymentReference) ? null : dto.PaymentReference.Trim(),
                Status = OrderStatuses.Completed
            };

            var (lines, totals) = BuildOrderLines(
                order.Id, dto.Details, products, scheduleDiscounts, dto.BillDiscountPercent);

            foreach (var line in lines) order.OrderDetails.Add(line);

            decimal promoDiscount = 0;
            if (!string.IsNullOrWhiteSpace(dto.PromoCode))
            {
                var promo = await _context.Promotions.FirstOrDefaultAsync(p => p.Code == dto.PromoCode);
                var eval = PromotionCalculator.Evaluate(promo, totals.SubTotal, dto.BranchId, nowUtc);
                if (!eval.IsValid) return BadRequest(new { message = eval.Error });
                promoDiscount = eval.DiscountAmount;
            }

            order.SubTotal = totals.SubTotal;
            order.BillDiscountPercent = totals.BillDiscountPercent;
            order.DiscountAmount = totals.ItemDiscount + totals.BillDiscount + promoDiscount;
            order.NetTotal = Math.Max(0, order.SubTotal - order.DiscountAmount);

            // Cache trên ca (không còn là nguồn sự thật — báo cáo tính lại từ Orders)
            shift.NetRevenue += order.NetTotal;
            shift.TotalOrders += 1;

            // Trừ kho nguyên liệu theo định lượng (enlist, chưa Save)
            var saleLines = dto.Details.Select(d => new SaleLine(d.ProductId, d.Quantity));
            var invResult = await _inventory.DeductForSaleAsync(dto.BranchId, saleLines, order.OrderCode);

            await _context.Orders.AddAsync(order);
            await _context.SaveChangesAsync(); // MỘT lần duy nhất — Order + OrderDetails + Shift + Inventory cùng 1 transaction

            return Ok(new
            {
                message = "Tạo hóa đơn thành công.",
                orderId = order.Id,
                orderCode = order.OrderCode,
                netTotal = order.NetTotal,
                inventoryWarnings = invResult.Warnings
            });
        }

        // =========================================================
        // DANH SÁCH ĐƠN (trang quản trị)
        // =========================================================
        [HttpGet]
        public async Task<IActionResult> GetOrders(
            [FromQuery] Guid? branchId,
            [FromQuery] Guid? shiftId,
            [FromQuery] DateTime? from,
            [FromQuery] DateTime? to,
            [FromQuery] string? status,
            [FromQuery] string? keyword)
        {
            var query = _context.Orders
                .Include(o => o.OrderDetails)
                .AsQueryable();

            if (branchId.HasValue) query = query.Where(o => o.BranchId == branchId.Value);
            if (shiftId.HasValue) query = query.Where(o => o.ShiftId == shiftId.Value);
            if (from.HasValue) query = query.Where(o => o.CheckInTime >= _clock.StartOfLocalDayUtc(from.Value));
            if (to.HasValue) query = query.Where(o => o.CheckInTime <= _clock.EndOfLocalDayUtc(to.Value));
            if (!string.IsNullOrWhiteSpace(status)) query = query.Where(o => o.Status == status);
            if (!string.IsNullOrWhiteSpace(keyword)) query = query.Where(o => o.OrderCode.Contains(keyword));

            var orders = await query.OrderByDescending(o => o.CheckInTime).ToListAsync();

            var employees = await _context.Employees.ToDictionaryAsync(e => e.Id, e => e.Name);
            var tables = await _context.StoreTables.ToDictionaryAsync(t => t.Id, t => t.Name);
            var sources = await _context.OrderSources.ToDictionaryAsync(s => s.Id, s => s.Name);
            var methods = await _context.PaymentMethods.ToDictionaryAsync(m => m.Id, m => m.Name);

            var list = orders.Select(o => new OrderListDto
            {
                Id = o.Id,
                OrderCode = o.OrderCode,
                BranchId = o.BranchId,
                ShiftId = o.ShiftId,
                EmployeeName = employees.GetValueOrDefault(o.EmployeeId, string.Empty),
                TableName = o.TableId.HasValue ? tables.GetValueOrDefault(o.TableId.Value, string.Empty) : string.Empty,
                OrderSourceName = o.OrderSourceId.HasValue ? sources.GetValueOrDefault(o.OrderSourceId.Value, string.Empty) : string.Empty,
                PaymentMethodName = o.PaymentMethodId.HasValue ? methods.GetValueOrDefault(o.PaymentMethodId.Value, string.Empty) : string.Empty,
                CustomerCount = o.CustomerCount,
                SubTotal = o.SubTotal,
                DiscountAmount = o.DiscountAmount,
                NetTotal = o.NetTotal,
                CheckInTime = o.CheckInTime,
                Status = o.Status,
                ItemCount = o.OrderDetails.Sum(d => d.Quantity)
            }).ToList();

            return Ok(list);
        }

        // =========================================================
        // CHI TIẾT 1 ĐƠN
        // =========================================================
        [HttpGet("{id}")]
        public async Task<IActionResult> GetOrder(Guid id)
        {
            var order = await _context.Orders
                .Include(o => o.OrderDetails)
                .FirstOrDefaultAsync(o => o.Id == id);
            if (order == null) return NotFound(new { message = "Không tìm thấy hóa đơn." });

            var employeeName = await _context.Employees.Where(e => e.Id == order.EmployeeId).Select(e => e.Name).FirstOrDefaultAsync() ?? string.Empty;
            var tableName = order.TableId.HasValue
                ? await _context.StoreTables.Where(t => t.Id == order.TableId.Value).Select(t => t.Name).FirstOrDefaultAsync() ?? string.Empty
                : string.Empty;
            var sourceName = order.OrderSourceId.HasValue
                ? await _context.OrderSources.Where(s => s.Id == order.OrderSourceId.Value).Select(s => s.Name).FirstOrDefaultAsync() ?? string.Empty
                : string.Empty;
            var method = order.PaymentMethodId.HasValue
                ? await _context.PaymentMethods.Where(m => m.Id == order.PaymentMethodId.Value).Select(m => new { m.Name, m.Code }).FirstOrDefaultAsync()
                : null;
            var methodName = method?.Name ?? string.Empty;
            var methodCode = method?.Code ?? string.Empty;

            var detailProductIds = order.OrderDetails.Select(d => d.ProductId).ToList();
            var units = await _context.Units.ToDictionaryAsync(u => u.Id, u => u.Name);
            var productInfo = await _context.Products
                .Where(p => detailProductIds.Contains(p.Id))
                .ToDictionaryAsync(p => p.Id, p => new { p.Name, p.UnitId });

            var dto = new OrderDto
            {
                Id = order.Id,
                OrderCode = order.OrderCode,
                BranchId = order.BranchId,
                ShiftId = order.ShiftId,
                EmployeeId = order.EmployeeId,
                EmployeeName = employeeName,
                TableId = order.TableId,
                TableName = tableName,
                OrderSourceId = order.OrderSourceId,
                OrderSourceName = sourceName,
                PaymentMethodId = order.PaymentMethodId,
                PaymentMethodName = methodName,
                PaymentMethodCode = methodCode,
                CustomerCount = order.CustomerCount,
                SubTotal = order.SubTotal,
                BillDiscountPercent = order.BillDiscountPercent,
                DiscountAmount = order.DiscountAmount,
                NetTotal = order.NetTotal,
                CheckInTime = order.CheckInTime,
                CheckOutTime = order.CheckOutTime,
                Status = order.Status,
                PaymentReference = order.PaymentReference,
                OrderDetails = order.OrderDetails.Select(d =>
                {
                    productInfo.TryGetValue(d.ProductId, out var pi);
                    var gross = d.UnitPrice * d.Quantity;
                    return new OrderDetailDto
                    {
                        ProductId = d.ProductId,
                        ProductName = pi?.Name ?? string.Empty,
                        UnitName = pi != null ? units.GetValueOrDefault(pi.UnitId, string.Empty) : string.Empty,
                        Quantity = d.Quantity,
                        UnitPrice = d.UnitPrice,
                        DiscountPercent = d.DiscountPercent,
                        GrossAmount = gross,
                        LineDiscount = gross - d.SubTotal,
                        SubTotal = d.SubTotal,
                        Note = d.Note
                    };
                }).ToList()
            };

            // Tách các loại giảm giá để hiển thị trên hoá đơn
            dto.ItemDiscountAmount = dto.OrderDetails.Sum(d => d.LineDiscount);
            var afterItem = dto.SubTotal - dto.ItemDiscountAmount;
            dto.BillDiscountAmount = Math.Round(afterItem * dto.BillDiscountPercent / 100m, 0, MidpointRounding.AwayFromZero);
            dto.PromoDiscountAmount = Math.Max(0, dto.DiscountAmount - dto.ItemDiscountAmount - dto.BillDiscountAmount);

            return Ok(dto);
        }

        // =========================================================
        // HỦY ĐƠN — hoàn doanh thu ca + hoàn kho. Cho phép mọi nhân viên (thu ngân + quản lý).
        // =========================================================
        [HttpPost("{id}/cancel")]
        public async Task<IActionResult> CancelOrder(Guid id, [FromBody] CancelOrderDto? body)
        {
            var order = await _context.Orders.FirstOrDefaultAsync(o => o.Id == id);
            if (order == null) return NotFound(new { message = "Không tìm thấy hóa đơn." });
            if (order.Status == OrderStatuses.Cancelled)
                return BadRequest(new { message = "Hóa đơn đã được hủy trước đó." });

            order.Status = OrderStatuses.Cancelled;
            order.CheckOutTime = _clock.UtcNow;

            var shift = await _context.Shifts.FirstOrDefaultAsync(s => s.Id == order.ShiftId);
            if (shift != null)
            {
                shift.NetRevenue -= order.NetTotal;
                shift.TotalOrders = Math.Max(0, shift.TotalOrders - 1);
            }

            await _inventory.RevertForSaleAsync(order.BranchId, order.OrderCode);

            await _context.SaveChangesAsync();
            return Ok(new { message = "Đã hủy hóa đơn và hoàn kho.", note = body?.Reason });
        }

        // =========================================================
        // SỬA ĐƠN — đổi món / bàn / nguồn / PTTT / số khách. Cho phép mọi nhân viên.
        // Server chốt lại giá, trừ/hoàn kho phần chênh lệch, chỉnh doanh thu ca.
        // =========================================================
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateOrder(Guid id, UpdateOrderDto dto)
        {
            if (dto.Details == null || !dto.Details.Any())
                return BadRequest(new { message = "Hóa đơn phải có ít nhất 1 món ăn." });
            if (dto.Details.Any(d => d.Quantity <= 0))
                return BadRequest(new { message = "Số lượng mỗi món phải lớn hơn 0." });

            var order = await _context.Orders.FirstOrDefaultAsync(o => o.Id == id);
            if (order == null) return NotFound(new { message = "Không tìm thấy hóa đơn." });
            if (order.Status == OrderStatuses.Cancelled)
                return BadRequest(new { message = "Hóa đơn đã hủy, không thể sửa. Hãy tạo hóa đơn mới." });

            if (dto.TableId.HasValue && !await _context.StoreTables.AnyAsync(t => t.Id == dto.TableId.Value))
                return BadRequest(new { message = "Bàn không hợp lệ." });
            if (dto.OrderSourceId.HasValue && !await _context.OrderSources.AnyAsync(s => s.Id == dto.OrderSourceId.Value))
                return BadRequest(new { message = "Nguồn đơn không hợp lệ." });
            if (dto.PaymentMethodId.HasValue && !await _context.PaymentMethods.AnyAsync(m => m.Id == dto.PaymentMethodId.Value))
                return BadRequest(new { message = "Phương thức thanh toán không hợp lệ." });

            var productIds = dto.Details.Select(d => d.ProductId).Distinct().ToList();
            var products = await _context.Products
                .Where(p => productIds.Contains(p.Id))
                .ToDictionaryAsync(p => p.Id);
            if (productIds.Any(pid => !products.ContainsKey(pid)))
                return BadRequest(new { message = "Có món không tồn tại trong hệ thống." });
            var inactive = products.Values.Where(p => p.Status != "ACTIVE").Select(p => p.Name).ToList();
            if (inactive.Any())
                return BadRequest(new { message = $"Món đang ngừng bán: {string.Join(", ", inactive)}." });

            var nowUtc = _clock.UtcNow;
            var scheduleDiscounts = await _context.MenuScheduleDetails
                .Where(d => productIds.Contains(d.ProductId))
                .Join(_context.MenuSchedules.Where(s =>
                        s.Status == "ACTIVE" && s.BranchId == order.BranchId &&
                        s.FromDate <= nowUtc && s.ToDate >= nowUtc),
                    d => d.MenuScheduleId, s => s.Id, (d, s) => d)
                .ToListAsync();

            var oldNetTotal = order.NetTotal;

            // Xóa dòng cũ, dựng lại toàn bộ theo món mới. KHÔNG động vào navigation của order
            // để tránh EF nhầm giữa xóa/sửa (DbUpdateConcurrencyException).
            var oldDetails = await _context.OrderDetails.Where(d => d.OrderId == order.Id).ToListAsync();
            _context.OrderDetails.RemoveRange(oldDetails);

            var (newDetails, totals) = BuildOrderLines(
                order.Id, dto.Details, products, scheduleDiscounts, dto.BillDiscountPercent);
            await _context.OrderDetails.AddRangeAsync(newDetails);

            decimal promoDiscount = 0;
            if (!string.IsNullOrWhiteSpace(dto.PromoCode))
            {
                var promo = await _context.Promotions.FirstOrDefaultAsync(p => p.Code == dto.PromoCode);
                var eval = PromotionCalculator.Evaluate(promo, totals.SubTotal, order.BranchId, nowUtc);
                if (!eval.IsValid) return BadRequest(new { message = eval.Error });
                promoDiscount = eval.DiscountAmount;
            }

            order.SubTotal = totals.SubTotal;
            order.BillDiscountPercent = totals.BillDiscountPercent;
            order.DiscountAmount = totals.ItemDiscount + totals.BillDiscount + promoDiscount;
            order.NetTotal = Math.Max(0, order.SubTotal - order.DiscountAmount);
            order.TableId = dto.TableId;
            order.OrderSourceId = dto.OrderSourceId;
            order.PaymentMethodId = dto.PaymentMethodId;
            order.CustomerCount = dto.CustomerCount <= 0 ? 1 : dto.CustomerCount;
            order.CheckOutTime = nowUtc; // đánh dấu lần chỉnh sửa gần nhất

            // Cache doanh thu ca (báo cáo/chốt ca vẫn tính lại từ Orders)
            var shift = await _context.Shifts.FirstOrDefaultAsync(s => s.Id == order.ShiftId);
            if (shift != null)
                shift.NetRevenue += order.NetTotal - oldNetTotal;

            // Kho: hoàn phần đang trừ rồi trừ lại theo món mới (enlist, lưu chung 1 transaction)
            await _inventory.RevertForSaleAsync(order.BranchId, order.OrderCode);
            var saleLines = dto.Details.Select(d => new SaleLine(d.ProductId, d.Quantity));
            var invResult = await _inventory.DeductForSaleAsync(order.BranchId, saleLines, order.OrderCode);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Đã cập nhật hóa đơn.",
                orderId = order.Id,
                netTotal = order.NetTotal,
                inventoryWarnings = invResult.Warnings
            });
        }

        // =========================================================
        // XÓA ĐƠN — xóa hẳn đơn tạo nhầm khỏi hệ thống. Cho phép mọi nhân viên.
        // Hoàn kho + trừ doanh thu ca (nếu đơn chưa bị hủy trước đó).
        // Với hóa đơn hợp lệ của khách nên dùng "Hủy" để giữ lịch sử.
        // =========================================================
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteOrder(Guid id)
        {
            var order = await _context.Orders
                .Include(o => o.OrderDetails)
                .FirstOrDefaultAsync(o => o.Id == id);
            if (order == null) return NotFound(new { message = "Không tìm thấy hóa đơn." });

            if (order.Status != OrderStatuses.Cancelled)
            {
                var shift = await _context.Shifts.FirstOrDefaultAsync(s => s.Id == order.ShiftId);
                if (shift != null)
                {
                    shift.NetRevenue -= order.NetTotal;
                    shift.TotalOrders = Math.Max(0, shift.TotalOrders - 1);
                }
                await _inventory.RevertForSaleAsync(order.BranchId, order.OrderCode);
            }

            _context.OrderDetails.RemoveRange(order.OrderDetails);
            _context.Orders.Remove(order);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Đã xóa hóa đơn khỏi hệ thống." });
        }

        // =========================================================
        // Dựng dòng món + tính giảm giá (dùng chung cho Tạo & Sửa đơn).
        // Thứ tự: giá gốc từ Product - giảm giá lịch thực đơn = UnitPrice;
        //         trừ % giảm giá từng dòng -> ra SubTotal dòng;
        //         trừ % giảm giá tổng hoá đơn trên phần còn lại.
        // Mã khuyến mãi được tính riêng ở caller.
        // =========================================================
        private static (List<OrderDetail> lines, OrderLineTotals totals) BuildOrderLines(
            Guid orderId,
            List<CreateOrderDetailDto> items,
            Dictionary<Guid, Product> products,
            List<MenuScheduleDetail> scheduleDiscounts,
            decimal billDiscountPercent)
        {
            var lines = new List<OrderDetail>();
            decimal grossTotal = 0, itemDiscountTotal = 0;

            foreach (var itemDto in items)
            {
                var product = products[itemDto.ProductId];
                var schedDiscount = scheduleDiscounts.Where(d => d.ProductId == product.Id)
                    .Select(d => d.DiscountAmount > 0 ? d.DiscountAmount : product.Price * d.DiscountPercentage / 100m)
                    .DefaultIfEmpty(0).Max();
                var unitPrice = Math.Max(0, product.Price - schedDiscount);
                var gross = unitPrice * itemDto.Quantity;

                var pct = Math.Clamp(itemDto.DiscountPercent, 0m, 100m);
                var lineDiscount = Math.Round(gross * pct / 100m, 0, MidpointRounding.AwayFromZero);

                lines.Add(new OrderDetail
                {
                    Id = Guid.NewGuid(),
                    OrderId = orderId,
                    ProductId = product.Id,
                    Quantity = itemDto.Quantity,
                    UnitPrice = unitPrice,
                    DiscountPercent = pct,
                    SubTotal = gross - lineDiscount,
                    Note = itemDto.Note
                });
                grossTotal += gross;
                itemDiscountTotal += lineDiscount;
            }

            var billPct = Math.Clamp(billDiscountPercent, 0m, 100m);
            var afterItem = grossTotal - itemDiscountTotal;
            var billDiscount = Math.Round(afterItem * billPct / 100m, 0, MidpointRounding.AwayFromZero);

            return (lines, new OrderLineTotals(grossTotal, itemDiscountTotal, billPct, billDiscount));
        }
    }

    public class CancelOrderDto
    {
        public string? Reason { get; set; }
    }

    public sealed record OrderLineTotals(decimal SubTotal, decimal ItemDiscount, decimal BillDiscountPercent, decimal BillDiscount);
}
