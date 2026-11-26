/* eslint-disable no-undef */
/* eslint-disable no-unused-vars */
import React, { useState } from 'react';
import { Layout, Menu, Input, Space, Badge, Avatar, Drawer, Dropdown } from 'antd';
import { BrowserRouter, Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import {
    HomeOutlined, ShopOutlined, MenuOutlined, TagOutlined, TeamOutlined,
    BarChartOutlined, AppstoreOutlined, SearchOutlined, BellOutlined,
    LogoutOutlined
} from '@ant-design/icons';

import PortalSelection from './pages/PortalSelection';

// Import các trang
import Dashboard from './Dashboard';
import RestaurantList from './pages/Restaurant/RestaurantList';
import PaymentMethodList from './pages/Restaurant/PaymentMethodList';
import OrderSourceList from './pages/Restaurant/OrderSourceList';
import AreaList from './pages/Restaurant/AreaList';
import TableMap from './pages/Restaurant/TableMap';
import InvoiceTemplate from './pages/Restaurant/InvoiceTemplate';
import PaymentConfig from './pages/Restaurant/PaymentConfig';
import BankList from './pages/Restaurant/BankList';
import Login from './Login';
import ProductList from './pages/Menu/ProductList';
import CategoryList from './pages/Menu/CategoryList';
import ProductTypeList from './pages/Menu/ProductTypeList';
import CustomizationList from './pages/Menu/CustomizationList';
import MenuScheduleList from './pages/Menu/MenuScheduleList';
import DeletedProductList from './pages/Menu/DeletedProductList';
import PromotionList from './pages/Promotions/PromotionList';
import ComboList from './pages/Promotions/ComboList';
import MemberDiscountList from './pages/Promotions/MemberDiscountList';
import EmployeeList from './pages/Employees/EmployeeList';
import EmployeeRoleList from './pages/Employees/EmployeeRoleList';
import RevenueReport from './pages/Reports/RevenueReport';
import RevenueByBranchReport from './pages/Reports/RevenueByBranchReport';
import ProductAnalysisReport from './pages/Reports/ProductAnalysisReport';
import StoreOverviewReport from './pages/Reports/StoreOverviewReport';
import ShiftReport from './pages/Reports/ShiftReport';
import InvoiceHistoryReport from './pages/Reports/InvoiceHistoryReport';
import POSOrderSource from './pages/POS/POSOrderSource';
import POSOrderScreen from './pages/POS/POSOrderScreen';
import IngredientList from './pages/Inventory/IngredientList';
import InventoryStock from './pages/Inventory/InventoryStock';
import RouteGuard from './components/RouteGuard';
import { logout } from './api/http';

const { Header, Sider, Content } = Layout;

// =========================================================================
// COMPONENT 1: MAIN LAYOUT (GIAO DIỆN QUẢN TRỊ - CMS)
// =========================================================================
const MainLayout = () => {
    const [collapsed, setCollapsed] = useState(false);
    const [drawerVisible, setDrawerVisible] = useState(false);

    const navigate = useNavigate();
    const location = useLocation();
    const role = localStorage.getItem('role') || 'Owner'; // Thêm fallback để dễ test

    // 1. SIDEBAR TRANG CHỦ
    const mainMenuItems = [
        { key: '/dashboard', icon: <HomeOutlined />, label: 'Trang chủ' }, // Đổi key thành /dashboard
        { key: '/restaurants', icon: <ShopOutlined />, label: 'Nhà hàng' },
        { key: '/menu', icon: <MenuOutlined />, label: 'Thực đơn' },
        { key: '/promotions', icon: <TagOutlined />, label: 'Chương trình' },
        ...(role === 'Quản lý' || role === 'Owner' ? [{ key: '/employees', icon: <TeamOutlined />, label: 'Nhân viên' }] : []),
        { key: '/reports', icon: <BarChartOutlined />, label: 'Báo cáo' },
        { key: '/inventory', icon: <AppstoreOutlined />, label: 'Kho hàng' },
    ];

    // 2. SIDEBAR NHÀ HÀNG
    const restaurantMenuItems = [
        { key: '/restaurants', label: 'Danh sách nhà hàng' },
        { key: '/restaurants/payment-methods', label: 'Phương thức thanh toán' },
        { key: '/restaurants/payment-qr', label: 'Cấu hình thanh toán QR' },
        { key: '/restaurants/banks', label: 'Danh mục ngân hàng' },
        { key: '/restaurants/order-sources', label: 'Nguồn đơn hàng' },
        { key: '/restaurants/areas', label: 'Khu vực' },
        { key: '/restaurants/sitemap', label: 'Sơ đồ bàn' },
        { key: '/restaurants/invoice-templates', label: 'Mẫu hoá đơn' },
    ];

    // 3. SIDEBAR THỰC ĐƠN
    const menuSidebarItems = [
        { key: '/menu/products', label: 'Món ăn' },
        { key: '/menu/categories', label: 'Nhóm món' },
        { key: '/menu/types', label: 'Loại món' },
        { key: '/menu/customization', label: 'Customization' },
        { key: '/menu/schedules', label: 'Lập lịch thực đơn' },
        { key: '/menu/deleted', label: 'Món đã xoá' },
    ];

    // 4. SIDEBAR CHƯƠNG TRÌNH BÁN HÀNG
    const promotionSidebarItems = [
        { key: '/promotions/campaigns', label: 'Khuyến mãi' },
        { key: '/promotions/combos', label: 'Combo' },
        { key: '/promotions/member-discounts', label: 'Giảm giá theo hội viên' },
    ];

    // 5. SIDEBAR NHÂN SỰ
    const employeeSidebarItems = [
        { key: '/employees/list', label: 'Danh sách nhân viên' },
        { key: '/employees/roles', label: 'Danh sách chức vụ' },
    ];

    // 6b. SIDEBAR KHO HÀNG
    const inventorySidebarItems = [
        { key: '/inventory/stock', label: 'Tồn kho & Nhập xuất' },
        { key: '/inventory/ingredients', label: 'Nguyên liệu' },
    ];

    // 6. SIDEBAR BÁO CÁO
    const reportSidebarItems = [
        {
            key: 'group_A',
            label: <strong>Báo cáo doanh thu - A</strong>,
            type: 'group',
            children: [
                { key: '/reports/revenue', label: 'A01 - Tổng doanh thu (net)' },
                { key: '/reports/revenue-branch', label: 'A02 - Doanh thu theo cửa hàng' },
            ]
        },
        {
            key: 'group_B',
            label: <strong>Báo cáo phân tích - B</strong>,
            type: 'group',
            children: [
                { key: '/reports/analysis', label: 'Phân tích bán hàng' }
            ]
        },
        {
            key: 'group_C', label: <strong>Báo cáo kiểm soát - C</strong>, type: 'group',
            children: [
                { key: '/reports/store-overview', label: 'C01 - Báo cáo tổng quan theo cửa hàng' },
                { key: '/reports/shifts', label: 'C02 - Báo cáo ca' },
            ]
        },
        { key: '/reports/invoices', label: <strong>Lịch sử giao dịch</strong> },
    ];

    let currentSidebarItems = mainMenuItems;
    let headerTitle = "Hệ thống Quản lý";

    // Logic đổi Sidebar theo URL
    if (location.pathname.startsWith('/restaurants')) {
        currentSidebarItems = restaurantMenuItems;
        headerTitle = "Cấu hình nhà hàng";
    } else if (location.pathname.startsWith('/menu')) {
        currentSidebarItems = menuSidebarItems;
        headerTitle = "Quản lý thực đơn";
    } else if (location.pathname.startsWith('/promotions')) {
        currentSidebarItems = promotionSidebarItems;
        headerTitle = "Chương trình bán hàng";
    } else if (location.pathname.startsWith('/employees')) {
        currentSidebarItems = employeeSidebarItems;
        headerTitle = "Quản lý nhân viên";
    } else if (location.pathname.startsWith('/reports')) {
        currentSidebarItems = reportSidebarItems;
        headerTitle = "Hệ thống Báo cáo";
    } else if (location.pathname.startsWith('/inventory')) {
        currentSidebarItems = inventorySidebarItems;
        headerTitle = "Quản lý kho hàng";
    } else if (location.pathname.startsWith('/dashboard')) {
        headerTitle = "Dashboard Tổng quan";
    }

    const handleMenuClick = (e) => {
        navigate(e.key);
        setDrawerVisible(false);
    };

    const handleLogout = () => logout();

    const userMenuItems = [
        { key: 'logout', icon: <LogoutOutlined />, label: 'Đăng xuất', onClick: handleLogout },
    ];

    return (
        <Layout style={{ minHeight: '100vh' }}>
            <Drawer
                title="POS SYSTEM"
                placement="left"
                onClose={() => setDrawerVisible(false)}
                open={drawerVisible}
                size="default"
                styles={{ body: { padding: 0 } }}
            >
                <Menu mode="inline" items={mainMenuItems} selectedKeys={['/' + location.pathname.split('/')[1]]} onClick={handleMenuClick} />
            </Drawer>

            <Sider collapsible collapsed={collapsed} onCollapse={(value) => setCollapsed(value)} theme="light" style={{ borderRight: '1px solid #f0f0f0' }} width={240}>
                <div style={{ height: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: 18, color: '#1890ff', borderBottom: '1px solid #f0f0f0', cursor: 'pointer' }} onClick={() => navigate('/portal')}>
                    {collapsed ? 'POS' : 'VỀ CỔNG PORTAL'}
                </div>
                <Menu
                    mode="inline"
                    items={currentSidebarItems}
                    selectedKeys={[location.pathname]}
                    onClick={handleMenuClick}
                    style={{ padding: '8px' }}
                />
            </Sider>

            <Layout>
                <Header style={{ padding: '0 24px', background: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f0f0f0', height: 60 }}>
                    <Space size="large">
                        <MenuOutlined style={{ fontSize: '18px', cursor: 'pointer' }} onClick={() => setDrawerVisible(true)} />
                        <span style={{ fontSize: '16px', fontWeight: 'bold' }}>{headerTitle}</span>
                        <Input prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />} placeholder="Truy cập nhanh" style={{ width: 250, background: '#f5f5f5', border: 'none', borderRadius: 6 }} />
                    </Space>

                    <Space size="large">
                        <span style={{ fontWeight: '500' }}>Bastet's Home</span>
                        <Badge count={9} size="small">
                            <BellOutlined style={{ fontSize: '20px', cursor: 'pointer', color: '#595959' }} />
                        </Badge>
                        <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" arrow>
                            <Space style={{ cursor: 'pointer' }}>
                                <Avatar src="https://api.dicebear.com/7.x/miniavs/svg?seed=1" style={{ backgroundColor: '#fde3cf' }} />
                                <span style={{ color: '#595959', fontWeight: 500 }}>Admin ({role}) ▾</span>
                            </Space>
                        </Dropdown>
                    </Space>
                </Header>

                <Content style={{ margin: '16px', background: '#f5f5f5' }}>
                    <Routes>
                        <Route path="/dashboard" element={<Dashboard />} />

                        {/* ROUTES NHÀ HÀNG */}
                        <Route path="/restaurants" element={<RestaurantList />} />
                        <Route path="/restaurants/payment-methods" element={<PaymentMethodList />} />
                        <Route path="/restaurants/order-sources" element={<OrderSourceList />} />
                        <Route path="/restaurants/areas" element={<AreaList />} />
                        <Route path="/restaurants/sitemap" element={<TableMap />} />
                        <Route path="/restaurants/invoice-templates" element={<InvoiceTemplate />} />
                        <Route path="/restaurants/payment-qr" element={<PaymentConfig />} />
                        <Route path="/restaurants/banks" element={<BankList />} />

                        {/* ROUTES THỰC ĐƠN */}
                        <Route path="/menu" element={<Navigate to="/menu/products" replace />} />
                        <Route path="/menu/products" element={<ProductList />} />
                        <Route path="/menu/categories" element={<CategoryList />} />
                        <Route path="/menu/types" element={<ProductTypeList />} />
                        <Route path="/menu/customization" element={<CustomizationList />} />
                        <Route path="/menu/schedules" element={<MenuScheduleList />} />
                        <Route path="/menu/deleted" element={<DeletedProductList />} />

                        {/* ROUTES CHƯƠNG TRÌNH BÁN HÀNG */}
                        <Route path="/promotions" element={<Navigate to="/promotions/campaigns" replace />} />
                        <Route path="/promotions/campaigns" element={<PromotionList />} />
                        <Route path="/promotions/combos" element={<ComboList />} />
                        <Route path="/promotions/member-discounts" element={<MemberDiscountList />} />

                        {/* ROUTES NHÂN VIÊN */}
                        <Route path="/employees" element={<Navigate to="/employees/list" replace />} />
                        <Route path="/employees/list" element={<EmployeeList />} />
                        <Route path="/employees/roles" element={<EmployeeRoleList />} />

                        {/* ROUTES KHO HÀNG */}
                        <Route path="/inventory" element={<Navigate to="/inventory/stock" replace />} />
                        <Route path="/inventory/stock" element={<InventoryStock />} />
                        <Route path="/inventory/ingredients" element={<IngredientList />} />

                        {/* ROUTES BÁO CÁO */}
                        <Route path="/reports" element={<Navigate to="/reports/revenue" replace />} />
                        <Route path="/reports/revenue" element={<RevenueReport />} />
                        <Route path="/reports/revenue-branch" element={<RevenueByBranchReport />} />
                        <Route path="/reports/analysis" element={<ProductAnalysisReport />} />
                        <Route path="/reports/store-overview" element={<StoreOverviewReport />} />
                        <Route path="/reports/shifts" element={<ShiftReport />} />
                        <Route path="/reports/invoices" element={<InvoiceHistoryReport />} />
                    </Routes>
                </Content>
            </Layout>
        </Layout>
    );
};

// =========================================================================
// COMPONENT 2: APP CHÍNH (ĐIỀU HƯỚNG PORTAL - CMS - POS)
// =========================================================================
const App = () => {
    // const isAuthenticated = !!localStorage.getItem('token');
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/" element={<Navigate to="/portal" replace />} />
                <Route path="/portal" element={<RouteGuard><PortalSelection /></RouteGuard>} />
                <Route path="/pos/*" element={
                    <RouteGuard scope="POS">
                        <Routes>
                            <Route path="/" element={<POSOrderSource />} />
                            <Route path="/order" element={<POSOrderScreen />} />
                        </Routes>
                    </RouteGuard>
                } />
                <Route path="/*" element={<RouteGuard scope="WEB_ADMIN"><MainLayout /></RouteGuard>} />

            </Routes>
        </BrowserRouter>
    );
};

export default App;