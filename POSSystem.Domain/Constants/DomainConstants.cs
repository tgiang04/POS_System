namespace POSSystem.Domain.Constants
{
    // Loại phiếu kho. Dấu (+) cộng tồn, (-) trừ tồn.
    public static class InventoryTransactionTypes
    {
        public const string Import = "IMPORT";                 // (+) Nhập mua hàng
        public const string ImportAdjust = "IMPORT_ADJUST";    // (+) Kiểm kê tăng
        public const string ImportReturn = "IMPORT_RETURN";    // (+) Hoàn kho khi hủy đơn
        public const string ExportSale = "EXPORT_SALE";        // (-) Xuất tự động do bán hàng
        public const string ExportAdjust = "EXPORT_ADJUST";    // (-) Kiểm kê giảm
        public const string ExportCancel = "EXPORT_CANCEL";    // (-) Hỏng / hủy
        public const string ExportUsage = "EXPORT_USAGE";      // (-) Tiêu hao khác

        public static bool IsImport(string type) =>
            type == Import || type == ImportAdjust || type == ImportReturn;

        public static bool IsExport(string type) =>
            type == ExportSale || type == ExportAdjust || type == ExportCancel || type == ExportUsage;

        // Dấu áp vào tồn kho: +1 nhập, -1 xuất, 0 nếu không hợp lệ
        public static int Sign(string type)
        {
            if (IsImport(type)) return 1;
            if (IsExport(type)) return -1;
            return 0;
        }

        // Loại phiếu người dùng được phép tạo thủ công qua API (EXPORT_SALE/IMPORT_RETURN là tự động)
        public static readonly string[] Manual =
        {
            Import, ImportAdjust, ExportAdjust, ExportCancel, ExportUsage
        };

        public static readonly string[] All =
        {
            Import, ImportAdjust, ImportReturn, ExportSale, ExportAdjust, ExportCancel, ExportUsage
        };
    }

    public static class OrderStatuses
    {
        public const string Completed = "COMPLETED";
        public const string Cancelled = "CANCELLED";
    }

    public static class InventoryItemTypes
    {
        public const string Ingredient = "INGREDIENT";
        public const string Product = "PRODUCT";
    }
}
