import React from 'react';
import { Navigate } from 'react-router-dom';
import { isAuthenticated, getLoginScope } from '../api/http';

// Bọc route: bắt buộc đăng nhập, và (tuỳ chọn) đúng phạm vi truy cập.
//   scope="WEB_ADMIN" -> chỉ tài khoản quản trị / BOTH mới vào được (thu ngân bị đẩy sang POS)
//   scope="POS"       -> chỉ tài khoản bán hàng / BOTH
const RouteGuard = ({ scope, children }) => {
    if (!isAuthenticated()) return <Navigate to="/login" replace />;

    const userScope = getLoginScope();
    if (scope && userScope && userScope !== 'BOTH' && userScope !== scope) {
        // Sai khu vực -> đưa về đúng khu vực của tài khoản
        return <Navigate to={userScope === 'POS' ? '/pos' : '/portal'} replace />;
    }
    return children;
};

export default RouteGuard;
