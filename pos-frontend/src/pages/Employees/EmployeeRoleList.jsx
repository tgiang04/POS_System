/* eslint-disable react-hooks/immutability */
/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Typography, Modal, Form, Switch, Tooltip, Popconfirm, message } from 'antd';
import { EditOutlined, DeleteOutlined } from '@ant-design/icons';
import axios from 'axios';

const { Title, Text } = Typography;
const { Option } = Select;

const API_BASE_URL = 'https://localhost:7136/api';

const EmployeeRoleList = () => {
    const [roles, setRoles] = useState([]);
    const [loading, setLoading] = useState(false);

    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingRole, setEditingRole] = useState(null);
    const [form] = Form.useForm();

    useEffect(() => {
        fetchRoles();
    }, []);

    const fetchRoles = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const config = { headers: { Authorization: `Bearer ${token}` } };

            const response = await axios.get(`${API_BASE_URL}/EmployeeRoles`, config);
            const formattedData = response.data.map(item => ({ ...item, key: item.id }));
            setRoles(formattedData);
        } catch (error) {
            console.warn("Chưa kết nối API EmployeeRoles, hiển thị Mock Data.");
            setRoles([
                { id: 1, key: 1, name: 'Owner', description: 'Owner có toàn quyền với hệ thống', loginScope: 'BOTH', isActive: true, status: 'ACTIVE' },
                { id: 2, key: 2, name: 'Kế toán', description: 'Kế toán được quyền xem báo cáo, thu chi', loginScope: 'WEB_ADMIN', isActive: true, status: 'ACTIVE' },
                { id: 3, key: 3, name: 'Thu ngân', description: 'Thu ngân được quyền bán hàng, mở và chốt ca', loginScope: 'POS', isActive: true, status: 'ACTIVE' },
            ]);
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = () => {
        setEditingRole(null);
        form.resetFields();
        form.setFieldsValue({ isActive: true, loginScope: 'POS' });
        setIsModalVisible(true);
    };

    const handleEdit = (record) => {
        setEditingRole(record);
        form.setFieldsValue({
            name: record.name,
            description: record.description,
            loginScope: record.loginScope,
            isActive: record.isActive
        });
        setIsModalVisible(true);
    };

    const handleSave = async () => {
        try {
            const values = await form.validateFields();
            const token = localStorage.getItem('token');
            const config = { headers: { Authorization: `Bearer ${token}` } };

            const payload = {
                name: values.name,
                description: values.description,
                loginScope: values.loginScope,
                isActive: values.isActive
            };

            if (editingRole) {
                await axios.put(`${API_BASE_URL}/EmployeeRoles/${editingRole.id}`, payload, config);
                message.success('Cập nhật chức vụ thành công!');
            } else {
                await axios.post(`${API_BASE_URL}/EmployeeRoles`, payload, config);
                message.success('Tạo chức vụ mới thành công!');
            }

            setIsModalVisible(false);
            fetchRoles();
        } catch (error) {
            if (error.response) message.error(error.response.data.message || 'Có lỗi xảy ra!');
            else message.success('Giao diện Form hoạt động tốt! (Đang chờ Backend).');
            setIsModalVisible(false);
        }
    };

    const handleDelete = async (id) => {
        try {
            const token = localStorage.getItem('token');
            const config = { headers: { Authorization: `Bearer ${token}` } };
            await axios.delete(`${API_BASE_URL}/EmployeeRoles/${id}`, config);
            message.success('Đã xóa chức vụ!');
            fetchRoles();
        } catch (error) {
            message.error('Lỗi khi xóa. Chức vụ này có thể đang gắn với nhân viên.');
        }
    };

    const handleToggleStatus = async (id) => {
        try {
            const token = localStorage.getItem('token');
            const config = { headers: { Authorization: `Bearer ${token}` } };

            const response = await axios.put(`${API_BASE_URL}/EmployeeRoles/${id}/toggle-status`, {}, config);
            const newStatus = response.data.status;
            const newIsActive = newStatus === 'ACTIVE';

            const updatedItems = roles.map(item =>
                item.id === id ? { ...item, isActive: newIsActive, status: newStatus } : item
            );
            setRoles(updatedItems);
            message.success(`Đã ${newIsActive ? 'kích hoạt' : 'tạm dừng'} chức vụ.`);
        } catch (error) {
            message.error('Lỗi khi cập nhật trạng thái.');
        }
    };

    const formatScope = (scope) => {
        switch (scope) {
            case 'POS': return 'POS_CLIENT (Chỉ thu ngân)';
            case 'WEB_ADMIN': return 'POS_CMS (Chỉ quản trị web)';
            case 'BOTH': return 'POS_CMS, POS_CLIENT (Toàn quyền)';
            default: return scope;
        }
    };

    const columns = [
        { title: '#', dataIndex: 'id', key: 'id', width: 60, align: 'center', render: (_, __, index) => index + 1 },
        { title: 'Tên chức vụ', dataIndex: 'name', key: 'name', width: 200, render: (text) => <Text strong>{text}</Text> },
        { title: 'Mô tả', dataIndex: 'description', key: 'description' },
        { title: 'Phạm vi đăng nhập', dataIndex: 'loginScope', key: 'loginScope', width: 250, render: (val) => formatScope(val) },
        {
            title: 'Thao tác',
            key: 'action',
            align: 'right',
            width: 140,
            render: (record) => (
                <Space size="middle">
                    <Switch
                        size="small"
                        checked={record.isActive}
                        onChange={() => handleToggleStatus(record.id)}
                        style={{ background: record.isActive ? '#52c41a' : '#fff', border: record.isActive ? 'none' : '1px solid #ff4d4f' }}
                    />
                    <Tooltip title="Chỉnh sửa">
                        <Button size="small" type="text" icon={<EditOutlined style={{ color: '#1890ff' }} />} onClick={() => handleEdit(record)} />
                    </Tooltip>
                    <Tooltip title="Xóa">
                        <Popconfirm
                            title="Xóa chức vụ này?"
                            onConfirm={() => handleDelete(record.id)}
                            okText="Xóa"
                            cancelText="Hủy"
                            okButtonProps={{ danger: true }}
                        >
                            <Button size="small" type="text" danger icon={<DeleteOutlined />} />
                        </Popconfirm>
                    </Tooltip>
                </Space>
            )
        }
    ];

    return (
        <div style={{ padding: 24, background: '#fff', minHeight: '80vh', borderRadius: 8 }}>

            <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Title level={4} style={{ margin: 0, fontWeight: 500 }}>Danh sách chức vụ</Title>
                <Button type="primary" style={{ fontWeight: 500 }} onClick={handleAdd}>
                    Tạo chức vụ mới
                </Button>
            </div>

            <Table
                columns={columns}
                dataSource={roles}
                loading={loading}
                pagination={false}
                rowClassName={(record, index) => index % 2 === 0 ? 'table-row-light' : 'table-row-dark'}
                style={{ borderTop: '1px solid #f0f0f0', borderLeft: '1px solid #f0f0f0', borderRight: '1px solid #f0f0f0' }}
            />

            <Modal
                title={editingRole ? "Cập nhật Chức vụ" : "Tạo Chức vụ mới"}
                open={isModalVisible}
                onOk={handleSave}
                onCancel={() => setIsModalVisible(false)}
                okText="Lưu lại"
                cancelText="Hủy bỏ"
                centered
            >
                <Form form={form} layout="vertical" style={{ marginTop: 24 }}>
                    <Form.Item name="name" label="Tên chức vụ" rules={[{ required: true, message: 'Vui lòng nhập tên chức vụ!' }]}>
                        <Input placeholder="VD: Kế toán, Thu ngân, Pha chế..." />
                    </Form.Item>

                    <Form.Item name="description" label="Mô tả quyền hạn">
                        <Input.TextArea rows={3} placeholder="Mô tả ngắn gọn về nhiệm vụ của chức vụ này..." />
                    </Form.Item>

                    <Form.Item name="loginScope" label="Phạm vi đăng nhập" rules={[{ required: true, message: 'Vui lòng chọn phạm vi!' }]}>
                        <Select>
                            <Option value="POS">POS_CLIENT (Chỉ đăng nhập máy thu ngân)</Option>
                            <Option value="WEB_ADMIN">POS_CMS (Chỉ đăng nhập quản trị web)</Option>
                            <Option value="BOTH">POS_CMS, POS_CLIENT (Toàn quyền)</Option>
                        </Select>
                    </Form.Item>

                    <Form.Item name="isActive" label="Trạng thái kích hoạt" valuePropName="checked">
                        <Switch checkedChildren="Đang hoạt động" unCheckedChildren="Đã khóa" />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default EmployeeRoleList;