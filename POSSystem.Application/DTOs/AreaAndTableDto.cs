using System;
using System.Collections.Generic;

namespace POSSystem.Application.DTOs
{
    // ===== BÀN =====

    // DTO cho sơ đồ bàn ở màn hình POS (chỉ dữ liệu cần hiển thị)
    public class TableDto
    {
        public Guid Id { get; set; }
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty; // AVAILABLE, OCCUPIED
    }

    // DTO cho trang quản trị bàn (đầy đủ hơn, kèm khu vực)
    public class AdminTableDto
    {
        public Guid Id { get; set; }
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public Guid AreaId { get; set; }
        public string AreaName { get; set; } = string.Empty;
        public Guid BranchId { get; set; }
        public bool IsActive { get; set; }
        public string Status { get; set; } = string.Empty;
    }

    public class CreateTableDto
    {
        public Guid AreaId { get; set; }
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public bool IsActive { get; set; } = true;
    }

    public class UpdateTableDto
    {
        public string Name { get; set; } = string.Empty;
        public Guid AreaId { get; set; }
        public bool IsActive { get; set; }
    }

    // ===== KHU VỰC =====
    public class AreaDto
    {
        public Guid Id { get; set; }
        public Guid BranchId { get; set; }
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public bool IsActive { get; set; }

        public List<TableDto> Tables { get; set; } = new();
    }

    public class CreateAreaDto
    {
        public Guid BranchId { get; set; }
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public bool IsActive { get; set; } = true;
    }

    public class UpdateAreaDto
    {
        public string Code { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public Guid BranchId { get; set; }
        public bool IsActive { get; set; }
    }
}
