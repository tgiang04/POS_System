/* eslint-disable react-hooks/immutability */
/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { Table, Button, Input, Space, Typography, Tooltip, Switch, Popconfirm, message, Modal, Form } from 'antd';
import { SearchOutlined, EditOutlined, DeleteOutlined, CopyOutlined } from '@ant-design/icons';
import axios from 'axios';

const { Title, Text } = Typography;

const API_BASE_URL = 'https://localhost:7136/api';

const CustomizationList = () => {
    // STATE LƯU TRỮ DỮ LIỆU
    const [searchText, setSearchText] = useState('');
    const [customizations, setCustomizations] = useState([]);
    const [loading, setLoading] = useState(false);

    // STATE CHO MODAL THÊM / SỬA
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingCustomization, setEditingCustomization] = useState(null);
    const [form] = Form.useForm();

    // 1. GỌI API KHI TÌM KIẾM (DEBOUNCE 500ms)
    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            fetchCustomizations();
        }, 500);

        return () => clearTimeout(delayDebounceFn);
    }, [searchText]);

    const fetchCustomizations = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const config = {
                headers: { Authorization: `Bearer ${token}` },
                params: searchText ? { keyword: searchText } : {}
            };

            // Tên API dự kiến: /Customizations
            const response = await axios.get(`${API_BASE_URL}/Customizations`, config);

            const formattedData = response.data.map(item => ({
                ...item,
                key: item.id
            }));

            setCustomizations(formattedData);
        } catch (error) {
            console.error("Lỗi khi tải Customization:", error);
            // MOCK DATA: Lấy chính xác dữ liệu từ ảnh image_c5c002.png của bạn
            setCustomizations([
                { id: 1, key: 1, name: 'Canin', isActive: true, status: 'ACTIVE' },
                { id: 2, key: 2, name: 'Catsrang', isActive: true, status: 'ACTIVE' },
                { id: 3, key: 3, name: 'Trà Sữa', isActive: true, status: 'ACTIVE' },
                { id: 4, key: 4, name: 'cỏ mèo', isActive: true, status: 'ACTIVE' },
                { id: 5, key: 5, name: 'Cat\'s eye', isActive: true, status: 'ACTIVE' },
                { id: 6, key: 6, name: 'Hạt Nutri', isActive: true, status: 'ACTIVE' },
                { id: 7, key: 7, name: 'Cát mèo', isActive: true, status: 'ACTIVE' },
                { id: 8, key: 8, name: 'SÚP NUTRI', isActive: true, status: 'ACTIVE' },
            ]);
        } finally {
            setLoading(false);
        }
    };

    // 2. MỞ MODAL THÊM / SỬA
    const handleAdd = () => {
        setEditingCustomization(null);
        form.resetFields();
        form.setFieldsValue({ isActive: true });
        setIsModalVisible(true);
    };

    const handleEdit = (record) => {
        setEditingCustomization(record);
        form.setFieldsValue({
            code: record.code,   
            name: record.name,
            price: record.price, 
            isActive: record.isActive
        });
        setIsModalVisible(true);
    };

    // 3. LƯU DỮ LIỆU
    const handleSave = async () => {
        try {
            const values = await form.validateFields();
            const token = localStorage.getItem('token');
            const config = { headers: { Authorization: `Bearer ${token}` } };

            const payload = {
                code: values.code,   
                name: values.name,
                price: values.price || 0, 
                isActive: values.isActive
            };

            if (editingCustomization) {
                await axios.put(`${API_BASE_URL}/Customizations/${editingCustomization.id}`, payload, config);
                message.success('Cập nhật Customization thành công!');
            } else {
                await axios.post(`${API_BASE_URL}/Customizations`, payload, config);
                message.success('Tạo Customization mới thành công!');
            }

            setIsModalVisible(false);
            fetchCustomizations();
        } catch (error) {
            if (error.response) message.error(error.response.data.message || 'Có lỗi xảy ra!');
            else message.success('Giao diện đã ghi nhận thao tác (API chưa sẵn sàng).');
            setIsModalVisible(false);
        }
    };

    // 4. XÓA CUSTOMIZATION
    const handleDelete = async (id) => {
        try {
            const token = localStorage.getItem('token');
            const config = { headers: { Authorization: `Bearer ${token}` } };

            await axios.delete(`${API_BASE_URL}/Customizations/${id}`, config);
            message.success('Đã xóa Customization!');
            fetchCustomizations();
        } catch (error) {
            message.error('Lỗi khi xóa! Có thể Customization này đang được gắn vào món ăn.');
        }
    };

    // 5. ĐẢO TRẠNG THÁI ACTIVE
    const handleToggleStatus = async (id, currentIsActive) => {
        try {
            const token = localStorage.getItem('token');
            const config = { headers: { Authorization: `Bearer ${token}` } };

            const response = await axios.put(`${API_BASE_URL}/Customizations/${id}/toggle-status`, {}, config);
            const newStatus = response.data.status;
            const newIsActive = newStatus === 'ACTIVE';

            const updatedItems = customizations.map(item =>
                item.id === id ? { ...item, isActive: newIsActive, status: newStatus } : item
            );
            setCustomizations(updatedItems);
            message.success(`Đã ${newIsActive ? 'kích hoạt' : 'vô hiệu hóa'} Customization.`);
        } catch (error) {
            message.error('Chưa kết nối API. Hiển thị UI giả lập!');
            const updatedItems = customizations.map(item =>
                item.id === id ? { ...item, isActive: !currentIsActive, status: !currentIsActive ? 'ACTIVE' : 'INACTIVE' } : item
            );
            setCustomizations(updatedItems);
        }
    };

    // CẤU HÌNH CỘT BẢNG
    const columns = [
        { title: '#', dataIndex: 'id', key: 'id', width: 80, align: 'center', render: (_, __, index) => index + 1 },
        { title: 'Tên customization', dataIndex: 'name', key: 'name', render: (text) => <Text strong style={{ color: '#595959' }}>{text}</Text> },
        {
            title: 'Sao chép',
            key: 'copy',
            align: 'center',
            width: 100,
            render: () => (
                <Tooltip title="Sao chép Customization này">
                    <Button type="text" icon={<CopyOutlined style={{ color: '#8c8c8c' }} />} />
                </Tooltip>
            )
        },
        {
            title: 'Thao tác',
            key: 'action',
            align: 'right',
            width: 150,
            render: (record) => (
                <Space size="middle">
                    <Switch
                        size="small"
                        checked={record.isActive}
                        onChange={() => handleToggleStatus(record.id, record.isActive)}
                        checkedChildren="Active"
                        unCheckedChildren="Deactive"
                        style={{
                            background: record.isActive ? '#52c41a' : '#fff',
                            border: record.isActive ? 'none' : '1px solid #ff4d4f',
                        }}
                        className={!record.isActive ? 'switch-deactive-text-red' : ''}
                    />
                    <Tooltip title="Chỉnh sửa">
                        <Button size="small" type="text" icon={<EditOutlined style={{ color: '#1890ff' }} />} onClick={() => handleEdit(record)} />
                    </Tooltip>
                    <Tooltip title="Xóa">
                        <Popconfirm
                            title="Xóa Customization này?"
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

    const switchStyles = `
        .switch-deactive-text-red .ant-switch-inner {
            color: #ff4d4f !important;
        }
    `;

    return (
        <div style={{ padding: 24, background: '#fff', minHeight: '80vh', borderRadius: 8 }}>
            <style>{switchStyles}</style>

            {/* THANH CÔNG CỤ TÌM KIẾM VÀ TẠO MỚI */}
            <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Space size="middle">
                    <div style={{ width: 160 }}>
                        <Title level={4} style={{ margin: 0 }}>Customization</Title>
                    </div>
                    <Input
                        placeholder="Tìm kiếm customization"
                        prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                        style={{ width: 300 }}
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        allowClear
                    />
                </Space>
                <Space>
                    <Button>Tiện ích ▾</Button>
                    <Button type="primary" style={{ fontWeight: 500 }} onClick={handleAdd}>
                        Tạo customization
                    </Button>
                </Space>
            </div>

            {/* BẢNG DỮ LIỆU */}
            <Table
                columns={columns}
                dataSource={customizations}
                loading={loading}
                pagination={{ pageSize: 15 }}
                rowClassName={(record, index) => index % 2 === 0 ? 'table-row-light' : 'table-row-dark'}
                style={{ borderTop: '1px solid #f0f0f0' }}
            />

            {/* MODAL THÊM / SỬA */}
            <Modal
                title={editingCustomization ? "Cập nhật Customization" : "Thêm Customization mới"}
                open={isModalVisible}
                onOk={handleSave}
                onCancel={() => setIsModalVisible(false)}
                okText="Lưu lại"
                cancelText="Hủy bỏ"
                centered
            >
                <Form form={form} layout="vertical" style={{ marginTop: 24 }}>
                    <Form.Item
                        name="code"
                        label="Mã Customization"
                        rules={[{ required: true, message: 'Vui lòng nhập mã!' }]}
                    >
                        <Input placeholder="VD: TOPPING_01, SIZE_L..." disabled={!!editingCustomization} />
                    </Form.Item>

                    <Form.Item
                        name="name"
                        label="Tên Customization"
                        rules={[{ required: true, message: 'Vui lòng nhập tên Customization!' }]}
                    >
                        <Input placeholder="VD: Trân châu trắng, Thêm đá, Size L..." />
                    </Form.Item>

                    <Form.Item
                        name="price"
                        label="Giá cộng thêm (VNĐ)"
                    >
                        <Input type="number" placeholder="VD: 5000" />
                    </Form.Item>

                    <Form.Item name="isActive" label="Trạng thái" valuePropName="checked">
                        <Switch checkedChildren="Kích hoạt" unCheckedChildren="Ẩn" />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default CustomizationList;