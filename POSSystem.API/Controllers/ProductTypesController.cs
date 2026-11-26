using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using POSSystem.Application.DTOs;
using POSSystem.Application.Interfaces;
using POSSystem.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace POSSystem.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class ProductTypesController : ControllerBase
    {
        private readonly IGenericRepository<ProductType> _typeRepository;
        private readonly IMapper _mapper;

        public ProductTypesController(IGenericRepository<ProductType> typeRepository, IMapper mapper)
        {
            _typeRepository = typeRepository;
            _mapper = mapper;
        }

        // =========================================================
        // 1. LẤY DANH SÁCH & TÌM KIẾM
        // =========================================================
        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] string? keyword)
        {
            var types = await _typeRepository.GetAllAsync();

            // Loại bỏ các loại món đã bị xóa mềm
            types = types.Where(t => t.Status != "DELETED");

            // Lọc theo từ khóa (Tìm trong Tên hoặc Mã)
            if (!string.IsNullOrWhiteSpace(keyword))
            {
                types = types.Where(t =>
                    t.Name.Contains(keyword, StringComparison.OrdinalIgnoreCase) ||
                    t.Code.Contains(keyword, StringComparison.OrdinalIgnoreCase));
            }

            // Sắp xếp theo tên
            var dtos = _mapper.Map<IEnumerable<ProductTypeDto>>(types.OrderBy(t => t.Name));
            return Ok(dtos);
        }

        // =========================================================
        // 2. LẤY CHI TIẾT 1 LOẠI MÓN
        // =========================================================
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var type = await _typeRepository.GetByIdAsync(id);
            if (type == null || type.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy loại món." });

            var dto = _mapper.Map<ProductTypeDto>(type);
            return Ok(dto);
        }

        // =========================================================
        // 3. THÊM MỚI LOẠI MÓN
        // =========================================================
        [Authorize(Policy = "AdminArea")]
        [HttpPost]
        public async Task<IActionResult> Create(CreateProductTypeDto dto)
        {
            var type = _mapper.Map<ProductType>(dto);

            // Dịch từ biến bool IsActive của React sang chuỗi Status của CSDL
            type.Status = dto.IsActive ? "ACTIVE" : "INACTIVE";

            await _typeRepository.AddAsync(type);
            await _typeRepository.SaveChangesAsync();

            return Ok(new { message = "Tạo loại món thành công." });
        }

        // =========================================================
        // 4. CẬP NHẬT LOẠI MÓN
        // =========================================================
        [Authorize(Policy = "AdminArea")]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, UpdateProductTypeDto dto)
        {
            var type = await _typeRepository.GetByIdAsync(id);
            if (type == null || type.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy loại món." });

            // Cập nhật thông tin
            _mapper.Map(dto, type);

            // Dịch từ biến bool IsActive của React sang chuỗi Status của CSDL
            type.Status = dto.IsActive ? "ACTIVE" : "INACTIVE";

            _typeRepository.Update(type);
            await _typeRepository.SaveChangesAsync();

            return Ok(new { message = "Cập nhật thành công." });
        }

        // =========================================================
        // 5. CẬP NHẬT NHANH TRẠNG THÁI (CHO NÚT SWITCH UI)
        // =========================================================
        [Authorize(Policy = "AdminArea")]
        [HttpPut("{id}/toggle-status")]
        public async Task<IActionResult> ToggleStatus(int id)
        {
            var type = await _typeRepository.GetByIdAsync(id);
            if (type == null || type.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy loại món." });

            // Đảo trạng thái giữa ACTIVE và INACTIVE
            type.Status = type.Status == "ACTIVE" ? "INACTIVE" : "ACTIVE";

            _typeRepository.Update(type);
            await _typeRepository.SaveChangesAsync();

            return Ok(new { message = "Đã cập nhật trạng thái loại món.", status = type.Status });
        }

        // =========================================================
        // 6. XÓA MỀM LOẠI MÓN
        // =========================================================
        [Authorize(Policy = "AdminArea")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var type = await _typeRepository.GetByIdAsync(id);
            if (type == null || type.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy loại món." });

            // Xóa mềm
            type.Status = "DELETED";

            _typeRepository.Update(type);
            await _typeRepository.SaveChangesAsync();

            return Ok(new { message = "Xóa loại món thành công." });
        }
    }
}