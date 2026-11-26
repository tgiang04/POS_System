import axios from 'axios';
import { jwtDecode } from 'jwt-decode';

// Backend phải chạy profile "https" => https://localhost:7136.
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://localhost:7136/api';

const http = axios.create({ baseURL: API_BASE_URL });

// Tự gắn Bearer token vào mọi request
http.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// Hết hạn token -> quay về trang đăng nhập
http.interceptors.response.use(
    (res) => res,
    (err) => {
        if (err.response?.status === 401 && !window.location.pathname.startsWith('/login')) {
            localStorage.removeItem('token');
            window.location.href = '/login';
        }
        return Promise.reject(err);
    }
);

// Lấy thông tin phiên đăng nhập (ưu tiên localStorage, fallback giải mã token)
export const getSession = () => {
    let branchId = localStorage.getItem('branchId') || null;
    let employeeId = localStorage.getItem('employeeId') || null;
    let role = localStorage.getItem('role') || null;
    let loginScope = localStorage.getItem('loginScope') || null;
    const token = localStorage.getItem('token');
    if (token) {
        try {
            const p = jwtDecode(token);
            branchId = branchId || p.BranchId || null;
            employeeId = employeeId || p[
                'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'
            ] || null;
            role = role || p[
                'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'
            ] || null;
            loginScope = loginScope || p.LoginScope || null;
        } catch { /* token hỏng */ }
    }
    return {
        branchId, employeeId, role, loginScope,
        employeeName: localStorage.getItem('employeeName') || '',
        branchName: localStorage.getItem('branchName') || '',
    };
};

export const getBranchId = () => getSession().branchId;

// Phạm vi đăng nhập: 'POS' (chỉ bán hàng), 'WEB_ADMIN' (chỉ quản trị), 'BOTH', hoặc null
export const getLoginScope = () => getSession().loginScope || null;
export const isAuthenticated = () => !!localStorage.getItem('token');

export const logout = () => {
    ['token', 'role', 'loginScope', 'employeeId', 'employeeName', 'branchId', 'branchName']
        .forEach((k) => localStorage.removeItem(k));
    window.location.href = '/login';
};

// Trích message lỗi từ response cho gọn
export const errMsg = (error, fallback = 'Có lỗi xảy ra từ máy chủ!') =>
    error?.response?.data?.message || error?.response?.data || fallback;

export default http;
