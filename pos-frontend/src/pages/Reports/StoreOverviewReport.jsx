/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { Card, Row, Col, DatePicker, Select, Space, Typography, Statistic } from 'antd';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';
import dayjs from 'dayjs';
import http, { getBranchId } from '../../api/http';
import { RANGE_PRESETS } from '../../utils/datePresets';

const { Text } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;

const money = (v) => new Intl.NumberFormat('vi-VN').format(v || 0) + ' đ';
const formatYAxis = (v) => (v === 0 ? '0' : (v / 1000000) + 'M');
const COLORS = ['#fadb14', '#bfbfbf', '#d46b08', '#1890ff', '#5cdbd3', '#722ed1'];

const StoreOverviewReport = () => {
    const [dateRange, setDateRange] = useState([dayjs().subtract(6, 'day'), dayjs()]);
    const [branches, setBranches] = useState([]);
    const [branchId, setBranchId] = useState(getBranchId() || null);

    const [summary, setSummary] = useState({});
    const [payments, setPayments] = useState([]);
    const [sources, setSources] = useState([]);
    const [categories, setCategories] = useState([]);
    const [topProducts, setTopProducts] = useState([]);

    useEffect(() => {
        http.get('/Branches').then(({ data }) => {
            setBranches(data);
            if (!branchId && data.length) setBranchId(data[0].id);
        }).catch(() => {});
    }, []);

    useEffect(() => { if (branchId) load(); }, [dateRange, branchId]);

    const load = async () => {
        const params = {
            startDate: dateRange[0].format('YYYY-MM-DD'),
            endDate: dateRange[1].format('YYYY-MM-DD'),
            branchId,
        };
        try {
            const [sum, pay, src, cat, prod] = await Promise.all([
                http.get('/Reports/summary', { params }),
                http.get('/Reports/product-sales', { params: { ...params, groupBy: 'payment' } }),
                http.get('/Reports/product-sales', { params: { ...params, groupBy: 'source' } }),
                http.get('/Reports/product-sales', { params: { ...params, groupBy: 'category' } }),
                http.get('/Reports/product-sales', { params: { ...params, groupBy: 'product' } }),
            ]);
            setSummary(sum.data);
            setPayments(pay.data);
            setSources(src.data.map((x) => ({ name: x.name, value: x.revenue })));
            setCategories(cat.data.map((x) => ({ name: x.name, value: x.revenue })));
            setTopProducts(prod.data.slice(0, 6));
        } catch (e) { /* im lặng */ }
    };

    return (
        <div style={{ padding: 24, background: '#f0f2f5', minHeight: '100vh' }}>
            <Row style={{ marginBottom: 16, background: '#fff', padding: '12px 24px', borderRadius: 8 }}>
                <Space size="middle">
                    <RangePicker value={dateRange} onChange={setDateRange} format="DD/MM/YYYY"
                        presets={RANGE_PRESETS} allowClear={false} />
                    <Select value={branchId} style={{ width: 220 }} onChange={setBranchId}
                        options={branches.map((b) => ({ value: b.id, label: b.name }))} />
                </Space>
            </Row>

            <Card variant="borderless" style={{ marginBottom: 16, background: 'linear-gradient(90deg, #5b247a 0%, #1bcedf 100%)', color: '#fff', borderRadius: 12 }}
                styles={{ body: { padding: '24px 32px' } }}>
                <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 16 }}>Tổng doanh thu (net)</Text>
                <div style={{ fontSize: 40, fontWeight: 700, margin: '8px 0' }}>{money(summary.totalRevenue)}</div>
                <Space size="large" style={{ color: 'rgba(255,255,255,0.9)' }}>
                    <span>Tổng giảm giá: <b style={{ color: '#fff' }}>{money(summary.totalDiscount)}</b></span>
                    <span>Số hóa đơn: <b style={{ color: '#fff' }}>{summary.totalOrders || 0}</b></span>
                    <span>Số khách: <b style={{ color: '#fff' }}>{summary.totalCustomers || 0}</b></span>
                </Space>
            </Card>

            <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={12}><Card size="small" variant="borderless">
                    <Statistic title="TB / hóa đơn" value={summary.averageOrderValue || 0} suffix="đ" styles={{ content: { fontSize: 22 } }} />
                </Card></Col>
                <Col span={12}><Card size="small" variant="borderless">
                    <Statistic title="Số khách" value={summary.totalCustomers || 0} styles={{ content: { fontSize: 22 } }} />
                </Card></Col>
            </Row>

            <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={8}>
                    <Card variant="borderless" title={<Text strong>Phương thức thanh toán</Text>} style={{ height: '100%' }}>
                        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
                            {payments.length === 0 && <Text type="secondary">Chưa có dữ liệu</Text>}
                            {payments.map((item, i) => (
                                <Row justify="space-between" align="middle" key={i}>
                                    <Space>
                                        <div style={{ width: 22, height: 22, borderRadius: '50%', background: COLORS[i % COLORS.length], color: '#fff', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: 12 }}>{i + 1}</div>
                                        <Text>{item.name}</Text>
                                    </Space>
                                    <Text strong>{money(item.revenue)}</Text>
                                </Row>
                            ))}
                        </Space>
                    </Card>
                </Col>
                <Col span={16}>
                    <Card variant="borderless" title={<Text strong>Nguồn đơn hàng</Text>} style={{ height: '100%' }}>
                        <div style={{ height: 250 }}>
                            <ResponsiveContainer>
                                <BarChart data={sources} margin={{ top: 0, right: 0, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#8c8c8c' }} />
                                    <YAxis tickFormatter={formatYAxis} axisLine={false} tickLine={false} />
                                    <RechartsTooltip formatter={(v) => money(v)} />
                                    <Bar dataKey="value" fill="#1890ff" radius={[4, 4, 0, 0]} barSize={44} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </Card>
                </Col>
            </Row>

            <Row gutter={16}>
                <Col span={12}>
                    <Card variant="borderless" title={<Text strong>Doanh thu theo nhóm món</Text>} style={{ height: '100%' }}>
                        <div style={{ height: 260 }}>
                            <ResponsiveContainer>
                                <BarChart data={categories} layout="vertical" margin={{ left: 20 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                    <XAxis type="number" tickFormatter={formatYAxis} axisLine={false} tickLine={false} />
                                    <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                                    <RechartsTooltip formatter={(v) => money(v)} />
                                    <Bar dataKey="value" fill="#fa8c16" radius={[0, 4, 4, 0]} barSize={18} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </Card>
                </Col>
                <Col span={12}>
                    <Card variant="borderless" title={<Text strong>Top món bán chạy</Text>} style={{ height: '100%' }}>
                        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
                            {topProducts.length === 0 && <Text type="secondary">Chưa có dữ liệu</Text>}
                            {topProducts.map((p, i) => (
                                <Row justify="space-between" key={i}>
                                    <Space>
                                        <div style={{ width: 22, height: 22, borderRadius: '50%', background: i < 3 ? '#faad14' : '#f0f0f0', color: i < 3 ? '#fff' : '#000', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: 12, fontWeight: 700 }}>{i + 1}</div>
                                        <Text strong>{p.name}</Text>
                                    </Space>
                                    <Text strong>{money(p.revenue)}</Text>
                                </Row>
                            ))}
                        </Space>
                    </Card>
                </Col>
            </Row>
        </div>
    );
};

export default StoreOverviewReport;
