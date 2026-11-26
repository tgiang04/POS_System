/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import {
    Table, Button, Input, Space, Row, Col, Typography, Tooltip, Switch,
    Popconfirm, message, Modal, Form, InputNumber, Select
} from 'antd';
import { SearchOutlined, EditOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import http, { errMsg } from '../../api/http';

const { Text } = Typography;

const IngredientList = () => {
    const [items, setItems] = useState([]);
    const [units, setUnits] = useState([]);
    const [loading, setLoading] = useState(false);
    const [keyword, setKeyword] = useState('');

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form] = Form.useForm();

    const [unitModalOpen, setUnitModalOpen] = useState(false);
    const [unitForm] = Form.useForm();

    const loadUnits = async () => {
        try {
            const { data } = await http.get('/Units');
            setUnits(data);
        } catch (e) { /* im lặng */ }
    };

    const loadItems = async () => {
        setLoading(true);
        try {
            const { data } = await http.get('/Ingredients', { params: keyword ? { keyword } : {} });
            setItems(data.map((x) => ({ ...x, key: x.id })));
        } catch (e) {
            message.error(errMsg(e, 'Không tải được danh sách nguyên liệu.'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadUnits(); }, []);
    useEffect(() => {
        const t = setTimeout(loadItems, 400);
        return () => clearTimeout(t);
    }, [keyword]);

    const openCreate = () => {
        setEditing(null);
        form.resetFields();
        form.setFieldsValue({ isActive: true, minQuantity: 0, costPrice: 0 });
        setModalOpen(true);
    };

    const openEdit = (record) => {
        setEditing(record);
        form.setFieldsValue({
            code: record.code,
            name: record.name,
            unitId: record.unitId,
            minQuantity: record.minQuantity,
            costPrice: record.costPrice,
            isActive: record.isActive,
        });
        setModalOpen(true);
    };

    const save = async () => {
        try {
            const v = await form.validateFields();
            if (editing) {
                await http.put(`/Ingredients/${editing.id}`, {
                    name: v.name, unitId: v.unitId, minQuantity: v.minQuantity,
                    costPrice: v.costPrice, isActive: v.isActive,
                });
                message.success('Cập nhật nguyên liệu thành công!');
            } else {
                await http.post('/Ingredients', {
                    code: v.code, name: v.name, unitId: v.unitId, minQuantity: v.minQuantity,
                    costPrice: v.costPrice, isActive: v.isActive,
                });
                message.success('Thêm nguyên liệu thành công!');
            }
            setModalOpen(false);
            loadItems();
        } catch (e) {
            if (e?.errorFields) return; // lỗi validate form
            message.error(errMsg(e));
        }
    };

    const remove = async (id) => {
        try {
            await http.delete(`/Ingredients/${id}`);
            message.success('Đã xóa nguyên liệu.');
            loadItems();
        } catch (e) { message.error(errMsg(e)); }
    };

    const toggle = async (id) => {
        try {
            await http.put(`/Ingredients/${id}/toggle-status`, {});
            loadItems();
        } catch (e) { message.error(errMsg(e)); }
    };

    const createUnit = async () => {
        try {
            const v = await unitForm.validateFields();
            const { data } = await http.post('/Units', { name: v.name });
            message.success('Đã thêm đơn vị.');
            setUnitModalOpen(false);
            unitForm.resetFields();
            await loadUnits();
            form.setFieldsValue({ unitId: data.id });
        } catch (e) {
            if (e?.errorFields) return;
            message.error(errMsg(e));
        }
    };

    const unitName = (id) => units.find((u) => u.id === id)?.name || '';

    const columns = [
        { title: '#', key: 'idx', width: 50, align: 'center', render: (_, __, i) => i + 1 },
        { title: 'Mã', dataIndex: 'code', width: 120 },
        { title: 'Tên nguyên liệu', dataIndex: 'name', render: (t) => <Text strong>{t}</Text> },
        { title: 'Đơn vị', dataIndex: 'unitName', width: 100, render: (t, r) => t || unitName(r.unitId) },
        { title: 'Tồn tối thiểu', dataIndex: 'minQuantity', align: 'right', width: 130 },
        { title: 'Giá vốn', dataIndex: 'costPrice', align: 'right', width: 120, render: (v) => new Intl.NumberFormat('vi-VN').format(v) },
        {
            title: 'Thao tác', key: 'action', align: 'center', width: 150, fixed: 'right',
            render: (r) => (
                <Space>
                    <Switch size="small" checked={r.isActive} onChange={() => toggle(r.id)} />
                    <Tooltip title="Sửa"><Button size="small" type="text" icon={<EditOutlined style={{ color: '#1890ff' }} />} onClick={() => openEdit(r)} /></Tooltip>
                    <Popconfirm title="Xóa nguyên liệu này?" onConfirm={() => remove(r.id)} okText="Xóa" cancelText="Hủy" okButtonProps={{ danger: true }}>
                        <Button size="small" type="text" danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div style={{ padding: 24, background: '#fff', minHeight: '80vh', borderRadius: 8 }}>
            <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
                <Col>
                    <Space size="middle">
                        <Typography.Title level={4} style={{ margin: 0 }}>Nguyên liệu</Typography.Title>
                        <Input placeholder="Tìm theo tên / mã" prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                            style={{ width: 240 }} value={keyword} onChange={(e) => setKeyword(e.target.value)} allowClear />
                    </Space>
                </Col>
                <Col>
                    <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Thêm nguyên liệu</Button>
                </Col>
            </Row>

            <Table columns={columns} dataSource={items} loading={loading}
                pagination={{ pageSize: 15 }} scroll={{ x: 'max-content' }} size="middle" />

            <Modal title={editing ? 'Cập nhật nguyên liệu' : 'Thêm nguyên liệu'} open={modalOpen}
                onOk={save} onCancel={() => setModalOpen(false)} okText="Lưu" cancelText="Hủy" centered>
                <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="code" label="Mã nguyên liệu" rules={[{ required: !editing, message: 'Nhập mã!' }]}>
                                <Input placeholder="VD: NL-SUA" disabled={!!editing} />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="name" label="Tên nguyên liệu" rules={[{ required: true, message: 'Nhập tên!' }]}>
                                <Input placeholder="VD: Sữa tươi" />
                            </Form.Item>
                        </Col>
                    </Row>
                    <Form.Item label="Đơn vị tính" required>
                        <Space.Compact style={{ width: '100%' }}>
                            <Form.Item name="unitId" noStyle rules={[{ required: true, message: 'Chọn đơn vị!' }]}>
                                <Select placeholder="-- Chọn đơn vị --" style={{ width: '100%' }}
                                    options={units.map((u) => ({ value: u.id, label: u.name }))} />
                            </Form.Item>
                            <Button onClick={() => setUnitModalOpen(true)}>+ Đơn vị</Button>
                        </Space.Compact>
                    </Form.Item>
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="minQuantity" label="Tồn tối thiểu (cảnh báo)">
                                <InputNumber style={{ width: '100%' }} min={0} />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="costPrice" label="Giá vốn tham chiếu">
                                <InputNumber style={{ width: '100%' }} min={0}
                                    formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} />
                            </Form.Item>
                        </Col>
                    </Row>
                    <Form.Item name="isActive" label="Trạng thái" valuePropName="checked">
                        <Switch checkedChildren="Đang dùng" unCheckedChildren="Ngừng" />
                    </Form.Item>
                </Form>
            </Modal>

            <Modal title="Thêm đơn vị tính" open={unitModalOpen} onOk={createUnit}
                onCancel={() => setUnitModalOpen(false)} okText="Thêm" cancelText="Hủy" centered width={360}>
                <Form form={unitForm} layout="vertical">
                    <Form.Item name="name" label="Tên đơn vị" rules={[{ required: true, message: 'Nhập tên đơn vị!' }]}>
                        <Input placeholder="VD: ml, g, cái, kg..." />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default IngredientList;
