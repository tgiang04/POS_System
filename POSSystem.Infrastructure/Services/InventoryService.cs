using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using POSSystem.Application.Common;
using POSSystem.Application.DTOs;
using POSSystem.Application.Interfaces;
using POSSystem.Domain.Constants;
using POSSystem.Domain.Entities;
using POSSystem.Infrastructure.Persistence;

namespace POSSystem.Infrastructure.Services
{
    public class InventoryService : IInventoryService
    {
        private readonly ApplicationDbContext _context;
        private readonly IDateTimeHelper _clock;

        public InventoryService(ApplicationDbContext context, IDateTimeHelper clock)
        {
            _context = context;
            _clock = clock;
        }

        public async Task<InventoryResult> ApplyManualTransactionAsync(CreateInventoryTransactionDto dto)
        {
            if (!InventoryTransactionTypes.Manual.Contains(dto.TransactionType))
                return InventoryResult.Fail($"Loại phiếu '{dto.TransactionType}' không hợp lệ. Cho phép: {string.Join(", ", InventoryTransactionTypes.Manual)}.");

            if (dto.Details == null || dto.Details.Count == 0)
                return InventoryResult.Fail("Phiếu kho phải có ít nhất 1 mặt hàng.");

            var branchExists = await _context.Branches.AnyAsync(b => b.Id == dto.BranchId);
            if (!branchExists) return InventoryResult.Fail("Chi nhánh không tồn tại.");

            foreach (var d in dto.Details)
            {
                var hasIngredient = d.IngredientId.HasValue && d.IngredientId != Guid.Empty;
                var hasProduct = d.ProductId.HasValue && d.ProductId != Guid.Empty;
                if (hasIngredient == hasProduct)
                    return InventoryResult.Fail("Mỗi dòng chi tiết phải chỉ định đúng một: IngredientId hoặc ProductId.");
                if (d.Quantity <= 0)
                    return InventoryResult.Fail("Số lượng mỗi dòng phải lớn hơn 0.");
            }

            var sign = InventoryTransactionTypes.Sign(dto.TransactionType);
            var allowNegative = dto.TransactionType == InventoryTransactionTypes.ExportAdjust;

            var transaction = new InventoryTransaction
            {
                Id = Guid.NewGuid(),
                TransactionCode = "INV-" + _clock.LocalNow.ToString("yyMMddHHmmss"),
                BranchId = dto.BranchId,
                TransactionType = dto.TransactionType,
                TransactionDate = _clock.UtcNow,
                Note = dto.Note
            };

            var result = InventoryResult.Ok(transaction.TransactionCode);

            foreach (var d in dto.Details)
            {
                transaction.Details.Add(new InventoryTransactionDetail
                {
                    Id = Guid.NewGuid(),
                    TransactionId = transaction.Id,
                    IngredientId = d.IngredientId,
                    ProductId = d.ProductId,
                    Quantity = d.Quantity,
                    Price = d.Price
                });

                if (d.IngredientId.HasValue)
                {
                    var ing = await _context.Ingredients.FirstOrDefaultAsync(x => x.Id == d.IngredientId.Value);
                    if (ing == null) return InventoryResult.Fail("Nguyên liệu không tồn tại.");

                    var stock = await GetOrCreateIngredientStock(dto.BranchId, d.IngredientId.Value);
                    var newQty = stock.CurrentQuantity + sign * d.Quantity;
                    if (newQty < 0 && !allowNegative)
                        return InventoryResult.Fail($"Tồn kho '{ing.Name}' không đủ (hiện {stock.CurrentQuantity}, cần xuất {d.Quantity}).");
                    stock.CurrentQuantity = newQty;
                    stock.UpdatedAt = _clock.UtcNow;

                    if (dto.TransactionType == InventoryTransactionTypes.Import && d.Price > 0)
                    {
                        ing.CostPrice = d.Price;
                        ing.UpdatedAt = _clock.UtcNow;
                    }
                }
                else
                {
                    var prod = await _context.Products.FirstOrDefaultAsync(x => x.Id == d.ProductId!.Value);
                    if (prod == null) return InventoryResult.Fail("Sản phẩm không tồn tại.");

                    var stock = await GetOrCreateProductStock(dto.BranchId, d.ProductId!.Value);
                    var newQty = stock.CurrentQuantity + sign * d.Quantity;
                    if (newQty < 0 && !allowNegative)
                        return InventoryResult.Fail($"Tồn kho '{prod.Name}' không đủ (hiện {stock.CurrentQuantity}, cần xuất {d.Quantity}).");
                    stock.CurrentQuantity = newQty;
                    stock.UpdatedAt = _clock.UtcNow;
                }
            }

            await _context.InventoryTransactions.AddAsync(transaction);
            await _context.SaveChangesAsync();
            return result;
        }

        public async Task<InventoryResult> DeductForSaleAsync(Guid branchId, IEnumerable<SaleLine> lines, string orderCode)
        {
            var lineList = lines.Where(l => l.Quantity > 0).ToList();
            if (lineList.Count == 0) return InventoryResult.Ok();

            var productIds = lineList.Select(l => l.ProductId).Distinct().ToList();

            var products = await _context.Products
                .Where(p => productIds.Contains(p.Id))
                .ToDictionaryAsync(p => p.Id);

            var recipes = await _context.ProductRecipes
                .Where(r => productIds.Contains(r.ProductId))
                .ToListAsync();

            // Gộp nhu cầu: nguyên liệu + sản phẩm ManageStock
            var ingredientUsage = new Dictionary<Guid, decimal>();
            var productUsage = new Dictionary<Guid, decimal>();
            var noConfigNames = new List<string>();

            foreach (var line in lineList)
            {
                if (!products.TryGetValue(line.ProductId, out var product))
                    continue; // sản phẩm lạ -> bỏ qua, không cản bán

                var productRecipes = recipes.Where(r => r.ProductId == line.ProductId).ToList();

                if (productRecipes.Count > 0)
                {
                    foreach (var r in productRecipes)
                        ingredientUsage[r.IngredientId] = ingredientUsage.GetValueOrDefault(r.IngredientId) + r.Quantity * line.Quantity;
                }
                else if (product.ManageStock)
                {
                    productUsage[line.ProductId] = productUsage.GetValueOrDefault(line.ProductId) + line.Quantity;
                }
                else
                {
                    // Không có công thức và không quản lý tồn -> không trừ kho được cho món này
                    if (!noConfigNames.Contains(product.Name)) noConfigNames.Add(product.Name);
                }
            }

            var result = InventoryResult.Ok();

            if (noConfigNames.Count > 0)
                result.Warnings.Add($"Các món chưa khai báo định lượng nên không trừ kho: {string.Join(", ", noConfigNames)}.");

            if (ingredientUsage.Count == 0 && productUsage.Count == 0)
                return result;

            // Lần bán đầu -> "EX-SALE-{orderCode}"; các lần trừ lại do SỬA đơn -> thêm hậu tố "-E{thời gian}"
            var baseCode = "EX-SALE-" + orderCode;
            var alreadyDeducted = await _context.InventoryTransactions
                .AnyAsync(t => t.TransactionCode == baseCode || t.TransactionCode.StartsWith(baseCode + "-E"));
            var txnCode = alreadyDeducted
                ? baseCode + "-E" + _clock.LocalNow.ToString("yyMMddHHmmssff")
                : baseCode;

            var transaction = new InventoryTransaction
            {
                Id = Guid.NewGuid(),
                TransactionCode = txnCode,
                BranchId = branchId,
                TransactionType = InventoryTransactionTypes.ExportSale,
                TransactionDate = _clock.UtcNow,
                Note = $"Xuất kho tự động cho hóa đơn {orderCode}"
            };

            foreach (var (ingredientId, qty) in ingredientUsage)
            {
                transaction.Details.Add(new InventoryTransactionDetail
                {
                    Id = Guid.NewGuid(),
                    TransactionId = transaction.Id,
                    IngredientId = ingredientId,
                    Quantity = qty,
                    Price = 0
                });

                var stock = await GetOrCreateIngredientStock(branchId, ingredientId);
                stock.CurrentQuantity -= qty;
                stock.UpdatedAt = _clock.UtcNow;
                if (stock.CurrentQuantity < 0)
                {
                    var name = await _context.Ingredients.Where(i => i.Id == ingredientId).Select(i => i.Name).FirstOrDefaultAsync();
                    result.Warnings.Add($"Nguyên liệu '{name}' đã âm kho ({stock.CurrentQuantity}).");
                }
            }

            foreach (var (productId, qty) in productUsage)
            {
                transaction.Details.Add(new InventoryTransactionDetail
                {
                    Id = Guid.NewGuid(),
                    TransactionId = transaction.Id,
                    ProductId = productId,
                    Quantity = qty,
                    Price = 0
                });

                var stock = await GetOrCreateProductStock(branchId, productId);
                stock.CurrentQuantity -= qty;
                stock.UpdatedAt = _clock.UtcNow;
                if (stock.CurrentQuantity < 0)
                    result.Warnings.Add($"Sản phẩm '{products[productId].Name}' đã âm kho ({stock.CurrentQuantity}).");
            }

            await _context.InventoryTransactions.AddAsync(transaction);
            result.TransactionCode = transaction.TransactionCode;
            return result;
        }

        // Hoàn lại đúng phần tồn kho mà đơn này còn đang "nợ" — tính bù trừ trên TẤT CẢ phiếu
        // EX-SALE (bán + trừ lại khi sửa) và RET (đã hoàn) gắn với mã đơn. Gọi nhiều lần vẫn an toàn:
        // lần sau net = 0 nên không sinh phiếu. Dùng cho cả HỦY đơn và SỬA đơn (revert trước, deduct lại sau).
        public async Task<InventoryResult> RevertForSaleAsync(Guid branchId, string orderCode)
        {
            var saleExact = "EX-SALE-" + orderCode;
            var saleEditPrefix = "EX-SALE-" + orderCode + "-E";
            var retExact = "RET-" + orderCode;
            var retEditPrefix = "RET-" + orderCode + "-E";

            var related = await _context.InventoryTransactions
                .Include(t => t.Details)
                .Where(t => t.TransactionCode == saleExact || t.TransactionCode.StartsWith(saleEditPrefix)
                            || t.TransactionCode == retExact || t.TransactionCode.StartsWith(retEditPrefix))
                .ToListAsync();

            if (related.Count == 0) return InventoryResult.Ok();

            // net > 0 = đơn còn đang trừ của kho bấy nhiêu -> cần cộng trả lại
            var ingredientNet = new Dictionary<Guid, decimal>();
            var productNet = new Dictionary<Guid, decimal>();
            foreach (var t in related)
            {
                var factor = t.TransactionType == InventoryTransactionTypes.ExportSale ? 1m : -1m;
                foreach (var d in t.Details)
                {
                    if (d.IngredientId.HasValue)
                        ingredientNet[d.IngredientId.Value] = ingredientNet.GetValueOrDefault(d.IngredientId.Value) + factor * d.Quantity;
                    else if (d.ProductId.HasValue)
                        productNet[d.ProductId.Value] = productNet.GetValueOrDefault(d.ProductId.Value) + factor * d.Quantity;
                }
            }

            var ingredientOwed = ingredientNet.Where(x => x.Value != 0m).ToList();
            var productOwed = productNet.Where(x => x.Value != 0m).ToList();
            if (ingredientOwed.Count == 0 && productOwed.Count == 0) return InventoryResult.Ok();

            var revert = new InventoryTransaction
            {
                Id = Guid.NewGuid(),
                TransactionCode = "RET-" + orderCode + "-E" + _clock.LocalNow.ToString("yyMMddHHmmssff"),
                BranchId = branchId,
                TransactionType = InventoryTransactionTypes.ImportReturn,
                TransactionDate = _clock.UtcNow,
                Note = $"Hoàn kho hóa đơn {orderCode}"
            };

            foreach (var (ingredientId, qty) in ingredientOwed)
            {
                revert.Details.Add(new InventoryTransactionDetail
                {
                    Id = Guid.NewGuid(),
                    TransactionId = revert.Id,
                    IngredientId = ingredientId,
                    Quantity = qty,
                    Price = 0
                });
                var stock = await GetOrCreateIngredientStock(branchId, ingredientId);
                stock.CurrentQuantity += qty;
                stock.UpdatedAt = _clock.UtcNow;
            }

            foreach (var (productId, qty) in productOwed)
            {
                revert.Details.Add(new InventoryTransactionDetail
                {
                    Id = Guid.NewGuid(),
                    TransactionId = revert.Id,
                    ProductId = productId,
                    Quantity = qty,
                    Price = 0
                });
                var stock = await GetOrCreateProductStock(branchId, productId);
                stock.CurrentQuantity += qty;
                stock.UpdatedAt = _clock.UtcNow;
            }

            await _context.InventoryTransactions.AddAsync(revert);
            return InventoryResult.Ok(revert.TransactionCode);
        }

        private async Task<IngredientStock> GetOrCreateIngredientStock(Guid branchId, Guid ingredientId)
        {
            var stock = await _context.IngredientStocks
                .FirstOrDefaultAsync(s => s.BranchId == branchId && s.IngredientId == ingredientId);
            if (stock == null)
            {
                stock = new IngredientStock
                {
                    Id = Guid.NewGuid(),
                    BranchId = branchId,
                    IngredientId = ingredientId,
                    CurrentQuantity = 0
                };
                await _context.IngredientStocks.AddAsync(stock);
            }
            return stock;
        }

        private async Task<InventoryStock> GetOrCreateProductStock(Guid branchId, Guid productId)
        {
            var stock = await _context.InventoryStocks
                .FirstOrDefaultAsync(s => s.BranchId == branchId && s.ProductId == productId);
            if (stock == null)
            {
                stock = new InventoryStock
                {
                    Id = Guid.NewGuid(),
                    BranchId = branchId,
                    ProductId = productId,
                    CurrentQuantity = 0
                };
                await _context.InventoryStocks.AddAsync(stock);
            }
            return stock;
        }
    }
}
