/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Typography, Empty, Row, Col, Modal, Form, InputNumber, DatePicker, Switch, Tooltip, Popconfirm, message } from 'antd';
import { SearchOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import http, { errMsg } from '../../api/http';

const { Title, Text } = Typography;
const { Option } = Select;
const { RangePicker } = DatePicker;

const PromotionList = () => {
    const [searchText, setSearchText] = useState('');
    const [selectedStore, setSelectedStore] = useState('all');
    const [campaigns, setCampaigns] = useState([]);
    const [branches, setBranches] = useState([]);
    const [loading, setLoading] = useState(false);

    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingPromotion, setEditingPromotion] = useState(null);
    const [saving, setSaving] = useState(false);
    const [form] = Form.useForm();

    useEffect(() => {
        http.get('/Branches').then(({ data }) => setBranches(data || [])).catch(() => {});
    }, []);

    useEffect(() => {
        const t = setTimeout(fetchPromotions, 400);
        return () => clearTimeout(t);
    }, [searchText, selectedStore]);

    const fetchPromotions = async () => {
        setLoading(true);
        try {
            const params = {};
            if (searchText) params.keyword = searchText;
            if (selectedStore !== 'all') params.branchId = selectedStore;
            const { data } = await http.get('/Promotions', { params });
            setCampaigns((data || []).map((item) => ({ ...item, key: item.id })));
        } catch (e) {
            message.error(errMsg(e, 'Không tải được danh sách khuyến mãi.'));
            setCampaigns([]);
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = () => {
        setEditingPromotion(null);
        form.resetFields();
        form.setFieldsValue({ isActive: true, discountPercentage: 0, minOrderAmount: 0, maxDiscountAmount: 0, appliedBranchId: 'all' });
        setIsModalVisible(true);
    };

    const handleEdit = (record) => {
        setEditingPromotion(record);
        form.setFieldsValue({
            code: record.code,
            name: record.name,
            appliedBranchId: record.appliedBranchId || 'all',
            discountPercentage: record.discountPercentage,
            minOrderAmount: record.minOrderAmount,
            maxDiscountAmount: record.maxDiscountAmount,
            dateRange: [dayjs(record.validFrom), dayjs(record.validTo)],
            isActive: record.isActive,
        });
        setIsModalVisible(true);
    };

    const handleSave = async () => {
        let values;
        try { values = await form.validateFields(); }
        catch { return; }
        setSaving(true);
        try {
            const payload = {
                code: values.code,
                name: values.name,
                appliedBranchId: values.appliedBranchId === 'all' ? null : values.appliedBranchId,
                discountPercentage: values.discountPercentage,
                minOrderAmount: values.minOrderAmount || 0,
                maxDiscountAmount: values.maxDiscountAmount || 0,
                validFrom: values.dateRange[0].toISOString(),
                validTo: values.dateRange[1].toISOString(),
                isActive: values.isActive,
            };
            if (editingPromotion) {
                await http.put(`/Promotions/${editingPromotion.id}`, payload);
                message.success('Cập nhật khuyến mãi thành công!');
            } else {
                await http.post('/Promotions', payload);
                message.success('Tạo chương trình khuyến mãi mới thành công!');
            }
            setIsModalVisible(false);
            fetchPromotions();
        } catch (e) {
            message.error(errMsg(e, 'Không lưu được khuyến mãi.'));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        try {
            await http.delete(`/Promotions/${id}`);
            message.success('Đã xóa chương trình khuyến mãi!');
            fetchPromotions();
        } catch (e) {
            message.error(errMsg(e, 'Lỗi khi xóa.'));
        }
    };

    const handleToggleStatus = async (id) => {
        try {
            const { data } = await http.put(`/Promotions/${id}/toggle-status`, {});
            const newIsActive = data.status === 'ACTIVE';
            setCampaigns((prev) => prev.map((item) => (item.id === id ? { ...item, isActive: newIsActive, status: data.status } : item)));
            message.success(`Đã ${newIsActive ? 'kích hoạt' : 'tạm dừng'} khuyến mãi.`);
        } catch (e) {
            message.error(errMsg(e, 'Lỗi khi cập nhật trạng thái.'));
        }
    };

    const columns = [
        { title: '#', key: 'idx', width: 60, align: 'center', render: (_, __, index) => index + 1 },
        { title: 'Mã CTKM', dataIndex: 'code', width: 150 },
        { title: 'Tên CTKM', dataIndex: 'name', render: (text) => <Text strong>{text}</Text> },
        { title: 'Mức giảm', key: 'discount', align: 'center', render: (r) => <Text type="danger">{r.discountPercentage}%</Text> },
        {
            title: 'Cửa hàng', dataIndex: 'appliedBranchId',
            render: (val) => (val ? (branches.find((b) => b.id === val)?.name || 'Chi nhánh cụ thể') : 'Toàn hệ thống'),
        },
        {
            title: 'Thời gian áp dụng', key: 'time',
            render: (r) => (
                <Text style={{ fontSize: 13, color: '#595959' }}>
                    Từ {dayjs(r.validFrom).format('DD/MM/YYYY')} <br />
                    Đến {dayjs(r.validTo).format('DD/MM/YYYY')}
                </Text>
            ),
        },
        {
            title: 'Thao tác', key: 'action', align: 'right', width: 150,
            render: (record) => (
                <Space size="middle">
                    <Switch size="small" checked={record.isActive} onChange={() => handleToggleStatus(record.id)}
                        style={{ background: record.isActive ? '#52c41a' : '#fff', border: record.isActive ? 'none' : '1px solid #ff4d4f' }} />
                    <Tooltip title="Chỉnh sửa">
                        <Button size="small" type="text" icon={<EditOutlined style={{ color: '#1890ff' }} />} onClick={() => handleEdit(record)} />
                    </Tooltip>
                    <Tooltip title="Xóa">
                        <Popconfirm title="Xóa chương trình này?" onConfirm={() => handleDelete(record.id)} okText="Xóa" cancelText="Hủy" okButtonProps={{ danger: true }}>
                            <Button size="small" type="text" danger icon={<DeleteOutlined />} />
                        </Popconfirm>
                    </Tooltip>
                </Space>
            ),
        },
    ];

    const emptyState = {
        emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={<span style={{ color: '#bfbfbf', fontSize: 16 }}>Chưa có bản ghi</span>} style={{ padding: '80px 0' }} />,
    };

    return (
        <div style={{ padding: 24, background: '#fff', minHeight: '80vh', borderRadius: 8 }}>
            <div style={{ marginBottom: 16 }}>
                <Title level={4} style={{ margin: 0, fontWeight: 500 }}>Chương trình khuyến mãi</Title>
            </div>

            <Row justify="space-between" align="middle" style={{ marginBottom: 20 }}>
                <Col>
                    <Space size="middle">
                        <Select value={selectedStore} onChange={setSelectedStore} style={{ width: 200 }}>
                            <Option value="all">Tất cả điểm</Option>
                            {branches.map((b) => <Option key={b.id} value={b.id}>{b.name}</Option>)}
                        </Select>
                        <Input placeholder="Tìm kiếm tên hoặc mã CTKM" prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                            style={{ width: 300 }} value={searchText} onChange={(e) => setSearchText(e.target.value)} allowClear />
                    </Space>
                </Col>
                <Col>
                    <Button type="primary" style={{ fontWeight: 500 }} onClick={handleAdd}>Tạo chương trình</Button>
                </Col>
            </Row>

            <Table columns={columns} dataSource={campaigns} loading={loading} pagination={false} locale={emptyState}
                rowClassName={(r, i) => (i % 2 === 0 ? 'table-row-light' : 'table-row-dark')}
                style={{ borderTop: '1px solid #f0f0f0', borderLeft: '1px solid #f0f0f0', borderRight: '1px solid #f0f0f0' }} />

            <Modal title={editingPromotion ? 'Cập nhật Khuyến mãi' : 'Tạo Khuyến mãi mới'}
                open={isModalVisible} onOk={handleSave} confirmLoading={saving}
                onCancel={() => setIsModalVisible(false)} okText="Lưu lại" cancelText="Hủy bỏ" width={700} centered>
                <Form form={form} layout="vertical" style={{ marginTop: 24 }}>
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="code" label="Mã CTKM" rules={[{ required: true, message: 'Vui lòng nhập mã!' }]}>
                                <Input placeholder="VD: KM_TET2026" disabled={!!editingPromotion} />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="name" label="Tên CTKM" rules={[{ required: true, message: 'Vui lòng nhập tên!' }]}>
                                <Input placeholder="VD: Khuyến mãi Tết Nguyên Đán" />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Form.Item name="dateRange" label="Thời gian áp dụng" rules={[{ required: true, message: 'Vui lòng chọn thời gian!' }]}>
                        <RangePicker showTime format="DD/MM/YYYY HH:mm" style={{ width: '100%' }} placeholder={['Bắt đầu', 'Kết thúc']} />
                    </Form.Item>

                    <Row gutter={16}>
                        <Col span={8}>
                            <Form.Item name="discountPercentage" label="Mức giảm (%)" rules={[{ required: true }]}>
                                <InputNumber min={0} max={100} style={{ width: '100%' }} />
                            </Form.Item>
                        </Col>
                        <Col span={8}>
                            <Form.Item name="maxDiscountAmount" label="Giảm tối đa (VNĐ)">
                                <InputNumber min={0} style={{ width: '100%' }} formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} parser={(v) => (v || '').replace(/,/g, '')} />
                            </Form.Item>
                        </Col>
                        <Col span={8}>
                            <Form.Item name="minOrderAmount" label="Đơn tối thiểu (VNĐ)">
                                <InputNumber min={0} style={{ width: '100%' }} formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} parser={(v) => (v || '').replace(/,/g, '')} />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="appliedBranchId" label="Phạm vi áp dụng">
                                <Select showSearch optionFilterProp="children">
                                    <Option value="all">Toàn hệ thống</Option>
                                    {branches.map((b) => <Option key={b.id} value={b.id}>{b.name}</Option>)}
                                </Select>
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="isActive" label="Trạng thái kích hoạt" valuePropName="checked">
                                <Switch checkedChildren="Đang chạy" unCheckedChildren="Tạm dừng" />
                            </Form.Item>
                        </Col>
                    </Row>
                </Form>
            </Modal>
        </div>
    );
};

export default PromotionList;
