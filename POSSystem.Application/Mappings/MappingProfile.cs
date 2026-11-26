using System;
using AutoMapper;
using POSSystem.Application.DTOs;
using POSSystem.Domain.Entities;

namespace POSSystem.Application.Mappings
{
    public class MappingProfile : Profile
    {
        public MappingProfile()
        {
            // Mapping cho Branch (Cửa hàng)
            CreateMap<Branch, BranchDto>();
            CreateMap<CreateBranchDto, Branch>();
            CreateMap<UpdateBranchDto, Branch>();

            // Mapping cho ProductCategory (Nhóm món)
            CreateMap<ProductCategory, ProductCategoryDto>();
            CreateMap<CreateProductCategoryDto, ProductCategory>();
            CreateMap<UpdateProductCategoryDto, ProductCategory>();
            
            // Mapping cho Product (Món ăn)
            CreateMap<Product, ProductDto>();
            CreateMap<CreateProductDto, Product>();
            CreateMap<UpdateProductDto, Product>();


            // Mapping cho Khu vực và Bàn
            CreateMap<Area, AreaDto>();
            CreateMap<CreateAreaDto, Area>();

            CreateMap<StoreTable, TableDto>();
            CreateMap<CreateTableDto, StoreTable>();

            // Mapping cho Ca làm việc
            CreateMap<Shift, ShiftDto>();
            CreateMap<OpenShiftDto, Shift>();

            // Mapping cho Hóa đơn (Order & OrderDetail)
            CreateMap<Order, OrderDto>();
            CreateMap<CreateOrderDto, Order>()
                .ForMember(dest => dest.OrderDetails, opt => opt.Ignore()); // Tạm bỏ qua list này để xử lý logic tính tiền bằng tay

            CreateMap<OrderDetail, OrderDetailDto>();
            CreateMap<CreateOrderDetailDto, OrderDetail>();

            //Mapping cho EmployeeRoles
            CreateMap<EmployeeRole, EmployeeRoleDto>();
            CreateMap<CreateEmployeeRoleDto, EmployeeRole>(); 
            CreateMap<UpdateEmployeeRoleDto, EmployeeRole>(); 

            //Mapping cho Employee
            CreateMap<Employee, EmployeeDto>()
                .ForMember(dest => dest.RoleName, opt => opt.MapFrom(src => src.Role != null ? src.Role.Name : string.Empty))
                .ForMember(dest => dest.BranchName, opt => opt.MapFrom(src => src.Branch != null ? src.Branch.Name : string.Empty))
                .ForMember(dest => dest.BranchId, opt => opt.MapFrom(src => src.BranchId == Guid.Empty ? (Guid?)null : src.BranchId));
            CreateMap<CreateEmployeeDto, Employee>();
            CreateMap<UpdateEmployeeDto, Employee>(); 

            // Mapping cho Khuyến mãi
            CreateMap<Promotion, PromotionDto>();
            CreateMap<CreatePromotionDto, Promotion>();
            // Cập nhật: chỉ map các trường có trong form, giữ nguyên Code/Id/Status/CreatedAt...
            CreateMap<UpdatePromotionDto, Promotion>()
                .ForMember(dest => dest.Code, opt => opt.Ignore())
                .ForMember(dest => dest.Status, opt => opt.Ignore());

            //Mapping cho Customization
            CreateMap<Customization, CustomizationDto>();
            CreateMap<CreateCustomizationDto, Customization>();
            CreateMap<UpdateCustomizationDto, Customization>();

            //Mapping cho ProductTypes
            CreateMap<ProductType, ProductTypeDto>();
            CreateMap<CreateProductTypeDto, ProductType>();
            CreateMap<UpdateProductTypeDto, ProductType>();

            //Mapping cho Combo
            CreateMap<Combo, ComboDto>();
            CreateMap<CreateComboDto, Combo>();
            CreateMap<UpdateComboDto, Combo>();

            //Mapping cho Giảm giá hội viên (MemberDiscount)
            CreateMap<MemberDiscount, MemberDiscountDto>();
            CreateMap<CreateMemberDiscountDto, MemberDiscount>();
            CreateMap<UpdateMemberDiscountDto, MemberDiscount>()
                .ForMember(d => d.Status, o => o.Ignore());

            //Mapping cho Nguyên liệu (Ingredient)
            CreateMap<Ingredient, IngredientDto>();
            CreateMap<CreateIngredientDto, Ingredient>();
            CreateMap<UpdateIngredientDto, Ingredient>();

            //Mapping cho cấu hình mẫu hoá đơn
            CreateMap<InvoiceSetting, InvoiceSettingDto>();
            CreateMap<InvoiceSettingDto, InvoiceSetting>()
                .ForMember(d => d.Id, o => o.Ignore())
                .ForMember(d => d.BranchId, o => o.Ignore())
                .ForMember(d => d.Branch, o => o.Ignore())
                .ForMember(d => d.CreatedAt, o => o.Ignore());
        }
    }
}