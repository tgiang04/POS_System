using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using POSSystem.Application.DTOs;
using POSSystem.Application.Interfaces;
using POSSystem.Domain.Entities;
using System;
using System.Linq;
using System.Threading.Tasks;

namespace POSSystem.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class PaymentMethodsController : ControllerBase
    {
        private readonly IGenericRepository<PaymentMethod> _paymentMethodRepository;

        public PaymentMethodsController(IGenericRepository<PaymentMethod> paymentMethodRepository)
        {
            _paymentMethodRepository = paymentMethodRepository;
        }

        // 1. LẤY DANH SÁCH PTTT (Chỉ lấy những bản ghi chưa bị xóa)
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var methods = await _paymentMethodRepository.GetAllAsync();

            // Map từ Entity sang DTO và lọc bỏ dữ liệu đã xóa mềm
            var methodDtos = methods
                .Where(m => !m.IsDeleted)
                .Select(m => new PaymentMethodDto
                {
                    Id = m.Id,
                    Code = m.Code,
                    Name = m.Name,
                    IsActive = m.IsActive
                }).ToList();

            return Ok(methodDtos);
        }

        // 2. LẤY CHI TIẾT 1 PTTT
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var method = await _paymentMethodRepository.GetByIdAsync(id);
            if (method == null || method.IsDeleted) return NotFound("Không tìm thấy phương thức thanh toán này.");

            var methodDto = new PaymentMethodDto
            {
                Id = method.Id,
                Code = method.Code,
                Name = method.Name,
                IsActive = method.IsActive
            };

            return Ok(methodDto);
        }

        // 3. TẠO MỚI PTTT
        [Authorize(Policy = "AdminArea")]
        [HttpPost]
        public async Task<IActionResult> Create(CreatePaymentMethodDto dto)
        {
            var newMethod = new PaymentMethod
            {
                Code = dto.Code.ToUpper(), // Khóa phụ nên chuẩn hóa viết hoa
                Name = dto.Name,
                IsActive = dto.IsActive,
                CreatedAt = DateTime.UtcNow,
                IsDeleted = false
            };

            await _paymentMethodRepository.AddAsync(newMethod);
            await _paymentMethodRepository.SaveChangesAsync();

            return Ok("Tạo phương thức thanh toán thành công.");
        }

        // 4. CẬP NHẬT THÔNG TIN PTTT
        [Authorize(Policy = "AdminArea")]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, UpdatePaymentMethodDto dto)
        {
            var method = await _paymentMethodRepository.GetByIdAsync(id);
            if (method == null || method.IsDeleted) return NotFound("Không tìm thấy phương thức thanh toán.");

            // Chỉ cho phép sửa Tên và Trạng thái, giữ nguyên Mã (Code)
            method.Name = dto.Name;
            method.IsActive = dto.IsActive;
            method.UpdatedAt = DateTime.UtcNow;

            _paymentMethodRepository.Update(method);
            await _paymentMethodRepository.SaveChangesAsync();

            return Ok("Cập nhật thành công.");
        }

        // 5. XÓA PTTT (XÓA MỀM - SOFT DELETE)
        [Authorize(Policy = "AdminArea")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var method = await _paymentMethodRepository.GetByIdAsync(id);
            if (method == null || method.IsDeleted) return NotFound("Không tìm thấy phương thức thanh toán.");

            // Đánh dấu xóa thay vì xóa cứng khỏi Database
            method.IsDeleted = true;
            method.IsActive = false; // Ngừng hoạt động
            method.UpdatedAt = DateTime.UtcNow;

            _paymentMethodRepository.Update(method);
            await _paymentMethodRepository.SaveChangesAsync();

            return Ok("Xóa thành công.");
        }
    }
}