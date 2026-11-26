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
    public class EmployeesController : ControllerBase
    {
        private readonly IGenericRepository<Employee> _employeeRepository;
        private readonly IGenericRepository<EmployeeRole> _roleRepository;
        private readonly IGenericRepository<Branch> _branchRepository;
        private readonly IMapper _mapper;

        public EmployeesController(
            IGenericRepository<Employee> employeeRepository,
            IGenericRepository<EmployeeRole> roleRepository,
            IGenericRepository<Branch> branchRepository,
            IMapper mapper)
        {
            _employeeRepository = employeeRepository;
            _roleRepository = roleRepository;
            _branchRepository = branchRepository;
            _mapper = mapper;
        }

        // Kiểm tra chức vụ + chi nhánh khi admin cấp / cập nhật tài khoản.
        // Tài khoản dùng cho màn hình bán hàng (POS/BOTH) bắt buộc phải kèm BranchId hợp lệ.
        private async Task<string?> ValidateRoleAndBranchAsync(int roleId, Guid? branchId)
        {
            var role = await _roleRepository.GetByIdAsync(roleId);
            if (role == null)
                return "Chức vụ không hợp lệ.";

            var loginScope = role.LoginScope ?? string.Empty;
            var needsBranch = loginScope == "POS" || loginScope == "BOTH";

            if (needsBranch)
            {
                if (branchId == null || branchId == Guid.Empty)
                    return "Tài khoản đăng nhập hệ thống bán hàng bắt buộc phải được gán chi nhánh (BranchId).";

                var branch = await _branchRepository.GetByIdAsync(branchId.Value);
                if (branch == null)
                    return "Chi nhánh được gán không tồn tại.";
            }

            return null;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] string? keyword, [FromQuery] int? roleId)
        {
            // Lấy trực tiếp (không JOIN cứng) để tài khoản chưa gán chi nhánh vẫn hiển thị
            // cho admin thấy mà cấp lại chi nhánh.
            var employees = (await _employeeRepository.FindAsync(e => e.Status != "DELETED")).AsEnumerable();

            if (!string.IsNullOrWhiteSpace(keyword))
            {
                employees = employees.Where(e =>
                    (e.Email != null && e.Email.Contains(keyword, StringComparison.OrdinalIgnoreCase)) ||
                    (e.PhoneNumber != null && e.PhoneNumber.Contains(keyword, StringComparison.OrdinalIgnoreCase)) ||
                    (e.Name != null && e.Name.Contains(keyword, StringComparison.OrdinalIgnoreCase)));
            }

            // Lọc theo chức vụ
            if (roleId.HasValue && roleId.Value > 0)
            {
                employees = employees.Where(e => e.RoleId == roleId.Value);
            }

            var employeeList = employees.OrderBy(e => e.Name).ToList();
            var dtos = _mapper.Map<List<EmployeeDto>>(employeeList);
            await FillRoleAndBranchNamesAsync(dtos);

            return Ok(dtos);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var employee = await _employeeRepository.GetByIdAsync(id);
            if (employee == null || employee.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy nhân viên." });

            var dto = _mapper.Map<EmployeeDto>(employee);
            await FillRoleAndBranchNamesAsync(new[] { dto });

            return Ok(dto);
        }

        // Điền tên Chức vụ / Chi nhánh cho DTO mà không phụ thuộc INNER JOIN.
        private async Task FillRoleAndBranchNamesAsync(IEnumerable<EmployeeDto> dtos)
        {
            var roles = (await _roleRepository.GetAllAsync()).ToDictionary(r => r.Id, r => r.Name);
            var branches = (await _branchRepository.GetAllAsync()).ToDictionary(b => b.Id, b => b.Name);

            foreach (var dto in dtos)
            {
                dto.RoleName = roles.TryGetValue(dto.RoleId, out var roleName) ? roleName : string.Empty;
                dto.BranchName = dto.BranchId.HasValue && branches.TryGetValue(dto.BranchId.Value, out var branchName)
                    ? branchName
                    : string.Empty;
            }
        }

        [HttpPost]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> Create(CreateEmployeeDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Email))
                return BadRequest(new { message = "Email đăng nhập không được để trống." });

            var existing = await _employeeRepository.FindAsync(e => e.Email == dto.Email && e.Status != "DELETED");
            if (existing.Any())
                return BadRequest(new { message = "Email này đã được sử dụng cho một tài khoản khác." });

            var validationError = await ValidateRoleAndBranchAsync(dto.RoleId, dto.BranchId);
            if (validationError != null)
                return BadRequest(new { message = validationError });

            var employee = _mapper.Map<Employee>(dto);
            employee.Id = Guid.NewGuid();
            employee.BranchId = dto.BranchId ?? Guid.Empty;
            employee.Status = dto.IsActive ? "ACTIVE" : "INACTIVE";

            await _employeeRepository.AddAsync(employee);
            await _employeeRepository.SaveChangesAsync();

            return Ok(new { message = "Thêm nhân viên thành công.", id = employee.Id });
        }

        [HttpPut("{id}")]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> Update(Guid id, UpdateEmployeeDto dto)
        {
            var employee = await _employeeRepository.GetByIdAsync(id);
            if (employee == null || employee.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy nhân viên." });

            var duplicated = await _employeeRepository.FindAsync(
                e => e.Email == dto.Email && e.Id != id && e.Status != "DELETED");
            if (duplicated.Any())
                return BadRequest(new { message = "Email này đã được sử dụng cho một tài khoản khác." });

            var validationError = await ValidateRoleAndBranchAsync(dto.RoleId, dto.BranchId);
            if (validationError != null)
                return BadRequest(new { message = validationError });

            _mapper.Map(dto, employee);
            employee.BranchId = dto.BranchId ?? Guid.Empty;
            employee.Status = dto.IsActive ? "ACTIVE" : "INACTIVE";

            _employeeRepository.Update(employee);
            await _employeeRepository.SaveChangesAsync();

            return Ok(new { message = "Cập nhật thành công." });
        }

        [HttpPut("{id}/toggle-status")]
        [Authorize(Policy = "AdminArea")]
        public async Task<IActionResult> ToggleStatus(Guid id)
        {
            var employee = await _employeeRepository.GetByIdAsync(id);
            if (employee == null || employee.Status == "DELETED")
                return NotFound(new { message = "Không tìm thấy nhân viên." });

            employee.Status = employee.Status == "ACTIVE" ? "INACTIVE" : "ACTIVE";

            _employeeRepository.Update(employee);
            await _employeeRepository.SaveChangesAsync();

            return Ok(new { message = "Đã thay đổi trạng thái.", status = employee.Status });
        }
    }
}