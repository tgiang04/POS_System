/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { Card, Row, Col, DatePicker, Space, Typography, Table } from 'antd';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import dayjs from 'dayjs';
import http from '../../api/http';
import { RANGE_PRESETS } from '../../utils/datePresets';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

const money = (v) => new Intl.NumberFormat('vi-VN').format(v || 0) + ' đ';
const num = (v) => new Intl.NumberFormat('vi-VN').format(v || 0);
const formatYAxis = (v) => (v === 0 ? '0' : (v / 1000000) + 'M');

const RevenueByBranchReport = () => {
    const [dateRange, setDateRange] = useState([dayjs().subtract(6, 'day'), dayjs()]);
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => { load(); }, [dateRange]);

    const load = async () => {
        setLoading(true);
        try {
            const { data: branches } = await http.get('/Branches');
            const params = {
                startDate: dateRange[0].format('YYYY-MM-DD'),
                endDate: dateRange[1].format('YYYY-MM-DD'),
            };
            const results = await Promise.all(
                branches.map((b) =>
                    http.get('/Reports/summary', { params: { ...params, branchId: b.id } })
                        .then(({ data }) => ({ ...data, id: b.id, name: b.name }))
                        .catch(() => ({ id: b.id, name: b.name, totalRevenue: 0, totalOrders: 0, totalCustomers: 0, totalDiscount: 0, averageOrderValue: 0 }))
                )
            );
            setRows(results.map((r, i) => ({ ...r, key: r.id, idx: i + 1 })));
        } finally {
            setLoading(false);
        }
    };

    const chartData = rows.map((r) => ({ name: r.name, value: r.totalRevenue }));

    const columns = [
        { title: '#', dataIndex: 'idx', width: 50, align: 'center' },
        { title: 'Cửa hàng', dataIndex: 'name' },
        { title: 'Số khách', dataIndex: 'totalCustomers', align: 'right', render: num },
        { title: 'Số HĐ', dataIndex: 'totalOrders', align: 'right', render: num },
        { title: 'Giảm giá', dataIndex: 'totalDiscount', align: 'right', render: money },
        { title: 'TB / hóa đơn', dataIndex: 'averageOrderValue', align: 'right', render: money },
        { title: 'Doanh thu Net', dataIndex: 'totalRevenue', align: 'right', render: (v) => <Text strong>{money(v)}</Text> },
    ];

    return (
        <div style={{ padding: 24, background: '#f0f2f5', minHeight: '100vh' }}>
            <Row style={{ marginBottom: 16, background: '#fff', padding: '12px 24px', borderRadius: 8 }}>
                <RangePicker value={dateRange} onChange={setDateRange} format="DD/MM/YYYY"
                    presets={RANGE_PRESETS} allowClear={false} />
            </Row>

            <Card variant="borderless" style={{ marginBottom: 16 }}>
                <div style={{ height: 380 }}>
                    <ResponsiveContainer>
                        <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#8c8c8c' }} />
                            <YAxis tickFormatter={formatYAxis} axisLine={false} tickLine={false} tick={{ fill: '#8c8c8c' }} />
                            <Tooltip formatter={(v) => money(v)} cursor={{ fill: 'transparent' }} />
                            <Bar dataKey="value" name="Doanh thu Net" fill="#2096f3" radius={[4, 4, 0, 0]} barSize={48} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </Card>

            <Card variant="borderless">
                <Title level={5} style={{ marginTop: 0 }}>
                    {dateRange[0].format('DD/MM/YYYY')} - {dateRange[1].format('DD/MM/YYYY')}
                </Title>
                <Table columns={columns} dataSource={rows} loading={loading} pagination={false} scroll={{ x: 'max-content' }} />
            </Card>
        </div>
    );
};

export default RevenueByBranchReport;
