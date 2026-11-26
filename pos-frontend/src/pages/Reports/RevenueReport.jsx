/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { Card, Row, Col, DatePicker, Select, Space, Typography, Statistic } from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import dayjs from 'dayjs';
import http from '../../api/http';
import { RANGE_PRESETS } from '../../utils/datePresets';

const { Text } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;

const formatYAxis = (v) => (v === 0 ? '0' : (v / 1000000) + 'M');
const money = (v) => new Intl.NumberFormat('vi-VN').format(v || 0) + ' đ';
const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

const RevenueReport = () => {
    const [dateRange, setDateRange] = useState([dayjs().subtract(6, 'day'), dayjs()]);
    const [branches, setBranches] = useState([]);
    const [branchId, setBranchId] = useState('all');

    const [summary, setSummary] = useState({ totalRevenue: 0, totalOrders: 0, totalCustomers: 0 });
    const [daily, setDaily] = useState([]);
    const [hourly, setHourly] = useState([]);

    useEffect(() => {
        http.get('/Branches').then(({ data }) => setBranches(data)).catch(() => {});
    }, []);

    useEffect(() => { load(); }, [dateRange, branchId]);

    const load = async () => {
        const params = {
            startDate: dateRange[0].format('YYYY-MM-DD'),
            endDate: dateRange[1].format('YYYY-MM-DD'),
        };
        if (branchId !== 'all') params.branchId = branchId;
        try {
            const [sumRes, dayRes, ordRes] = await Promise.all([
                http.get('/Reports/summary', { params }),
                http.get('/Reports/revenue-by-day', { params }),
                http.get('/Orders', {
                    params: {
                        ...(branchId !== 'all' ? { branchId } : {}),
                        from: params.startDate, to: params.endDate, status: 'COMPLETED',
                    },
                }),
            ]);
            setSummary(sumRes.data);
            setDaily(dayRes.data.map((d) => ({
                name: d.date, value: d.totalRevenue,
                weekday: WD[dayjs(d.date, 'DD/MM/YYYY').day()],
            })));
            // Doanh thu theo giờ từ danh sách đơn
            const byHour = Array.from({ length: 24 }, (_, h) => ({ name: `${h}h`, value: 0 }));
            ordRes.data.forEach((o) => {
                const h = dayjs(o.checkInTime).hour();
                byHour[h].value += o.netTotal;
            });
            setHourly(byHour.filter((x) => x.value > 0));
        } catch (e) { /* im lặng */ }
    };

    const byWeekday = WD.map((w) => ({
        name: w,
        value: daily.filter((d) => d.weekday === w).reduce((s, d) => s + d.value, 0),
    }));

    return (
        <div style={{ padding: 24, background: '#f0f2f5', minHeight: '100vh' }}>
            <Row style={{ marginBottom: 16, background: '#fff', padding: '12px 24px', borderRadius: 8 }}>
                <Space size="middle">
                    <RangePicker value={dateRange} onChange={setDateRange} format="DD/MM/YYYY"
                        presets={RANGE_PRESETS} allowClear={false} />
                    <Select value={branchId} style={{ width: 220 }} onChange={setBranchId}>
                        <Option value="all">Tất cả cửa hàng</Option>
                        {branches.map((b) => <Option key={b.id} value={b.id}>{b.name}</Option>)}
                    </Select>
                </Space>
            </Row>

            <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={8}><Card size="small" variant="borderless"><Statistic title="Tổng doanh thu (net)" value={summary.totalRevenue} suffix="đ" styles={{ content: { fontSize: 26 } }} /></Card></Col>
                <Col span={8}><Card size="small" variant="borderless"><Statistic title="Tổng hóa đơn" value={summary.totalOrders} styles={{ content: { fontSize: 26 } }} /></Card></Col>
                <Col span={8}><Card size="small" variant="borderless"><Statistic title="Tổng số khách" value={summary.totalCustomers} styles={{ content: { fontSize: 26 } }} /></Card></Col>
            </Row>

            <Card variant="borderless" style={{ marginBottom: 16 }} title={<Text strong>DOANH THU THEO NGÀY</Text>}>
                <div style={{ height: 380 }}>
                    <ResponsiveContainer>
                        <AreaChart data={daily} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                            <defs>
                                <linearGradient id="c1" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#1890ff" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#1890ff" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#8c8c8c' }} />
                            <YAxis axisLine={false} tickLine={false} tickFormatter={formatYAxis} tick={{ fill: '#8c8c8c' }} />
                            <Tooltip formatter={(v) => money(v)} />
                            <Area type="monotone" name="Doanh thu" dataKey="value" stroke="#1890ff" strokeWidth={3} fill="url(#c1)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </Card>

            <Row gutter={16}>
                <Col span={10}>
                    <Card variant="borderless" title={<Text strong>DOANH THU THEO NGÀY TRONG TUẦN</Text>}>
                        <div style={{ height: 300 }}>
                            <ResponsiveContainer>
                                <BarChart data={byWeekday}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                                    <YAxis axisLine={false} tickLine={false} tickFormatter={formatYAxis} />
                                    <Tooltip formatter={(v) => money(v)} />
                                    <Bar dataKey="value" fill="#1890ff" radius={[4, 4, 0, 0]} barSize={36} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </Card>
                </Col>
                <Col span={14}>
                    <Card variant="borderless" title={<Text strong>DOANH THU THEO GIỜ</Text>}>
                        <div style={{ height: 300 }}>
                            <ResponsiveContainer>
                                <AreaChart data={hourly}>
                                    <defs>
                                        <linearGradient id="c2" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#1890ff" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#1890ff" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                                    <YAxis axisLine={false} tickLine={false} tickFormatter={formatYAxis} />
                                    <Tooltip formatter={(v) => money(v)} />
                                    <Area type="monotone" name="Doanh thu" dataKey="value" stroke="#1890ff" strokeWidth={3} fill="url(#c2)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </Card>
                </Col>
            </Row>
        </div>
    );
};

export default RevenueReport;
