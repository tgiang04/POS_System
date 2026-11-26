using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using POSSystem.Domain.Common;

namespace POSSystem.Domain.Entities
{
    public class InventoryTransaction : BaseEntity<Guid>
    {
        public string TransactionCode { get; set; } = string.Empty;
        public Guid BranchId { get; set; }

        // Loại phiếu: IMPORT (Nhập), EXPORT_SALE (Xuất bán), EXPORT_ADJUST (Điều chỉnh), EXPORT_CANCEL (Xuất hủy), EXPORT_USAGE (Tiêu hao)
        public string TransactionType { get; set; } = string.Empty;

        public DateTime TransactionDate { get; set; }
        public string? Note { get; set; }

        public Branch Branch { get; set; } = null!;
        public ICollection<InventoryTransactionDetail> Details { get; set; } = new List<InventoryTransactionDetail>();
    }
}
