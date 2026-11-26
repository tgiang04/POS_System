/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import {
    Table, Button, Space, Row, Col, Typography, Tag, message, Modal, Form,
    Input, InputNumber, Switch, Popconfirm
} from 'antd';
import { PlusOutlined, ReloadOutlined, EditOutlined, DeleteOutlined, SearchOutlined } from '@ant-design/icons';
import http, { errMsg } from '../../api/http';

const { Title, Text } = Typography;

const BankList = () => {
    const [banks, setBanks] = useState([]);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [form] = Form.useForm();

    const load = async () => {
        setLoading(true);
        try {
            const { data } = await http.get('/Banks');
            setBanks(data.map((b) => ({ ...b, key: b.id })));
        } catch (e) {
            message.error(errMsg(e, 'Không tải được danh mục ngân hàng.'));
        } finally { setLoading(false); }
    };

    useEffect(() => { load(); }, []);

    const openCreate = () => {
        setEditing(null);
        form.resetFields();
        form.setFieldsValue({ isActive: true, sortOrder: (banks.at(-1)?.sortOrder || 0) + 1 });
        setModalOpen(true);
    };

    const openEdit = (b) => {
        setEditing(b);
        form.setFieldsValue({ bin: b.bin, shortName: b.shortName, name: b.name, isActive: b.isActive, sortOrder: b.sortOrder });
        setModalOpen(true);
    };

    const submit = async () => {
        let v;
        try { v = await form.validateFields(); }
        catch { return; }
        setSaving(true);
        try {
            if (editing) await http.put(`/Banks/${editing.id}`, v);
            else await http.post('/Banks', v);
            message.success(editing ? 'Đã cập nhật ngân hàng.' : 'Đã thêm ngân hàng.');
            setModalOpen(false);
            load();
        } catch (e) {
            message.error(errMsg(e, 'Không lưu được.'));
        } finally { setSaving(false); }
    };

    const toggle = async (b) => {
        try {
            const { data } = await http.put(`/Banks/${b.id}/toggle-status`);
            setBanks((prev) => prev.map((x) => (x.id === b.id ? { ...x, isActive: data.isActive } : x)));
        } catch (e) { message.error(errMsg(e)); }
    };

    const remove = async (b) => {
        try {
            await http.delete(`/Banks/${b.id}`);
            message.success('Đã xoá khỏi danh mục.');
            load();
        } catch (e) { message.error(errMsg(e)); }
    };

    const filtered = banks.filter((b) => {
        const k = search.trim().toLowerCase();
        return !k || b.name.toLowerCase().includes(k) || b.shortName.toLowerCase().includes(k) || b.bin.includes(k);
    });

    const columns = [
        { title: 'Thứ tự', dataIndex: 'sortOrder', width: 80, align: 'center' },
        { title: 'Mã BIN', dataIndex: 'bin', width: 110, render: (t) => <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{t}</span> },
        { title: 'Viết tắt', dataIndex: 'shortName', width: 140, render: (t) => <Text strong>{t}</Text> },
        { title: 'Tên ngân hàng', dataIndex: 'name' },
        {
            title: 'Hiển thị', dataIndex: 'isActive', width: 110, align: 'center',
            render: (v, r) => <Switch checked={v} onChange={() => toggle(r)} />,
        },
        {
            title: 'Thao tác', key: 'act', width: 150, align: 'center', fixed: 'right',
            render: (r) => (
                <Space size={0}>
                    <Button size="small" type="text" icon={<EditOutlined />} onClick={() => openEdit(r)}>Sửa</Button>
                    <Popconfirm title="Xoá ngân hàng khỏi danh mục?" description="Đang được chi nhánh dùng thì hãy Tắt hiển thị thay vì xoá."
                        onConfirm={() => remove(r)} okText="Xoá" cancelText="Đóng" okButtonProps={{ danger: true }}>
                        <Button size="small" type="text" danger icon={<DeleteOutlined />}>Xoá</Button>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div style={{ padding: 24, background: '#fff', minHeight: '80vh', borderRadius: 8 }}>
            <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
                <Col>
                    <Title level={4} style={{ margin: 0 }}>Danh mục ngân hàng</Title>
                    <Text type="secondary">Danh sách ngân hàng + mã BIN dùng cho trang Cấu hình thanh toán QR.</Text>
                </Col>
                <Col>
                    <Space>
                        <Input allowClear placeholder="Tìm tên / viết tắt / BIN" prefix={<SearchOutlined />}
                            style={{ width: 240 }} value={search} onChange={(e) => setSearch(e.target.value)} />
                        <Button icon={<ReloadOutlined />} onClick={load}>Làm mới</Button>
                        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Thêm ngân hàng</Button>
                    </Space>
                </Col>
            </Row>

            <Table columns={columns} dataSource={filtered} loading={loading}
                pagination={{ pageSize: 20 }} scroll={{ x: 'max-content' }} size="middle" />

            <Modal open={modalOpen} onCancel={() => setModalOpen(false)} onOk={submit} confirmLoading={saving}
                title={editing ? `Sửa ngân hàng — ${editing.shortName}` : 'Thêm ngân hàng'}
                okText="Lưu" cancelText="Huỷ" mask={{ closable: false }}>
                <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
                    <Form.Item name="bin" label="Mã BIN (6 chữ số của NAPAS)"
                        rules={[{ required: true, message: 'Nhập mã BIN' }, { pattern: /^\d{6}$/, message: 'Đúng 6 chữ số' }]}
                        tooltip="Mã định danh ngân hàng theo chuẩn NAPAS, dùng để tạo mã VietQR. VD Vietcombank = 970436.">
                        <Input placeholder="VD: 970436" maxLength={6} />
                    </Form.Item>
                    <Form.Item name="shortName" label="Tên viết tắt" rules={[{ required: true, message: 'Nhập tên viết tắt' }]}>
                        <Input placeholder="VD: VCB" />
                    </Form.Item>
                    <Form.Item name="name" label="Tên ngân hàng" rules={[{ required: true, message: 'Nhập tên ngân hàng' }]}>
                        <Input placeholder="VD: Vietcombank - NH TMCP Ngoại thương Việt Nam" />
                    </Form.Item>
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="sortOrder" label="Thứ tự hiển thị" tooltip="Số nhỏ hiện lên trước trong danh sách chọn.">
                                <InputNumber min={0} style={{ width: '100%' }} />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="isActive" label="Hiển thị trong danh sách chọn" valuePropName="checked">
                                <Switch />
                            </Form.Item>
                        </Col>
                    </Row>
                </Form>
            </Modal>
        </div>
    );
};

export default BankList;
