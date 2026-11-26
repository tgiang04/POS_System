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
    public class CustomizationsController : ControllerBase
    {
        private readonly IGenericRepository<Customization> _customizationRepository;
        private readonly IMapper _mapper;

        public CustomizationsController(IGenericRepository<Customization> customizationRepository, IMapper mapper)
        {
            _customizationRepository = customizationRepository;
            _mapper = mapper;
        }

        // =========================================================
        // 1. LẤY DANH SÁCH & TÌM KIẾM
        // =========================================================
        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] string? keyword)
        {
            var customizations = await _customizationRepository.GetAllAsync();

            // Loại bỏ các mục đã bị xóa mềm
            customizations = customizations.Where(c => c.Status != "DELETED");

            // Lọc theo từ khóa (Tìm trong Tên hoặc Mã)
            if (!string.IsNullOrWhiteSpace(keyword))
            {
                customizations = customizations.Where(c =>
                    c.Name.Contains(keyword, StringComparison.OrdinalIgnoreCase) ||
                    c.Code.Contains(keyword, StringComparison.OrdinalIgnoreCase));
            }

            var dtos = _mapper.Map<IEnumerable<CustomizationDto>>(customizations.OrderBy(c => c.Name));
            return Ok(dtos);
        }

        // =========================================================
        // 2. LẤY CHI TIẾT
        // =========================================================
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var customization = await _customizationRepository.GetByIdAsync(id);
            if (customization == null || customization.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy Customization." });

            var dto = _mapper.Map<CustomizationDto>(customization);
            return Ok(dto);
        }

        // =========================================================
        // 3. THÊM MỚI
        // =========================================================
        [Authorize(Policy = "AdminArea")]
        [HttpPost]
        public async Task<IActionResult> Create(CreateCustomizationDto dto)
        {
            var customization = _mapper.Map<Customization>(dto);

            // Dịch từ biến bool IsActive của React sang chuỗi Status của CSDL
            customization.Status = dto.IsActive ? "ACTIVE" : "INACTIVE";

            await _customizationRepository.AddAsync(customization);
            await _customizationRepository.SaveChangesAsync();

            return Ok(new { message = "Tạo Customization thành công." });
        }

        // =========================================================
        // 4. CẬP NHẬT
        // =========================================================
        [Authorize(Policy = "AdminArea")]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, UpdateCustomizationDto dto)
        {
            var customization = await _customizationRepository.GetByIdAsync(id);
            if (customization == null || customization.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy Customization." });

            // Cập nhật thông tin
            _mapper.Map(dto, customization);

            // Dịch từ biến bool IsActive của React sang chuỗi Status của CSDL
            customization.Status = dto.IsActive ? "ACTIVE" : "INACTIVE";

            _customizationRepository.Update(customization);
            await _customizationRepository.SaveChangesAsync();

            return Ok(new { message = "Cập nhật thành công." });
        }

        // =========================================================
        // 5. CẬP NHẬT NHANH TRẠNG THÁI (CHO NÚT SWITCH UI)
        // =========================================================
        [Authorize(Policy = "AdminArea")]
        [HttpPut("{id}/toggle-status")]
        public async Task<IActionResult> ToggleStatus(int id)
        {
            var customization = await _customizationRepository.GetByIdAsync(id);
            if (customization == null || customization.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy Customization." });

            // Đảo trạng thái giữa ACTIVE và INACTIVE
            customization.Status = customization.Status == "ACTIVE" ? "INACTIVE" : "ACTIVE";

            _customizationRepository.Update(customization);
            await _customizationRepository.SaveChangesAsync();

            return Ok(new { message = "Đã cập nhật trạng thái.", status = customization.Status });
        }

        // =========================================================
        // 6. XÓA MỀM
        // =========================================================
        [Authorize(Policy = "AdminArea")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var customization = await _customizationRepository.GetByIdAsync(id);
            if (customization == null || customization.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy Customization." });

            // Xóa mềm
            customization.Status = "DELETED";

            _customizationRepository.Update(customization);
            await _customizationRepository.SaveChangesAsync();

            return Ok(new { message = "Xóa Customization thành công." });
        }
    }
}