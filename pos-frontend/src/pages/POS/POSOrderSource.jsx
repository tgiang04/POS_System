import React, { useState, useEffect } from 'react';
import { Layout, Row, Col, Card, Typography, Space, Button, Badge, message, Dropdown } from 'antd';
import {
    ShopOutlined, ShoppingOutlined, UserOutlined, IdcardOutlined,
    CarOutlined, ArrowLeftOutlined, ClockCircleOutlined, SettingOutlined, GlobalOutlined,
    LogoutOutlined, AppstoreOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import POSRestaurantManagement from './POSRestaurantManagement';
import http, { getSession, getLoginScope, logout } from '../../api/http';

const { Header, Content, Footer } = Layout;
const { Title, Text } = Typography;

const PALETTE = [
    { color: '#1890ff', bgColor: '#e6f7ff', icon: <ShopOutlined /> },
    { color: '#fa8c16', bgColor: '#fff2e8', icon: <ShoppingOutlined /> },
    { color: '#722ed1', bgColor: '#f9f0ff', icon: <UserOutlined /> },
    { color: '#13c2c2', bgColor: '#e6fffb', icon: <IdcardOutlined /> },
    { color: '#52c41a', bgColor: '#f6ffed', icon: <CarOutlined /> },
    { color: '#f5222d', bgColor: '#fff1f0', icon: <CarOutlined /> },
];

const POSOrderSource = () => {
    const navigate = useNavigate();
    const [activeFooterTab, setActiveFooterTab] = useState('sales');
    const [orderSources, setOrderSources] = useState([]);
    const { employeeName, branchName } = getSession();
    const canAdmin = (getLoginScope() || 'BOTH') !== 'POS';

    useEffect(() => {
        http.get('/OrderSources')
            .then(({ data }) => {
                const active = data.filter((s) => s.isActive);
                setOrderSources(active.map((s, i) => ({ ...s, ...PALETTE[i % PALETTE.length] })));
            })
            .catch(() => {
                // Fallback: cho phép bán "Tại chỗ" kể cả khi chưa cấu hình nguồn đơn
                setOrderSources([{ id: null, name: 'Tại chỗ', ...PALETTE[0] }]);
            });
    }, []);

    const handleSelectSource = (source) => {
        localStorage.setItem('posOrderSourceId', source.id ?? '');
        localStorage.setItem('posOrderSourceName', source.name);
        navigate('/pos/order');
    };

    return (
        <Layout style={{ minHeight: '100vh', background: '#f0f2f5' }}>

            {/* ========================================== */}
            {/* HEADER POS */}
            {/* ========================================== */}
            <Header style={{
                background: '#fff',
                padding: '0 24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                zIndex: 10
            }}>
                <Space size="large">
                    {canAdmin && (
                        <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/portal')}
                            style={{ fontSize: 16, fontWeight: 500 }}>
                            Về Cổng Portal
                        </Button>
                    )}
                    <Title level={4} style={{ margin: 0, color: '#1890ff' }}>
                        {branchName ? branchName.toUpperCase() : "BASTET'S HOME"}
                    </Title>
                </Space>

                <Space size="large">
                    <Text strong style={{ fontSize: 16 }}>
                        <ClockCircleOutlined style={{ marginRight: 8 }} />
                        {dayjs().format('DD/MM/YYYY HH:mm')}
                    </Text>
                    <Dropdown
                        menu={{
                            items: [
                                ...(canAdmin ? [{ key: 'admin', icon: <AppstoreOutlined />, label: 'Vào trang quản trị', onClick: () => navigate('/dashboard') }] : []),
                                { key: 'logout', icon: <LogoutOutlined />, label: 'Đăng xuất', onClick: logout },
                            ],
                        }}
                        placement="bottomRight"
                    >
                        <div style={{ background: '#f5f5f5', padding: '6px 16px', borderRadius: 20, fontWeight: 500, cursor: 'pointer' }}>
                            <UserOutlined style={{ marginRight: 8 }} />
                            {employeeName || 'Thu ngân'} ▾
                        </div>
                    </Dropdown>
                </Space>
            </Header>

            {/* ========================================== */}
            {/* NỘI DUNG CHÍNH (Nguồn đơn / Kiểm soát ca) */}
            {/* ========================================== */}
            <Content style={{
                // Tùy chỉnh padding và layout dựa trên Tab đang được chọn
                paddingTop: activeFooterTab === 'sales' ? 40 : 0,
                paddingLeft: activeFooterTab === 'sales' ? 48 : 0,
                paddingRight: activeFooterTab === 'sales' ? 48 : 0,
                paddingBottom: 100,
                display: activeFooterTab === 'sales' ? 'flex' : 'block',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center'
            }}>
                {activeFooterTab === 'sales' ? (
                    // Lưới hiển thị nguồn đơn được bóp vào giữa với maxWidth 1000px
                    <Row gutter={[32, 32]} justify="center" style={{ width: '100%', maxWidth: 1000 }}>
                        {orderSources.map((source, idx) => (
                            <Col xs={12} sm={12} md={8} lg={8} key={source.id ?? idx}>
                                <Card
                                    hoverable
                                    onClick={() => handleSelectSource(source)}
                                    className="pos-source-card"
                                    style={{
                                        borderRadius: 20,
                                        textAlign: 'center',
                                        height: 220,
                                        display: 'flex',
                                        flexDirection: 'column',
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        border: 'none',
                                        boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
                                    }}
                                    styles={{ body: { padding: 24, width: '100%' } }}
                                >
                                    <div style={{
                                        width: 90, height: 90,
                                        borderRadius: '50%',
                                        background: source.bgColor,
                                        color: source.color,
                                        display: 'flex', justifyContent: 'center', alignItems: 'center',
                                        fontSize: 42,
                                        margin: '0 auto 20px auto'
                                    }}>
                                        {source.icon}
                                    </div>
                                    <Title level={3} style={{ margin: 0, color: '#262626' }}>{source.name}</Title>
                                </Card>
                            </Col>
                        ))}
                    </Row>
                ) : (
                    // HIỂN THỊ TRỌN VẸN COMPONENT QUẢN LÝ NHÀ HÀNG
                    <POSRestaurantManagement />
                )}
            </Content>

            {/* ========================================== */}
            {/* FOOTER CỐ ĐỊNH Ở ĐÁY MÀN HÌNH */}
            {/* ========================================== */}
            <Footer style={{
                position: 'fixed',
                bottom: 0, left: 0, right: 0,
                padding: 0,
                height: 70,
                background: '#fff',
                borderTop: '1px solid #e8e8e8',
                display: 'flex',
                zIndex: 100
            }}>
                <div
                    style={{
                        flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center',
                        cursor: 'pointer',
                        color: activeFooterTab === 'sales' ? '#005fa3' : '#434343'
                    }}
                    onClick={() => setActiveFooterTab('sales')}
                >
                    <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" style={{ marginRight: 10 }}>
                        <path d="M5 4h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm1 2v6h12V6H6z" />
                        <path d="M10 14h4v2h-4z" />
                        <path d="M3 17h18a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1zm9 3.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2z" />
                    </svg>
                    <span style={{ fontSize: 20, fontWeight: 400 }}>Bán hàng</span>
                </div>

                <div
                    style={{
                        flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center',
                        cursor: 'pointer',
                        color: activeFooterTab === 'restaurant' ? '#005fa3' : '#434343'
                    }}
                    onClick={() => setActiveFooterTab('restaurant')}
                >
                    <div style={{ position: 'relative', display: 'inline-block', marginRight: 10 }}>
                        <SettingOutlined style={{ fontSize: 32 }} />
                        <GlobalOutlined style={{
                            position: 'absolute', bottom: -2, right: -4,
                            color: '#d43833', background: '#fff',
                            borderRadius: '50%', fontSize: 15
                        }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: '1.2' }}>
                        <span style={{ fontSize: 20, fontWeight: 400 }}>Nhà Hàng</span>
                        <span style={{ fontSize: 16 }}>26642</span>
                    </div>
                </div>
            </Footer>

            <style>{`
                .pos-source-card {
                    transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
                }
                .pos-source-card:hover {
                    transform: translateY(-8px);
                    box-shadow: 0 12px 24px rgba(0,0,0,0.1) !important;
                }
            `}</style>
        </Layout>
    );
};

export default POSOrderSource;