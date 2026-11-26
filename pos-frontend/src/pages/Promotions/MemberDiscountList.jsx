/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Typography, Empty, Row, Col, Modal, Form, InputNumber, Switch, Tooltip, Popconfirm, message } from 'antd';
import { SearchOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import http, { errMsg } from '../../api/http';

const { Title, Text } = Typography;
const { Option } = Select;

const MemberDiscountList = () => {
    const [searchText, setSearchText] = useState('');
    const [selectedStore, setSelectedStore] = useState('all');
    const [discounts, setDiscounts] = useState([]);
    const [branches, setBranches] = useState([]);
    const [loading, setLoading] = useState(false);

    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingDiscount, setEditingDiscount] = useState(null);
    const [saving, setSaving] = useState(false);
    const [form] = Form.useForm();

    useEffect(() => {
        http.get('/Branches').then(({ data }) => setBranches(data || [])).catch(() => {});
    }, []);

    useEffect(() => {
        const t = setTimeout(fetchDiscounts, 400);
        return () => clearTimeout(t);
    }, [searchText, selectedStore]);

    const fetchDiscounts = async () => {
        setLoading(true);
        try {
            const params = {};
            if (searchText) params.keyword = searchText;
            if (selectedStore !== 'all') params.branchId = selectedStore;
            const { data } = await http.get('/MemberDiscounts', { params });
            setDiscounts((data || []).map((item) => ({ ...item, key: item.id })));
        } catch (e) {
            message.error(errMsg(e, 'Không tải được danh sách giảm giá hội viên.'));
            setDiscounts([]);
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = () => {
        setEditingDiscount(null);
        form.resetFields();
        form.setFieldsValue({ isActive: true, weekdayDiscountRate: 0, birthdayDiscountRate: 0, appliedBranchId: 'all' });
        setIsModalVisible(true);
    };

    const handleEdit = (record) => {
        setEditingDiscount(record);
        form.setFieldsValue({
            name: record.name,
            memberTier: record.memberTier,
            customization: record.customization,
            weekdayDiscountRate: record.weekdayDiscountRate,
            birthdayDiscountRate: record.birthdayDiscountRate,
            appliedBranchId: record.appliedBranchId || 'all',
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
                name: values.name,
                memberTier: values.memberTier,
                customization: values.customization || '',
                weekdayDiscountRate: values.weekdayDiscountRate,
                birthdayDiscountRate: values.birthdayDiscountRate,
                appliedBranchId: values.appliedBranchId === 'all' ? null : values.appliedBranchId,
                isActive: values.isActive,
            };
            if (editingDiscount) {
                await http.put(`/MemberDiscounts/${editingDiscount.id}`, payload);
                message.success('Cập nhật thành công!');
            } else {
                await http.post('/MemberDiscounts', payload);
                message.success('Tạo chương trình thành công!');
            }
            setIsModalVisible(false);
            fetchDiscounts();
        } catch (e) {
            message.error(errMsg(e, 'Không lưu được chương trình.'));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        try {
            await http.delete(`/MemberDiscounts/${id}`);
            message.success('Đã xóa chương trình!');
            fetchDiscounts();
        } catch (e) {
            message.error(errMsg(e, 'Lỗi khi xóa.'));
        }
    };

    const handleToggleStatus = async (id) => {
        try {
            const { data } = await http.put(`/MemberDiscounts/${id}/toggle-status`, {});
            const newIsActive = data.status === 'ACTIVE';
            setDiscounts((prev) => prev.map((item) => (item.id === id ? { ...item, isActive: newIsActive, status: data.status } : item)));
            message.success(`Đã ${newIsActive ? 'kích hoạt' : 'tạm dừng'} chương trình.`);
        } catch (e) {
            message.error(errMsg(e, 'Lỗi khi cập nhật trạng thái.'));
        }
    };

    const renderTierColor = (tier) => {
        switch (tier?.toUpperCase()) {
            case 'DIAMOND': return '#722ed1';
            case 'GOLD': return '#faad14';
            case 'SILVER': return '#8c8c8c';
            case 'VIP': return '#f5222d';
            default: return '#1890ff';
        }
    };

    const columns = [
        { title: '#', key: 'idx', width: 60, align: 'center', render: (_, __, index) => index + 1 },
        { title: 'Tên chương trình', dataIndex: 'name', render: (text) => <Text strong>{text}</Text> },
        { title: 'Hạng thẻ', dataIndex: 'memberTier', render: (text) => <Text strong style={{ color: renderTierColor(text) }}>{text}</Text> },
        { title: 'Giảm ngày thường', dataIndex: 'weekdayDiscountRate', align: 'center', render: (val) => <Text type="success">-{val}%</Text> },
        { title: 'Giảm sinh nhật', dataIndex: 'birthdayDiscountRate', align: 'center', render: (val) => <Text type="danger">-{val}%</Text> },
        { title: 'Tùy chỉnh thêm', dataIndex: 'customization' },
        {
            title: 'Cửa hàng', dataIndex: 'appliedBranchId',
            render: (val) => (val ? (branches.find((b) => b.id === val)?.name || 'Chi nhánh cụ thể') : 'Toàn hệ thống'),
        },
        {
            title: 'Thao tác', key: 'action', align: 'right', width: 140,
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
                <Title level={4} style={{ margin: 0, fontWeight: 500 }}>Giảm giá theo hội viên</Title>
            </div>

            <Row justify="space-between" align="middle" style={{ marginBottom: 20 }}>
                <Col>
                    <Space size="small">
                        <Input placeholder="Tìm kiếm chương trình" prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                            style={{ width: 250 }} value={searchText} onChange={(e) => setSearchText(e.target.value)} allowClear />
                        <Select value={selectedStore} onChange={setSelectedStore} style={{ width: 200 }}>
                            <Option value="all">Tất cả điểm</Option>
                            {branches.map((b) => <Option key={b.id} value={b.id}>{b.name}</Option>)}
                        </Select>
                    </Space>
                </Col>
                <Col>
                    <Button type="primary" style={{ fontWeight: 500 }} onClick={handleAdd}>Tạo chương trình</Button>
                </Col>
            </Row>

            <Table columns={columns} dataSource={discounts} loading={loading} pagination={false} locale={emptyState}
                rowClassName={(r, i) => (i % 2 === 0 ? 'table-row-light' : 'table-row-dark')}
                style={{ borderTop: '1px solid #f0f0f0', borderLeft: '1px solid #f0f0f0', borderRight: '1px solid #f0f0f0' }} />

            <Modal title={editingDiscount ? 'Cập nhật Giảm giá Hội viên' : 'Tạo Giảm giá Hội viên'}
                open={isModalVisible} onOk={handleSave} confirmLoading={saving}
                onCancel={() => setIsModalVisible(false)} okText="Lưu lại" cancelText="Hủy bỏ" width={700} centered>
                <Form form={form} layout="vertical" style={{ marginTop: 24 }}>
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="name" label="Tên chương trình" rules={[{ required: true, message: 'Vui lòng nhập tên!' }]}>
                                <Input placeholder="VD: Ưu đãi Hội viên VIP..." />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="memberTier" label="Hạng thẻ áp dụng" rules={[{ required: true, message: 'Vui lòng chọn hạng thẻ!' }]}>
                                <Select placeholder="-- Chọn hạng thẻ --">
                                    <Option value="Silver">Thành viên Bạc (Silver)</Option>
                                    <Option value="Gold">Thành viên Vàng (Gold)</Option>
                                    <Option value="Diamond">Thành viên Kim Cương (Diamond)</Option>
                                    <Option value="VIP">Thành viên VIP</Option>
                                </Select>
                            </Form.Item>
                        </Col>
                    </Row>

                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="weekdayDiscountRate" label="Mức giảm ngày thường (%)" rules={[{ required: true }]}>
                                <InputNumber style={{ width: '100%' }} min={0} max={100} />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="birthdayDiscountRate" label="Mức giảm tháng sinh nhật (%)" rules={[{ required: true }]}>
                                <InputNumber style={{ width: '100%' }} min={0} max={100} />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="customization" label="Tùy chỉnh thêm (Ghi chú)">
                                <Input placeholder="VD: Tặng thêm topping, Free upsize..." />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="appliedBranchId" label="Phạm vi áp dụng">
                                <Select showSearch optionFilterProp="children">
                                    <Option value="all">Toàn hệ thống</Option>
                                    {branches.map((b) => <Option key={b.id} value={b.id}>{b.name}</Option>)}
                                </Select>
                            </Form.Item>
                        </Col>
                    </Row>

                    <Form.Item name="isActive" label="Trạng thái kích hoạt" valuePropName="checked">
                        <Switch checkedChildren="Đang chạy" unCheckedChildren="Tạm dừng" />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default MemberDiscountList;
