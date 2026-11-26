using System;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using POSSystem.Application.Common;
using POSSystem.Application.DTOs;
using POSSystem.Application.Interfaces;
using POSSystem.Domain.Entities;
using POSSystem.Infrastructure.Persistence;

namespace POSSystem.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class PaymentsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IQrCodeService _qr;
        private readonly IDateTimeHelper _clock;

        public PaymentsController(ApplicationDbContext context, IQrCodeService qr, IDateTimeHelper clock)
        {
            _context = context;
            _qr = qr;
            _clock = clock;
        }

        // ============ CẤU HÌNH NHẬN TIỀN ============

        [HttpGet("config/branch/{branchId}")]
        public async Task<IActionResult> GetConfig(Guid branchId)
        {
            if (!await _context.Branches.AnyAsync(b => b.Id == branchId && !b.IsDeleted))
                return NotFound(new { message = "Không tìm thấy chi nhánh." });

            var c = await _context.BranchPaymentConfigs.FirstOrDefaultAsync(x => x.BranchId == branchId);
            return Ok(ToDto(c, branchId));
        }

        [HttpPut("config/branch/{branchId}")]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> SaveConfig(Guid branchId, BranchPaymentConfigDto dto)
        {
            if (!await _context.Branches.AnyAsync(b => b.Id == branchId && !b.IsDeleted))
                return NotFound(new { message = "Không tìm thấy chi nhánh." });

            if (dto.BankEnabled)
            {
                if (string.IsNullOrWhiteSpace(dto.BankBin) || !Regex.IsMatch(dto.BankBin.Trim(), @"^\d{6}$"))
                    return BadRequest(new { message = "Mã BIN ngân hàng phải gồm đúng 6 chữ số." });
                if (string.IsNullOrWhiteSpace(dto.BankAccountNo) || !Regex.IsMatch(dto.BankAccountNo.Trim(), @"^\d{6,19}$"))
                    return BadRequest(new { message = "Số tài khoản không hợp lệ (chỉ gồm chữ số)." });
                if (string.IsNullOrWhiteSpace(dto.BankAccountName))
                    return BadRequest(new { message = "Vui lòng nhập tên chủ tài khoản." });
            }
            if (dto.MomoEnabled)
            {
                if (string.IsNullOrWhiteSpace(dto.MomoPhone) || !Regex.IsMatch(dto.MomoPhone.Trim(), @"^0\d{8,10}$"))
                    return BadRequest(new { message = "Số điện thoại MoMo không hợp lệ." });
            }

            var c = await _context.BranchPaymentConfigs.FirstOrDefaultAsync(x => x.BranchId == branchId);
            if (c == null)
            {
                c = new BranchPaymentConfig { Id = Guid.NewGuid(), BranchId = branchId };
                await _context.BranchPaymentConfigs.AddAsync(c);
            }

            c.BankEnabled = dto.BankEnabled;
            c.BankBin = dto.BankBin?.Trim();
            c.BankName = dto.BankName?.Trim();
            c.BankAccountNo = dto.BankAccountNo?.Trim();
            c.BankAccountName = dto.BankAccountName?.Trim();
            c.MomoEnabled = dto.MomoEnabled;
            c.MomoPhone = dto.MomoPhone?.Trim();
            c.MomoName = dto.MomoName?.Trim();
            c.UpdatedAt = _clock.UtcNow;

            await _context.SaveChangesAsync();
            return Ok(new { message = "Đã lưu cấu hình thanh toán." });
        }

        [HttpGet("qr")]
        public async Task<IActionResult> GetQr(
            [FromQuery] Guid branchId,
            [FromQuery] string method,
            [FromQuery] decimal amount,
            [FromQuery] string? description)
        {
            var c = await _context.BranchPaymentConfigs.FirstOrDefaultAsync(x => x.BranchId == branchId);
            return BuildQr(c, method, amount, description);
        }

        // Sinh QR cho một hoá đơn đã tồn tại (dùng khi xem lại hoá đơn).
        [HttpGet("qr/order/{orderId}")]
        public async Task<IActionResult> GetQrForOrder(Guid orderId, [FromQuery] string method)
        {
            var order = await _context.Orders.FirstOrDefaultAsync(o => o.Id == orderId);
            if (order == null) return NotFound(new { message = "Không tìm thấy hoá đơn." });

            var c = await _context.BranchPaymentConfigs.FirstOrDefaultAsync(x => x.BranchId == order.BranchId);
            var desc = string.IsNullOrWhiteSpace(order.PaymentReference) ? order.OrderCode : order.PaymentReference;
            return BuildQr(c, method, order.NetTotal, desc);
        }

        private IActionResult BuildQr(BranchPaymentConfig? c, string? method, decimal amount, string? description)
        {
            if (amount <= 0)
                return BadRequest(new { message = "Số tiền phải lớn hơn 0." });

            method = (method ?? string.Empty).Trim().ToUpperInvariant();
            var desc = string.IsNullOrWhiteSpace(description)
                ? "TT " + ((long)Math.Round(amount))
                : description.Trim();

            try
            {
                if (method == "BANK")
                {
                    if (c == null || !c.BankEnabled || string.IsNullOrWhiteSpace(c.BankBin) || string.IsNullOrWhiteSpace(c.BankAccountNo))
                        return BadRequest(new { message = "Chi nhánh chưa cấu hình tài khoản chuyển khoản." });

                    var payload = PaymentQr.BuildVietQr(c.BankBin!, c.BankAccountNo!, amount, desc);
                    return Ok(new PaymentQrDto
                    {
                        Method = "BANK",
                        Amount = amount,
                        Description = desc,
                        QrPayload = payload,
                        QrImage = _qr.ToPngDataUri(payload),
                        BankName = c.BankName,
                        AccountNo = c.BankAccountNo,
                        AccountName = c.BankAccountName,
                        Note = "Khách quét bằng app ngân hàng bất kỳ. Số tiền và nội dung đã có sẵn."
                    });
                }

                if (method == "MOMO")
                {
                    if (c == null || !c.MomoEnabled || string.IsNullOrWhiteSpace(c.MomoPhone))
                        return BadRequest(new { message = "Chi nhánh chưa cấu hình ví MoMo." });

                    var payload = PaymentQr.BuildMomoP2P(c.MomoPhone!, c.MomoName, amount, desc);
                    return Ok(new PaymentQrDto
                    {
                        Method = "MOMO",
                        Amount = amount,
                        Description = desc,
                        QrPayload = payload,
                        QrImage = _qr.ToPngDataUri(payload),
                        MomoPhone = c.MomoPhone,
                        AccountName = c.MomoName,
                        Note = "Khách mở app MoMo > Quét mã. Số tiền đã có sẵn."
                    });
                }

                return BadRequest(new { message = "Phương thức không hỗ trợ QR (chỉ BANK hoặc MOMO)." });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        private static BranchPaymentConfigDto ToDto(BranchPaymentConfig? c, Guid branchId) => new()
        {
            BranchId = branchId,
            BankEnabled = c?.BankEnabled ?? false,
            BankBin = c?.BankBin,
            BankName = c?.BankName,
            BankAccountNo = c?.BankAccountNo,
            BankAccountName = c?.BankAccountName,
            MomoEnabled = c?.MomoEnabled ?? false,
            MomoPhone = c?.MomoPhone,
            MomoName = c?.MomoName,
        };
    }
}
