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
using POSSystem.Infrastructure.Persistence;

namespace POSSystem.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Policy = "AdminArea")]
    public class InventoryController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IInventoryService _inventory;
        private readonly IDateTimeHelper _clock;

        public InventoryController(ApplicationDbContext context, IInventoryService inventory, IDateTimeHelper clock)
        {
            _context = context;
            _inventory = inventory;
            _clock = clock;
        }

        // 1. TẠO PHIẾU NHẬP / XUẤT KHO THỦ CÔNG
        [HttpPost("transaction")]
        public async Task<IActionResult> CreateTransaction(CreateInventoryTransactionDto dto)
        {
            var result = await _inventory.ApplyManualTransactionAsync(dto);
            if (!result.Success)
                return BadRequest(new { message = result.Error });

            return Ok(new
            {
                message = "Cập nhật kho thành công.",
                transactionCode = result.TransactionCode,
                warnings = result.Warnings
            });
        }

        // 2. TỒN KHO HIỆN TẠI THEO CHI NHÁNH
        [HttpGet("stocks")]
        public async Task<IActionResult> GetStocks([FromQuery] Guid branchId, [FromQuery] bool lowOnly = false)
        {
            if (branchId == Guid.Empty)
                return BadRequest(new { message = "Thiếu branchId." });

            var units = await _context.Units.ToDictionaryAsync(u => u.Id, u => u.Name);

            var ingredientStocks = await _context.IngredientStocks
                .Where(s => s.BranchId == branchId)
                .Join(_context.Ingredients.Where(i => i.Status != "DELETED"),
                      s => s.IngredientId, i => i.Id, (s, i) => new { s, i })
                .ToListAsync();

            var list = new List<InventoryStockDto>();

            foreach (var row in ingredientStocks)
            {
                list.Add(new InventoryStockDto
                {
                    BranchId = branchId,
                    ItemType = InventoryItemTypes.Ingredient,
                    ItemId = row.i.Id,
                    ItemCode = row.i.Code,
                    ItemName = row.i.Name,
                    UnitName = units.GetValueOrDefault(row.i.UnitId, string.Empty),
                    CurrentQuantity = row.s.CurrentQuantity,
                    MinQuantity = row.i.MinQuantity
                });
            }

            var productStocks = await _context.InventoryStocks
                .Where(s => s.BranchId == branchId)
                .Join(_context.Products.Where(p => p.Status != "DELETED"),
                      s => s.ProductId, p => p.Id, (s, p) => new { s, p })
                .ToListAsync();

            foreach (var row in productStocks)
            {
                list.Add(new InventoryStockDto
                {
                    BranchId = branchId,
                    ItemType = InventoryItemTypes.Product,
                    ItemId = row.p.Id,
                    ItemCode = row.p.Code,
                    ItemName = row.p.Name,
                    UnitName = units.GetValueOrDefault(row.p.UnitId, string.Empty),
                    CurrentQuantity = row.s.CurrentQuantity,
                    MinQuantity = 0
                });
            }

            if (lowOnly)
                list = list.Where(x => x.IsLow).ToList();

            return Ok(list.OrderBy(x => x.ItemName));
        }

        // 3. LỊCH SỬ PHIẾU KHO
        [HttpGet("transactions")]
        public async Task<IActionResult> GetTransactions(
            [FromQuery] Guid branchId,
            [FromQuery] string? type,
            [FromQuery] DateTime? from,
            [FromQuery] DateTime? to)
        {
            if (branchId == Guid.Empty)
                return BadRequest(new { message = "Thiếu branchId." });

            var query = _context.InventoryTransactions
                .Include(t => t.Details)
                .Where(t => t.BranchId == branchId);

            if (!string.IsNullOrWhiteSpace(type))
                query = query.Where(t => t.TransactionType == type);
            if (from.HasValue)
                query = query.Where(t => t.TransactionDate >= _clock.StartOfLocalDayUtc(from.Value));
            if (to.HasValue)
                query = query.Where(t => t.TransactionDate <= _clock.EndOfLocalDayUtc(to.Value));

            var transactions = await query.OrderByDescending(t => t.TransactionDate).ToListAsync();

            return Ok(await MapTransactions(transactions));
        }

        // 4. CHI TIẾT 1 PHIẾU
        [HttpGet("transactions/{id}")]
        public async Task<IActionResult> GetTransaction(Guid id)
        {
            var txn = await _context.InventoryTransactions
                .Include(t => t.Details)
                .FirstOrDefaultAsync(t => t.Id == id);
            if (txn == null) return NotFound(new { message = "Không tìm thấy phiếu kho." });

            var mapped = await MapTransactions(new[] { txn });
            return Ok(mapped.First());
        }

        private async Task<List<InventoryTransactionDto>> MapTransactions(ICollection<Domain.Entities.InventoryTransaction> transactions)
        {
            var units = await _context.Units.ToDictionaryAsync(u => u.Id, u => u.Name);
            var ingredientIds = transactions.SelectMany(t => t.Details)
                .Where(d => d.IngredientId.HasValue).Select(d => d.IngredientId!.Value).Distinct().ToList();
            var productIds = transactions.SelectMany(t => t.Details)
                .Where(d => d.ProductId.HasValue).Select(d => d.ProductId!.Value).Distinct().ToList();

            var ingredients = await _context.Ingredients
                .Where(i => ingredientIds.Contains(i.Id))
                .ToDictionaryAsync(i => i.Id, i => new { i.Name, i.UnitId });
            var products = await _context.Products
                .Where(p => productIds.Contains(p.Id))
                .ToDictionaryAsync(p => p.Id, p => new { p.Name, p.UnitId });

            return transactions.Select(t => new InventoryTransactionDto
            {
                Id = t.Id,
                TransactionCode = t.TransactionCode,
                BranchId = t.BranchId,
                TransactionType = t.TransactionType,
                TransactionDate = t.TransactionDate,
                Note = t.Note,
                Details = t.Details.Select(d =>
                {
                    if (d.IngredientId.HasValue && ingredients.TryGetValue(d.IngredientId.Value, out var ing))
                        return new InventoryTransactionLineDto
                        {
                            ItemType = InventoryItemTypes.Ingredient,
                            ItemId = d.IngredientId.Value,
                            ItemName = ing.Name,
                            UnitName = units.GetValueOrDefault(ing.UnitId, string.Empty),
                            Quantity = d.Quantity,
                            Price = d.Price
                        };
                    if (d.ProductId.HasValue && products.TryGetValue(d.ProductId.Value, out var prod))
                        return new InventoryTransactionLineDto
                        {
                            ItemType = InventoryItemTypes.Product,
                            ItemId = d.ProductId.Value,
                            ItemName = prod.Name,
                            UnitName = units.GetValueOrDefault(prod.UnitId, string.Empty),
                            Quantity = d.Quantity,
                            Price = d.Price
                        };
                    return new InventoryTransactionLineDto { Quantity = d.Quantity, Price = d.Price };
                }).ToList()
            }).ToList();
        }
    }
}
