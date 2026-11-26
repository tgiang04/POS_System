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
using POSSystem.Domain.Entities;
using POSSystem.Infrastructure.Persistence;

namespace POSSystem.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class ProductsController : ControllerBase
    {
        private readonly IGenericRepository<Product> _productRepository;
        private readonly ApplicationDbContext _context;
        private readonly IDateTimeHelper _clock;
        private readonly IMapper _mapper;

        public ProductsController(
            IGenericRepository<Product> productRepository,
            ApplicationDbContext context,
            IDateTimeHelper clock,
            IMapper mapper)
        {
            _productRepository = productRepository;
            _context = context;
            _clock = clock;
            _mapper = mapper;
        }

        // 1. DANH SÁCH (trang quản trị): ACTIVE + INACTIVE, lọc theo status nếu truyền
        [HttpGet]
        public async Task<IActionResult> GetAll(
            [FromQuery] string? keyword,
            [FromQuery] int? categoryId,
            [FromQuery] string? status)
        {
            var products = (await _productRepository.GetAllAsync())
                .Where(p => p.Status != "DELETED");

            if (!string.IsNullOrWhiteSpace(keyword))
                products = products.Where(p =>
                    p.Name.Contains(keyword, StringComparison.OrdinalIgnoreCase) ||
                    p.Code.Contains(keyword, StringComparison.OrdinalIgnoreCase));

            if (categoryId.HasValue)
                products = products.Where(p => p.CategoryId == categoryId.Value);

            if (!string.IsNullOrWhiteSpace(status))
                products = products.Where(p => p.Status.Equals(status, StringComparison.OrdinalIgnoreCase));

            var list = products.OrderBy(p => p.Name).ToList();
            var dtos = _mapper.Map<List<ProductDto>>(list);
            await FillLookupNames(dtos);
            return Ok(dtos);
        }

        // 2. CHI TIẾT 1 MÓN
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var product = await _productRepository.GetByIdAsync(id);
            if (product == null || product.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy món ăn." });

            var dto = _mapper.Map<ProductDto>(product);
            await FillLookupNames(new[] { dto });
            return Ok(dto);
        }

        // 3. THÊM MỚI MÓN ĂN
        [Authorize(Policy = "AdminArea")]
        [HttpPost]
        public async Task<IActionResult> Create(CreateProductDto dto)
        {
            var validationError = await ValidateProductRefs(dto.CategoryId, dto.ProductTypeId, dto.UnitId, dto.Status);
            if (validationError != null) return BadRequest(new { message = validationError });

            var dup = await _productRepository.FindAsync(p => p.Code == dto.Code && p.Status != "DELETED");
            if (!string.IsNullOrWhiteSpace(dto.Code) && dup.Any())
                return BadRequest(new { message = "Mã món đã tồn tại." });

            var product = _mapper.Map<Product>(dto);
            product.Id = Guid.NewGuid();
            product.Status = dto.Status.ToUpper() == "INACTIVE" ? "INACTIVE" : "ACTIVE";

            await _productRepository.AddAsync(product);
            await _productRepository.SaveChangesAsync();
            return Ok(new { message = "Tạo món ăn thành công.", id = product.Id });
        }

        // 4. CẬP NHẬT MÓN ĂN
        [Authorize(Policy = "AdminArea")]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(Guid id, UpdateProductDto dto)
        {
            var product = await _productRepository.GetByIdAsync(id);
            if (product == null || product.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy món ăn." });

            var validationError = await ValidateProductRefs(dto.CategoryId, dto.ProductTypeId, dto.UnitId, dto.Status);
            if (validationError != null) return BadRequest(new { message = validationError });

            _mapper.Map(dto, product);
            product.Status = dto.Status.ToUpper() == "INACTIVE" ? "INACTIVE" : "ACTIVE";

            _productRepository.Update(product);
            await _productRepository.SaveChangesAsync();
            return Ok(new { message = "Cập nhật thành công." });
        }

        // Không gắn AdminArea: màn POS (Thu ngân) dùng endpoint này để bật/tắt "hết món" (POSRestaurantManagement).
        [HttpPut("{id}/toggle-status")]
        public async Task<IActionResult> ToggleStatus(Guid id)
        {
            var product = await _productRepository.GetByIdAsync(id);
            if (product == null || product.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy món ăn." });

            product.Status = product.Status == "ACTIVE" ? "INACTIVE" : "ACTIVE";
            _productRepository.Update(product);
            await _productRepository.SaveChangesAsync();
            return Ok(new { message = "Đã cập nhật trạng thái món ăn.", status = product.Status });
        }

        [Authorize(Policy = "AdminArea")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(Guid id)
        {
            var product = await _productRepository.GetByIdAsync(id);
            if (product == null || product.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy món ăn." });

            product.Status = "DELETED";
            _productRepository.Update(product);
            await _productRepository.SaveChangesAsync();
            return Ok(new { message = "Xóa thành công." });
        }

        [HttpGet("deleted")]
        public async Task<IActionResult> GetDeletedProducts([FromQuery] string? keyword)
        {
            var products = (await _productRepository.GetAllAsync()).Where(p => p.Status == "DELETED");

            if (!string.IsNullOrWhiteSpace(keyword))
                products = products.Where(p =>
                    p.Name.Contains(keyword, StringComparison.OrdinalIgnoreCase) ||
                    p.Code.Contains(keyword, StringComparison.OrdinalIgnoreCase));

            var list = products.OrderByDescending(p => p.Code).ToList();
            var dtos = _mapper.Map<List<ProductDto>>(list);
            await FillLookupNames(dtos);
            return Ok(dtos);
        }

        [Authorize(Policy = "AdminArea")]
        [HttpPut("{id}/restore")]
        public async Task<IActionResult> Restore(Guid id)
        {
            var product = await _productRepository.GetByIdAsync(id);
            if (product == null || product.Status != "DELETED")
                return NotFound(new { message = "Không tìm thấy món ăn trong danh sách đã xóa." });

            product.Status = "INACTIVE";
            _productRepository.Update(product);
            await _productRepository.SaveChangesAsync();
            return Ok(new { message = "Khôi phục món ăn thành công.", status = product.Status });
        }

        // =========================================================
        // 5. THỰC ĐƠN CHO POS: chỉ món ACTIVE + giá hiệu lực + còn hàng
        // =========================================================
        [HttpGet("menu")]
        public async Task<IActionResult> GetMenu([FromQuery] Guid branchId)
        {
            if (branchId == Guid.Empty)
                return BadRequest(new { message = "Thiếu branchId." });

            var products = await _context.Products
                .Where(p => p.Status == "ACTIVE")
                .ToListAsync();
            var productIds = products.Select(p => p.Id).ToList();

            var categories = await _context.ProductCategories.ToDictionaryAsync(c => c.Id, c => c.Name);

            // Giảm giá từ lịch thực đơn đang hiệu lực cho chi nhánh
            var nowUtc = _clock.UtcNow;
            var scheduleDiscounts = await _context.MenuScheduleDetails
                .Where(d => productIds.Contains(d.ProductId))
                .Join(_context.MenuSchedules.Where(s =>
                        s.Status == "ACTIVE" && s.BranchId == branchId &&
                        s.FromDate <= nowUtc && s.ToDate >= nowUtc),
                    d => d.MenuScheduleId, s => s.Id, (d, s) => d)
                .ToListAsync();

            // Định lượng + tồn để tính còn hàng
            var recipes = await _context.ProductRecipes
                .Where(r => productIds.Contains(r.ProductId)).ToListAsync();
            var ingredientStock = await _context.IngredientStocks
                .Where(s => s.BranchId == branchId)
                .ToDictionaryAsync(s => s.IngredientId, s => s.CurrentQuantity);
            var productStock = await _context.InventoryStocks
                .Where(s => s.BranchId == branchId)
                .ToDictionaryAsync(s => s.ProductId, s => s.CurrentQuantity);

            var menu = products.Select(p =>
            {
                var discount = scheduleDiscounts.Where(d => d.ProductId == p.Id)
                    .Select(d => d.DiscountAmount > 0 ? d.DiscountAmount : p.Price * d.DiscountPercentage / 100m)
                    .DefaultIfEmpty(0).Max();
                var price = Math.Max(0, p.Price - discount);

                bool available = true;
                var productRecipes = recipes.Where(r => r.ProductId == p.Id).ToList();
                if (productRecipes.Count > 0)
                    available = productRecipes.All(r => ingredientStock.GetValueOrDefault(r.IngredientId) >= r.Quantity);
                else if (p.ManageStock)
                    available = productStock.GetValueOrDefault(p.Id) > 0;

                return new ProductMenuDto
                {
                    Id = p.Id,
                    Code = p.Code,
                    Name = p.Name,
                    CategoryId = p.CategoryId,
                    CategoryName = categories.GetValueOrDefault(p.CategoryId, string.Empty),
                    Price = price,
                    ListPrice = p.Price,
                    Vat = p.VAT,
                    IsAvailable = available
                };
            }).OrderBy(m => m.CategoryName).ThenBy(m => m.Name).ToList();

            return Ok(menu);
        }

        // =========================================================
        // 6. ĐỊNH LƯỢNG (RECIPE) CHO 1 MÓN
        // =========================================================
        [HttpGet("{id}/recipe")]
        public async Task<IActionResult> GetRecipe(Guid id)
        {
            if (!await _context.Products.AnyAsync(p => p.Id == id))
                return NotFound(new { message = "Không tìm thấy món ăn." });

            var lines = await _context.ProductRecipes
                .Where(r => r.ProductId == id)
                .Join(_context.Ingredients, r => r.IngredientId, i => i.Id, (r, i) => new { r, i })
                .ToListAsync();
            var units = await _context.Units.ToDictionaryAsync(u => u.Id, u => u.Name);

            var dto = lines.Select(x => new ProductRecipeLineDto
            {
                IngredientId = x.i.Id,
                IngredientName = x.i.Name,
                UnitName = units.GetValueOrDefault(x.i.UnitId, string.Empty),
                Quantity = x.r.Quantity
            }).OrderBy(l => l.IngredientName).ToList();

            return Ok(dto);
        }

        [Authorize(Policy = "AdminArea")]
        [HttpPut("{id}/recipe")]
        public async Task<IActionResult> SetRecipe(Guid id, SetProductRecipeDto dto)
        {
            var product = await _context.Products.FirstOrDefaultAsync(p => p.Id == id);
            if (product == null || product.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy món ăn." });

            var lines = dto.Lines ?? new List<SetProductRecipeLineDto>();
            if (lines.Any(l => l.Quantity <= 0))
                return BadRequest(new { message = "Số lượng định lượng phải lớn hơn 0." });
            if (lines.GroupBy(l => l.IngredientId).Any(g => g.Count() > 1))
                return BadRequest(new { message = "Nguyên liệu bị trùng trong danh sách định lượng." });

            var ingredientIds = lines.Select(l => l.IngredientId).ToList();
            var validIngredients = await _context.Ingredients
                .Where(i => ingredientIds.Contains(i.Id) && i.Status != "DELETED")
                .Select(i => i.Id).ToListAsync();
            var missing = ingredientIds.Except(validIngredients).ToList();
            if (missing.Any())
                return BadRequest(new { message = "Có nguyên liệu không tồn tại hoặc đã bị xóa." });

            var existing = await _context.ProductRecipes.Where(r => r.ProductId == id).ToListAsync();
            _context.ProductRecipes.RemoveRange(existing);

            foreach (var line in lines)
            {
                await _context.ProductRecipes.AddAsync(new ProductRecipe
                {
                    Id = Guid.NewGuid(),
                    ProductId = id,
                    IngredientId = line.IngredientId,
                    Quantity = line.Quantity
                });
            }

            await _context.SaveChangesAsync();
            return Ok(new { message = "Cập nhật định lượng thành công.", lineCount = lines.Count });
        }

        // ===== Helpers =====
        private async Task<string?> ValidateProductRefs(int categoryId, int productTypeId, int unitId, string status)
        {
            if (!string.IsNullOrWhiteSpace(status) &&
                status.ToUpper() != "ACTIVE" && status.ToUpper() != "INACTIVE")
                return "Trạng thái chỉ nhận ACTIVE hoặc INACTIVE.";
            if (!await _context.ProductCategories.AnyAsync(c => c.Id == categoryId))
                return "Nhóm món (CategoryId) không hợp lệ.";
            if (!await _context.ProductTypes.AnyAsync(t => t.Id == productTypeId))
                return "Loại món (ProductTypeId) không hợp lệ.";
            if (!await _context.Units.AnyAsync(u => u.Id == unitId))
                return "Đơn vị tính (UnitId) không hợp lệ.";
            return null;
        }

        private async Task FillLookupNames(IReadOnlyCollection<ProductDto> dtos)
        {
            var categories = await _context.ProductCategories.ToDictionaryAsync(c => c.Id, c => c.Name);
            var types = await _context.ProductTypes.ToDictionaryAsync(t => t.Id, t => t.Name);
            var units = await _context.Units.ToDictionaryAsync(u => u.Id, u => u.Name);

            var ids = dtos.Select(d => d.Id).ToList();
            var recipeCounts = await _context.ProductRecipes
                .Where(r => ids.Contains(r.ProductId))
                .GroupBy(r => r.ProductId)
                .Select(g => new { g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.Key, x => x.Count);

            foreach (var dto in dtos)
            {
                dto.CategoryName = categories.GetValueOrDefault(dto.CategoryId, string.Empty);
                dto.ProductTypeName = types.GetValueOrDefault(dto.ProductTypeId, string.Empty);
                dto.UnitName = units.GetValueOrDefault(dto.UnitId, string.Empty);
                dto.RecipeLineCount = recipeCounts.GetValueOrDefault(dto.Id, 0);
            }
        }
    }
}
