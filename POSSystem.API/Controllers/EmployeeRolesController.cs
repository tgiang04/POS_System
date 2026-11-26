using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using POSSystem.Application.DTOs;
using POSSystem.Application.Interfaces;
using POSSystem.Domain.Entities;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace POSSystem.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize] // Bắt buộc đăng nhập
    public class EmployeeRolesController : ControllerBase
    {
        private readonly IGenericRepository<EmployeeRole> _roleRepository;
        private readonly IMapper _mapper;

        public EmployeeRolesController(IGenericRepository<EmployeeRole> roleRepository, IMapper mapper)
        {
            _roleRepository = roleRepository;
            _mapper = mapper;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var roles = await _roleRepository.GetAllAsync();
            roles = roles.Where(r => r.Status != "DELETED");

            var dtos = _mapper.Map<IEnumerable<EmployeeRoleDto>>(roles.OrderBy(r => r.Id));
            return Ok(dtos);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var role = await _roleRepository.GetByIdAsync(id);
            if (role == null || role.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy chức vụ." });

            return Ok(_mapper.Map<EmployeeRoleDto>(role));
        }

        [HttpPost]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> Create(CreateEmployeeRoleDto dto)
        {
            var role = _mapper.Map<EmployeeRole>(dto);
            role.Status = dto.IsActive ? "ACTIVE" : "INACTIVE";

            await _roleRepository.AddAsync(role);
            await _roleRepository.SaveChangesAsync();

            return Ok(new { message = "Tạo chức vụ thành công." });
        }

        [HttpPut("{id}")]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> Update(int id, UpdateEmployeeRoleDto dto)
        {
            var role = await _roleRepository.GetByIdAsync(id);
            if (role == null || role.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy chức vụ." });

            _mapper.Map(dto, role);
            role.Status = dto.IsActive ? "ACTIVE" : "INACTIVE";

            _roleRepository.Update(role);
            await _roleRepository.SaveChangesAsync();

            return Ok(new { message = "Cập nhật thành công." });
        }

        [HttpPut("{id}/toggle-status")]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> ToggleStatus(int id)
        {
            var role = await _roleRepository.GetByIdAsync(id);
            if (role == null || role.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy chức vụ." });

            role.Status = role.Status == "ACTIVE" ? "INACTIVE" : "ACTIVE";

            _roleRepository.Update(role);
            await _roleRepository.SaveChangesAsync();

            return Ok(new { message = "Đã thay đổi trạng thái.", status = role.Status });
        }

        [HttpDelete("{id}")]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> Delete(int id)
        {
            var role = await _roleRepository.GetByIdAsync(id);
            if (role == null || role.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy chức vụ." });

            role.Status = "DELETED";

            _roleRepository.Update(role);
            await _roleRepository.SaveChangesAsync();

            return Ok(new { message = "Xóa chức vụ thành công." });
        }
    }
}