/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { Card, Row, Col, DatePicker, Select, Space, Typography, Table, Input, Tabs } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import http from '../../api/http';
import { RANGE_PRESETS } from '../../utils/datePresets';

const { Text } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;

const money = (v) => new Intl.NumberFormat('vi-VN').format(v || 0) + ' đ';
const num = (v) => new Intl.NumberFormat('vi-VN').format(v || 0);

const TABS = [
    { key: 'product', label: 'Theo món' },
    { key: 'category', label: 'Theo nhóm món' },
    { key: 'source', label: 'Theo nguồn đơn' },
];

const ProductAnalysisReport = () => {
    const [dateRange, setDateRange] = useState([dayjs().subtract(6, 'day'), dayjs()]);
    const [branches, setBranches] = useState([]);
    const [branchId, setBranchId] = useState('all');
    const [tab, setTab] = useState('product');
    const [rows, setRows] = useState([]);
    const [searchText, setSearchText] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        http.get('/Branches').then(({ data }) => setBranches(data)).catch(() => {});
    }, []);

    useEffect(() => { load(); }, [dateRange, branchId, tab]);

    const load = async () => {
        setLoading(true);
        try {
            const params = {
                startDate: dateRange[0].format('YYYY-MM-DD'),
                endDate: dateRange[1].format('YYYY-MM-DD'),
                groupBy: tab,
            };
            if (branchId !== 'all') params.branchId = branchId;
            const { data } = await http.get('/Reports/product-sales', { params });
            setRows(data.map((r, i) => ({ ...r, key: `${r.id}-${i}`, idx: i + 1 })));
        } catch (e) { setRows([]); } finally { setLoading(false); }
    };

    const filtered = rows.filter((r) => !searchText || r.name?.toLowerCase().includes(searchText.toLowerCase()));

    const columns = [
        { title: '#', dataIndex: 'idx', width: 50, align: 'center' },
        { title: 'Tên', dataIndex: 'name', render: (t) => <Text strong>{t}</Text> },
        { title: 'Số lượng bán', dataIndex: 'quantity', align: 'right', render: num },
        { title: 'Doanh thu', dataIndex: 'revenue', align: 'right', render: (v) => <Text strong>{money(v)}</Text> },
    ];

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

            <Tabs type="card" activeKey={tab} onChange={setTab} items={TABS} style={{ marginBottom: 16 }} />

            <Card variant="borderless">
                <Input placeholder="Tìm theo tên..." prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                    style={{ width: 260, marginBottom: 16 }} value={searchText} onChange={(e) => setSearchText(e.target.value)} allowClear />
                <Table columns={columns} dataSource={filtered} loading={loading}
                    pagination={{ pageSize: 20 }} scroll={{ x: 'max-content' }} />
            </Card>
        </div>
    );
};

export default ProductAnalysisReport;
