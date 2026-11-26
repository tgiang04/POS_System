/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Typography, Empty, Row, Col, Modal, Form, Switch, Tooltip, Popconfirm, message } from 'antd';
import { SearchOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import http, { errMsg } from '../../api/http';

const { Title, Text } = Typography;
const { Option } = Select;

const ComboList = () => {
    const [searchText, setSearchText] = useState('');
    const [selectedStore, setSelectedStore] = useState('all');
    const [combos, setCombos] = useState([]);
    const [branches, setBranches] = useState([]);
    const [loading, setLoading] = useState(false);

    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingCombo, setEditingCombo] = useState(null);
    const [saving, setSaving] = useState(false);
    const [form] = Form.useForm();

    useEffect(() => {
        http.get('/Branches').then(({ data }) => setBranches(data || [])).catch(() => {});
    }, []);

    useEffect(() => {
        const t = setTimeout(fetchCombos, 400);
        return () => clearTimeout(t);
    }, [searchText, selectedStore]);

    const fetchCombos = async () => {
        setLoading(true);
        try {
            const params = {};
            if (searchText) params.keyword = searchText;
            if (selectedStore !== 'all') params.branchId = selectedStore;
            const { data } = await http.get('/Combos', { params });
            setCombos((data || []).map((item) => ({ ...item, key: item.id })));
        } catch (e) {
            message.error(errMsg(e, 'Không tải được danh sách combo.'));
            setCombos([]);
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = () => {
        setEditingCombo(null);
        form.resetFields();
        form.setFieldsValue({ isActive: true, appliedBranchId: 'all' });
        setIsModalVisible(true);
    };

    const handleEdit = (record) => {
        setEditingCombo(record);
        form.setFieldsValue({
            code: record.code,
            name: record.name,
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
                code: values.code,
                name: values.name,
                appliedBranchId: values.appliedBranchId === 'all' ? null : values.appliedBranchId,
                isActive: values.isActive,
            };
            if (editingCombo) {
                await http.put(`/Combos/${editingCombo.id}`, payload);
                message.success('Cập nhật Combo thành công!');
            } else {
                await http.post('/Combos', payload);
                message.success('Tạo Combo mới thành công!');
            }
            setIsModalVisible(false);
            fetchCombos();
        } catch (e) {
            message.error(errMsg(e, 'Không lưu được Combo.'));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        try {
            await http.delete(`/Combos/${id}`);
            message.success('Đã xóa Combo!');
            fetchCombos();
        } catch (e) {
            message.error(errMsg(e, 'Lỗi khi xóa.'));
        }
    };

    const handleToggleStatus = async (id) => {
        try {
            const { data } = await http.put(`/Combos/${id}/toggle-status`, {});
            const newIsActive = data.status === 'ACTIVE';
            setCombos((prev) => prev.map((item) => (item.id === id ? { ...item, isActive: newIsActive, status: data.status } : item)));
            message.success(`Đã ${newIsActive ? 'kích hoạt' : 'tạm dừng'} Combo.`);
        } catch (e) {
            message.error(errMsg(e, 'Lỗi khi cập nhật trạng thái.'));
        }
    };

    const columns = [
        { title: '#', key: 'idx', width: 60, align: 'center', render: (_, __, index) => index + 1 },
        { title: 'Mã combo', dataIndex: 'code', width: 160 },
        { title: 'Tên combo', dataIndex: 'name', render: (text) => <Text strong>{text}</Text> },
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
                        <Popconfirm title="Xóa Combo này?" onConfirm={() => handleDelete(record.id)} okText="Xóa" cancelText="Hủy" okButtonProps={{ danger: true }}>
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
                <Title level={4} style={{ margin: 0, fontWeight: 500 }}>Combo</Title>
            </div>

            <Row justify="space-between" align="middle" style={{ marginBottom: 20 }}>
                <Col>
                    <Space size="small">
                        <Input placeholder="Tìm kiếm combo" prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                            style={{ width: 250 }} value={searchText} onChange={(e) => setSearchText(e.target.value)} allowClear />
                        <Select value={selectedStore} onChange={setSelectedStore} style={{ width: 200 }}>
                            <Option value="all">Tất cả điểm</Option>
                            {branches.map((b) => <Option key={b.id} value={b.id}>{b.name}</Option>)}
                        </Select>
                    </Space>
                </Col>
                <Col>
                    <Button type="primary" style={{ fontWeight: 500 }} onClick={handleAdd}>Tạo combo</Button>
                </Col>
            </Row>

            <Table columns={columns} dataSource={combos} loading={loading} pagination={false} locale={emptyState}
                rowClassName={(r, i) => (i % 2 === 0 ? 'table-row-light' : 'table-row-dark')}
                style={{ borderTop: '1px solid #f0f0f0', borderLeft: '1px solid #f0f0f0', borderRight: '1px solid #f0f0f0' }} />

            <Modal title={editingCombo ? 'Cập nhật Combo' : 'Tạo Combo mới'}
                open={isModalVisible} onOk={handleSave} confirmLoading={saving}
                onCancel={() => setIsModalVisible(false)} okText="Lưu lại" cancelText="Hủy bỏ" width={640} centered>
                <Form form={form} layout="vertical" style={{ marginTop: 24 }}>
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="code" label="Mã Combo" rules={[{ required: true, message: 'Vui lòng nhập mã!' }]}>
                                <Input placeholder="VD: COMBO_01" disabled={!!editingCombo} />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="name" label="Tên Combo" rules={[{ required: true, message: 'Vui lòng nhập tên!' }]}>
                                <Input placeholder="VD: Combo Sinh Viên, Combo 2 người..." />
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
                                <Switch checkedChildren="Đang bán" unCheckedChildren="Tạm dừng" />
                            </Form.Item>
                        </Col>
                    </Row>
                </Form>
            </Modal>
        </div>
    );
};

export default ComboList;
