import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Typography, DatePicker, Select, Space, Spin, message } from 'antd';
import { PercentageOutlined, FileTextOutlined, UserOutlined } from '@ant-design/icons';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';
import { useNavigate } from 'react-router-dom';
import http, { errMsg } from './api/http';
import dayjs from 'dayjs';
import { RANGE_PRESETS } from './utils/datePresets';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

const Dashboard = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [revenueData, setRevenueData] = useState([]);
    const [topProducts, setTopProducts] = useState([]);

    const [summary, setSummary] = useState({
        totalNetRevenue: 0,
        totalOrders: 0,
        totalCustomers: 0
    });

    const [dateRange, setDateRange] = useState([
        dayjs().subtract(7, 'day'),
        dayjs()
    ]);

    useEffect(() => {
        fetchDashboardData(dateRange[0], dateRange[1]);
    }, [dateRange]);

    const fetchDashboardData = async (startDate, endDate) => {
        setLoading(true);
        try {
            const start = startDate.format('YYYY-MM-DD');
            const end = endDate.format('YYYY-MM-DD');

            const revenueRes = await http.get('/Reports/revenue-by-day', { params: { startDate: start, endDate: end } });
            const rawRevenueData = revenueRes.data;

            const topProductsRes = await http.get('/Reports/top-selling-products', { params: { startDate: start, endDate: end } });
            setTopProducts(topProductsRes.data);

            let totalNet = 0;
            let totalOrd = 0;
            let totalCus = 0;

            const formattedChartData = rawRevenueData.map(item => {
                totalNet += item.totalRevenue;
                totalOrd += item.totalOrders;
                totalCus += item.customerCount;

                return {
                    name: item.date.substring(0, 5),
                    DoanhThu: item.totalRevenue
                };
            });

            setRevenueData(formattedChartData);
            setSummary({
                totalNetRevenue: totalNet,
                totalOrders: totalOrd,
                totalCustomers: totalCus
            });

        } catch (error) {
            const status = error?.response?.status;
            // 401 -> interceptor của http.js đã tự đưa về /login.
            if (status === 401) return;

            // 403 -> tài khoản không có quyền vào khu vực quản trị.
            if (status === 403) {
                message.error('Tài khoản của bạn không có quyền xem báo cáo quản trị.');
                navigate('/portal', { replace: true });
                return;
            }

            // Lỗi khác -> hiện 0 + thông báo, KHÔNG hiển thị số liệu giả.
            console.error('Lỗi tải dữ liệu Dashboard:', error);
            message.error(errMsg(error, 'Không tải được dữ liệu báo cáo.'));
            setRevenueData([]);
            setTopProducts([]);
            setSummary({ totalNetRevenue: 0, totalOrders: 0, totalCustomers: 0 });

        } finally {
            setLoading(false);
        }
    };

    const onDateChange = (dates) => {
        if (dates) {
            setDateRange(dates);
        }
    };

    const formatCurrency = (value) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
    };

    return (
        <div style={{ padding: '0px', width: '100%' }}>
            <Row gutter={16} style={{ marginBottom: 16 }} align="middle">
                <Col>
                    <RangePicker value={dateRange} onChange={onDateChange} format="DD/MM/YYYY" allowClear={false} presets={RANGE_PRESETS} />
                </Col>
                <Col>
                    <Select defaultValue="all" style={{ width: 200 }}>
                        <Select.Option value="all">Tất cả cửa hàng</Select.Option>
                    </Select>
                </Col>
            </Row>

            <Spin spinning={loading}>
                <div>
                    <div style={{ background: 'linear-gradient(90deg, #5b247a 0%, #1bcedf 100%)', borderRadius: 8, padding: '24px 24px 70px 24px', marginBottom: 50, color: '#fff', width: '100%', boxSizing: 'border-box', position: 'relative' }}>
                        <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 16 }}>Doanh thu (NET) ∨</Text>
                        <div style={{ display: 'flex', alignItems: 'baseline', marginTop: 8, marginBottom: 12 }}>
                            <Title level={1} style={{ color: '#fff', margin: 0, fontSize: '36px' }}>
                                {formatCurrency(summary.totalNetRevenue)}
                            </Title>
                        </div>

                        <Row gutter={16} style={{ position: 'absolute', left: 24, right: 24, bottom: -24 }}>
                            <Col xs={24} sm={8}>
                                <Card variant="borderless" styles={{ body: { padding: '16px', position: 'relative', overflow: 'hidden' } }} style={{ borderRadius: 8, boxShadow: '0 6px 16px rgba(0,0,0,0.1)' }}>
                                    <div style={{ position: 'relative', zIndex: 1 }}>
                                        <Text type="secondary">Giảm giá và chi phí</Text>
                                        <Title level={4} style={{ margin: '4px 0 0 0' }}>0 đ</Title>
                                    </div>
                                    <PercentageOutlined style={{ fontSize: 64, color: '#ffd666', opacity: 0.25, position: 'absolute', right: -10, bottom: -15, zIndex: 0 }} />
                                </Card>
                            </Col>
                            <Col xs={24} sm={8}>
                                <Card variant="borderless" styles={{ body: { padding: '16px', position: 'relative', overflow: 'hidden' } }} style={{ borderRadius: 8, boxShadow: '0 6px 16px rgba(0,0,0,0.1)' }}>
                                    <div style={{ position: 'relative', zIndex: 1 }}>
                                        <Text type="secondary">Số hóa đơn</Text>
                                        <Title level={4} style={{ margin: '4px 0 0 0' }}>{summary.totalOrders}</Title>
                                        <Text type="secondary" style={{ fontSize: 11 }}>
                                            Trung bình {summary.totalOrders > 0 ? formatCurrency(summary.totalNetRevenue / summary.totalOrders) : '0 đ'} / hóa đơn
                                        </Text>
                                    </div>
                                    <FileTextOutlined style={{ fontSize: 64, color: '#5cdbd3', opacity: 0.25, position: 'absolute', right: -10, bottom: -15, zIndex: 0 }} />
                                </Card>
                            </Col>
                            <Col xs={24} sm={8}>
                                <Card variant="borderless" styles={{ body: { padding: '16px', position: 'relative', overflow: 'hidden' } }} style={{ borderRadius: 8, boxShadow: '0 6px 16px rgba(0,0,0,0.1)' }}>
                                    <div style={{ position: 'relative', zIndex: 1 }}>
                                        <Text type="secondary">Số khách</Text>
                                        <Title level={4} style={{ margin: '4px 0 0 0' }}>{summary.totalCustomers}</Title>
                                        <Text type="secondary" style={{ fontSize: 11 }}>
                                            Trung bình {summary.totalCustomers > 0 ? formatCurrency(summary.totalNetRevenue / summary.totalCustomers) : '0 đ'} / khách
                                        </Text>
                                    </div>
                                    <UserOutlined style={{ fontSize: 64, color: '#b7eb8f', opacity: 0.25, position: 'absolute', right: -10, bottom: -15, zIndex: 0 }} />
                                </Card>
                            </Col>
                        </Row>
                    </div>

                    <div style={{ marginTop: 60, textAlign: 'center', marginBottom: 24 }}>
                        <Title level={3}>Báo cáo thống kê 7 ngày trước</Title>
                    </div>

                    <Row gutter={[24, 24]}>
                        <Col xs={24} lg={10}>
                            <Card title="Biểu đồ Doanh thu" variant="borderless" style={{ height: '100%', background: '#fff', borderRadius: 8 }}>
                                <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
                                    Báo cáo từ {dateRange[0].format('DD/MM/YYYY')} - {dateRange[1].format('DD/MM/YYYY')}
                                </Text>
                                <div style={{ width: '100%', height: 280 }}>
                                    {/* ĐÃ FIX: Viết thẳng BarChart vào đây, xóa biến renderChart */}
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={revenueData}>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                            <XAxis dataKey="name" axisLine={false} tickLine={false} />
                                            <YAxis axisLine={false} tickLine={false} tickFormatter={(value) => `${value / 1000000}M`} />
                                            <RechartsTooltip formatter={(value) => formatCurrency(value)} />
                                            <Bar dataKey="DoanhThu" fill="#1890ff" radius={[4, 4, 0, 0]} barSize={30} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </Card>
                        </Col>

                        <Col xs={24} lg={8}>
                            <Card title="Top 5 mặt hàng bán chạy" variant="borderless" style={{ height: '100%', background: '#fff', borderRadius: 8 }}>
                                <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>Sắp xếp theo: Doanh thu (net)</Text>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                                    {topProducts.length > 0 ? topProducts.map((item, index) => (
                                        <div key={item.productId || index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <Space>
                                                <div style={{ width: 24, height: 24, borderRadius: '50%', background: index < 3 ? '#faad14' : '#f0f0f0', color: index < 3 ? '#fff' : '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: 12 }}>
                                                    {index + 1}
                                                </div>
                                                <Text strong>{item.productName}</Text>
                                            </Space>
                                            <Text strong>{formatCurrency(item.totalRevenue)}</Text>
                                        </div>
                                    )) : <Text type="secondary">Chưa có dữ liệu giao dịch</Text>}
                                </div>
                            </Card>
                        </Col>

                        <Col xs={24} lg={6}>
                            <Card title="Kênh bán hàng" variant="borderless" style={{ height: '100%', background: '#fff', borderRadius: 8 }}>
                                <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>Tỷ trọng nguồn đơn</Text>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 230, background: '#fafafa', borderRadius: 8 }}>
                                    <Text type="secondary">Khu vực biểu đồ Tròn</Text>
                                </div>
                            </Card>
                        </Col>
                    </Row>
                </div>
            </Spin>
        </div>
    );
};

export default Dashboard;