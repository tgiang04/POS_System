/* eslint-disable no-unused-vars */
import React, { useEffect } from 'react';
import { Card, Row, Col, Typography, Tooltip, Button } from 'antd';
import { DesktopOutlined, ShopOutlined, LockOutlined, ArrowRightOutlined, LogoutOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { getLoginScope, getSession, logout, isAuthenticated } from '../api/http';

const { Title, Text } = Typography;

const PortalSelection = () => {
    const navigate = useNavigate();
    const scope = getLoginScope() || 'BOTH';   // POS | WEB_ADMIN | BOTH
    const { employeeName, role } = getSession();

    const canAdmin = scope === 'BOTH' || scope === 'WEB_ADMIN';
    const canPos = scope === 'BOTH' || scope === 'POS';

    // Tài khoản chỉ có 1 khu vực -> vào thẳng, không cần chọn
    useEffect(() => {
        if (!isAuthenticated()) { navigate('/login', { replace: true }); return; }
        if (scope === 'POS') navigate('/pos', { replace: true });
        else if (scope === 'WEB_ADMIN') navigate('/dashboard', { replace: true });
    }, [scope]);

    const cardStyle = (isAllowed) => ({
        height: 300,
        borderRadius: 16,
        cursor: isAllowed ? 'pointer' : 'not-allowed',
        opacity: isAllowed ? 1 : 0.6,
        transition: 'all 0.3s ease',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        border: '2px solid transparent',
        backgroundColor: '#fff',
        boxShadow: isAllowed ? '0 10px 30px rgba(0,0,0,0.05)' : 'none',
        filter: isAllowed ? 'none' : 'grayscale(100%)',
    });

    return (
        <div style={{
            minHeight: '100vh',
            background: 'linear-gradient(135deg, #f0f2f5 0%, #e6f7ff 100%)',
            display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: 24
        }}>
            <div style={{ textAlign: 'center', marginBottom: 48 }}>
                <Title level={2} style={{ color: '#1f1f1f', margin: 0 }}>
                    Chào mừng{employeeName ? `, ${employeeName}` : ''}!
                </Title>
                <Text style={{ fontSize: 16, color: '#595959' }}>Vui lòng chọn không gian làm việc của bạn</Text>
            </div>

            <Row gutter={32} style={{ width: '100%', maxWidth: 900 }}>
                {/* KHỐI QUẢN TRỊ */}
                <Col span={12}>
                    <Tooltip title={!canAdmin ? 'Tài khoản của bạn không có quyền truy cập Quản trị' : ''}>
                        <Card hoverable={canAdmin} style={cardStyle(canAdmin)} className="portal-card"
                            onClick={() => canAdmin && navigate('/dashboard')}>
                            <div style={{ width: 80, height: 80, borderRadius: '50%', background: '#e6f7ff', display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: 24 }}>
                                {canAdmin ? <DesktopOutlined style={{ fontSize: 36, color: '#1890ff' }} /> : <LockOutlined style={{ fontSize: 36, color: '#bfbfbf' }} />}
                            </div>
                            <Title level={3} style={{ margin: 0 }}>Quản trị hệ thống</Title>
                            <Text style={{ color: '#8c8c8c', marginTop: 8 }}>Báo cáo, Thực đơn, Nhân sự</Text>
                            {canAdmin && (
                                <div className="enter-btn" style={{ marginTop: 24, color: '#1890ff', fontWeight: 500 }}>
                                    Truy cập CMS <ArrowRightOutlined />
                                </div>
                            )}
                        </Card>
                    </Tooltip>
                </Col>

                {/* KHỐI BÁN HÀNG */}
                <Col span={12}>
                    <Tooltip title={!canPos ? 'Tài khoản của bạn không có quyền truy cập Máy bán hàng' : ''}>
                        <Card hoverable={canPos} style={cardStyle(canPos)} className="portal-card"
                            onClick={() => canPos && navigate('/pos')}>
                            <div style={{ width: 80, height: 80, borderRadius: '50%', background: '#fff2e8', display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: 24 }}>
                                {canPos ? <ShopOutlined style={{ fontSize: 36, color: '#fa541c' }} /> : <LockOutlined style={{ fontSize: 36, color: '#bfbfbf' }} />}
                            </div>
                            <Title level={3} style={{ margin: 0 }}>Màn hình Thu ngân</Title>
                            <Text style={{ color: '#8c8c8c', marginTop: 8 }}>Bán hàng, Order, Thanh toán</Text>
                            {canPos && (
                                <div className="enter-btn" style={{ marginTop: 24, color: '#fa541c', fontWeight: 500 }}>
                                    Vào POS <ArrowRightOutlined />
                                </div>
                            )}
                        </Card>
                    </Tooltip>
                </Col>
            </Row>

            <Button type="text" icon={<LogoutOutlined />} onClick={logout} style={{ marginTop: 48, color: '#8c8c8c' }}>
                Đăng xuất{role ? ` (${role})` : ''}
            </Button>

            <style>{`
                .portal-card:hover { border-color: #1890ff !important; transform: translateY(-5px); }
                .enter-btn { opacity: 0; transform: translateY(10px); transition: all 0.3s ease; }
                .portal-card:hover .enter-btn { opacity: 1; transform: translateY(0); }
            `}</style>
        </div>
    );
};

export default PortalSelection;
