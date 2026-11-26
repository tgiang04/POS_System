/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Select, Space, Typography, Table, Input, Tag } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import http from '../../api/http';

const { Text } = Typography;
const { Option } = Select;

const formatCurrency = (v) => new Intl.NumberFormat('vi-VN').format(v || 0) + ' đ';

const ShiftReport = () => {
    const [shifts, setShifts] = useState([]);
    const [branches, setBranches] = useState([]);
    const [employees, setEmployees] = useState({});
    const [branchId, setBranchId] = useState('all');
    const [searchText, setSearchText] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        http.get('/Branches').then(({ data }) => setBranches(data)).catch(() => {});
        http.get('/Employees').then(({ data }) => {
            setEmployees(Object.fromEntries(data.map((e) => [e.id, e.name])));
        }).catch(() => {});
    }, []);

    useEffect(() => { loadShifts(); }, [branchId]);

    const loadShifts = async () => {
        setLoading(true);
        try {
            const params = branchId !== 'all' ? { branchId } : {};
            const { data } = await http.get('/Shifts', { params });
            setShifts(data.map((s) => ({ ...s, key: s.id })));
        } catch { /* im lặng */ } finally { setLoading(false); }
    };

    const filtered = shifts.filter((s) =>
        !searchText || s.shiftCode?.toLowerCase().includes(searchText.toLowerCase()));

    const columns = [
        { title: '#', key: 'idx', width: 50, align: 'center', render: (_, __, i) => i + 1 },
        { title: 'Mã ca', dataIndex: 'shiftCode', width: 180, render: (t) => <Text strong>{t}</Text> },
        { title: 'Nhân viên', dataIndex: 'employeeId', render: (id) => employees[id] || id },
        { title: 'Số dư đầu ca', dataIndex: 'startingBalance', align: 'right', render: formatCurrency },
        { title: 'Số dư cuối ca', dataIndex: 'endingBalance', align: 'right', render: formatCurrency },
        { title: 'Doanh thu (net)', dataIndex: 'netRevenue', align: 'right', render: (v) => <Text strong style={{ color: '#1890ff' }}>{formatCurrency(v)}</Text> },
        { title: 'Tổng hóa đơn', dataIndex: 'totalOrders', align: 'center' },
        { title: 'Mở ca', dataIndex: 'openTime', width: 160, render: (d) => dayjs(d).format('DD/MM/YYYY HH:mm') },
        { title: 'Đóng ca', dataIndex: 'closeTime', width: 160, render: (d) => (d ? dayjs(d).format('DD/MM/YYYY HH:mm') : '—') },
        {
            title: 'Trạng thái', dataIndex: 'status', width: 100, align: 'center',
            render: (s) => <Tag color={s === 'OPEN' ? 'green' : 'default'}>{s === 'OPEN' ? 'Đang mở' : 'Đã chốt'}</Tag>,
        },
    ];

    return (
        <div style={{ padding: 24, background: '#f0f2f5', minHeight: '100vh' }}>
            <Row justify="space-between" align="middle" style={{ marginBottom: 16, background: '#fff', padding: '12px 24px', borderRadius: 8 }}>
                <Col>
                    <Space size="middle">
                        <Select value={branchId} style={{ width: 220 }} onChange={setBranchId}>
                            <Option value="all">Tất cả cửa hàng</Option>
                            {branches.map((b) => <Option key={b.id} value={b.id}>{b.name}</Option>)}
                        </Select>
                        <Input placeholder="Tìm mã ca" prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                            style={{ width: 220 }} value={searchText} onChange={(e) => setSearchText(e.target.value)} allowClear />
                    </Space>
                </Col>
            </Row>

            <Card variant="borderless">
                <Table columns={columns} dataSource={filtered} loading={loading}
                    pagination={{ pageSize: 15 }} scroll={{ x: 'max-content', y: 600 }} />
            </Card>
        </div>
    );
};

export default ShiftReport;
