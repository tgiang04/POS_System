using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using POSSystem.Application.DTOs;

namespace POSSystem.Application.Interfaces
{
    public class InventoryResult
    {
        public bool Success { get; set; }
        public string? Error { get; set; }
        public string? TransactionCode { get; set; }
        public List<string> Warnings { get; } = new();

        public static InventoryResult Fail(string error) => new() { Success = false, Error = error };
        public static InventoryResult Ok(string? code = null) => new() { Success = true, TransactionCode = code };
    }

    // Một dòng cần trừ kho khi bán: sản phẩm + số lượng bán
    public record SaleLine(Guid ProductId, int Quantity);

    public interface IInventoryService
    {
        // Phiếu nhập/xuất thủ công. Tự SaveChanges. Chặn tồn âm trừ khi là kiểm kê (EXPORT_ADJUST).
        Task<InventoryResult> ApplyManualTransactionAsync(CreateInventoryTransactionDto dto);

        // Trừ nguyên liệu (và hàng ManageStock) theo định lượng khi bán. KHÔNG SaveChanges — caller lưu chung.
        // Không chặn khi tồn âm (không cản trở bán hàng) nhưng trả cảnh báo.
        Task<InventoryResult> DeductForSaleAsync(Guid branchId, IEnumerable<SaleLine> lines, string orderCode);

        // Hoàn lại phần tồn kho đơn còn đang trừ (bù trừ trên mọi phiếu bán/hoàn của mã đơn).
        // KHÔNG SaveChanges. Gọi nhiều lần an toàn (net=0 -> không sinh phiếu). Dùng cho HỦY và SỬA đơn.
        Task<InventoryResult> RevertForSaleAsync(Guid branchId, string orderCode);
    }
}
