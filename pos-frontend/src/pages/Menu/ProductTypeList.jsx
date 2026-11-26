/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable react-hooks/immutability */
/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { Table, Button, Input, Space, Typography, Tooltip, Switch, Popconfirm, message, Modal, Form } from 'antd';
import { SearchOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import axios from 'axios';

const { Title, Text } = Typography;

// ĐỔI LẠI PORT CHO ĐÚNG VỚI BACKEND CỦA BẠN
const API_BASE_URL = 'https://localhost:7136/api';

const ProductTypeList = () => {
    // STATE LƯU TRỮ
    const [searchText, setSearchText] = useState('');
    const [types, setTypes] = useState([]);
    const [loading, setLoading] = useState(false);

    // STATE HỘP THOẠI (MODAL)
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingType, setEditingType] = useState(null);
    const [form] = Form.useForm();

    // 1. TỰ ĐỘNG GỌI API KHI TÌM KIẾM
    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            fetchTypes();
        }, 500);

        return () => clearTimeout(delayDebounceFn);
    }, [searchText]);

    const fetchTypes = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const config = {
                headers: { Authorization: `Bearer ${token}` },
                params: searchText ? { keyword: searchText } : {}
            };

            // Tên API dự kiến: /ProductTypes
            const response = await axios.get(`${API_BASE_URL}/ProductTypes`, config);

            const formattedData = response.data.map(item => ({
                ...item,
                key: item.id
            }));

            setTypes(formattedData);
        } catch (error) {
            console.error("Lỗi khi tải loại món:", error);
            // DỮ LIỆU GIẢ LẬP THEO ĐÚNG ẢNH CỦA BẠN (DÙNG KHI API LỖI/CHƯA CÓ)
            setTypes([
                { id: 1, key: 1, code: 'DA', name: 'Đồ ăn', isActive: true, status: 'ACTIVE' },
                { id: 2, key: 2, code: 'DU', name: 'Đồ uống', isActive: true, status: 'ACTIVE' },
                { id: 3, key: 3, code: 'ITEM_CLASS-YX5E', name: 'PetShop', isActive: true, status: 'ACTIVE' },
                { id: 4, key: 4, code: 'ITEM_CLASS-S310', name: 'Custom', isActive: true, status: 'ACTIVE' },
            ]);
        } finally {
            setLoading(false);
        }
    };

    // 2. MỞ MODAL THÊM / SỬA
    const handleAdd = () => {
        setEditingType(null);
        form.resetFields();
        form.setFieldsValue({ isActive: true });
        setIsModalVisible(true);
    };

    const handleEdit = (record) => {
        setEditingType(record);
        form.setFieldsValue({
            code: record.code,
            name: record.name,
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
                isActive: values.isActive
            };

            if (editingType) {
                await axios.put(`${API_BASE_URL}/ProductTypes/${editingType.id}`, payload, config);
                message.success('Cập nhật loại món thành công!');
            } else {
                await axios.post(`${API_BASE_URL}/ProductTypes`, payload, config);
                message.success('Tạo loại món mới thành công!');
            }

            setIsModalVisible(false);
            fetchTypes();
        } catch (error) {
            if (error.response) message.error(error.response.data.message || 'Có lỗi xảy ra!');
            else message.success('Giao diện đã ghi nhận thao tác (API chưa sẵn sàng).');
            setIsModalVisible(false);
        }
    };

    // 4. XÓA LOẠI MÓN
    const handleDelete = async (id) => {
        try {
            const token = localStorage.getItem('token');
            const config = { headers: { Authorization: `Bearer ${token}` } };

            await axios.delete(`${API_BASE_URL}/ProductTypes/${id}`, config);
            message.success('Đã xóa loại món!');
            fetchTypes();
        } catch (error) {
            message.error('Lỗi khi xóa! Có thể loại món này đang được sử dụng.');
        }
    };

    // 5. ĐẢO TRẠNG THÁI ACTIVE
    const handleToggleStatus = async (id, currentIsActive) => {
        try {
            const token = localStorage.getItem('token');
            const config = { headers: { Authorization: `Bearer ${token}` } };

            const response = await axios.put(`${API_BASE_URL}/ProductTypes/${id}/toggle-status`, {}, config);
            const newStatus = response.data.status;
            const newIsActive = newStatus === 'ACTIVE';

            const updatedItems = types.map(item =>
                item.id === id ? { ...item, isActive: newIsActive, status: newStatus } : item
            );
            setTypes(updatedItems);
            message.success(`Đã ${newIsActive ? 'kích hoạt' : 'vô hiệu hóa'} loại món.`);
        } catch (error) {
            // MÔ PHỎNG UI KHI CHƯA CÓ API
            message.error('Chưa kết nối API. Hiển thị UI giả lập!');
            const updatedItems = types.map(item =>
                item.id === id ? { ...item, isActive: !currentIsActive, status: !currentIsActive ? 'ACTIVE' : 'INACTIVE' } : item
            );
            setTypes(updatedItems);
        }
    };

    // CẤU HÌNH CỘT
    const columns = [
        { title: '#', dataIndex: 'id', key: 'id', width: 80, align: 'center', render: (_, __, index) => index + 1 },
        { title: 'Mã loại món', dataIndex: 'code', key: 'code', width: 250 },
        { title: 'Tên loại món', dataIndex: 'name', key: 'name', render: (text) => <Text strong style={{ color: '#595959' }}>{text}</Text> },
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
                    <Tooltip title="Xóa loại món">
                        <Popconfirm
                            title="Xóa loại món này?"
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

            {/* TIÊU ĐỀ & TÌM KIẾM THEO ĐÚNG HÌNH */}
            <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Space size="middle">
                    {/* Bọc "Loại món" bằng div với chiều rộng cố định để ô tìm kiếm không nhảy */}
                    <div style={{ width: 150 }}>
                        <Title level={4} style={{ margin: 0 }}>Loại món</Title>
                    </div>
                    <Input
                        placeholder="Tìm kiếm loại món"
                        prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                        style={{ width: 250 }}
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        allowClear
                    />
                </Space>
                <Button type="primary" style={{ fontWeight: 500 }} onClick={handleAdd}>
                    Tạo loại món
                </Button>
            </div>

            <Table
                columns={columns}
                dataSource={types}
                loading={loading}
                pagination={{ pageSize: 15 }}
                rowClassName={(record, index) => index % 2 === 0 ? 'table-row-light' : 'table-row-dark'}
                style={{ borderTop: '1px solid #f0f0f0' }}
            />

            {/* MODAL THÊM / SỬA */}
            <Modal
                title={editingType ? "Cập nhật Loại món" : "Thêm Loại món mới"}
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
                        label="Mã loại món"
                        rules={[
                            { required: true, message: 'Vui lòng nhập mã!' },
                            { pattern: /^[A-Z0-9_-]+$/, message: 'Mã chỉ chứa chữ IN HOA, số, gạch ngang và gạch dưới' }
                        ]}
                    >
                        <Input placeholder="VD: DA, DU, ITEM_CLASS..." disabled={!!editingType} />
                    </Form.Item>

                    <Form.Item
                        name="name"
                        label="Tên loại món"
                        rules={[{ required: true, message: 'Vui lòng nhập tên!' }]}
                    >
                        <Input placeholder="VD: Đồ ăn, Đồ uống, Khác..." />
                    </Form.Item>

                    {/* Dùng Switch trong Form cho đẹp thay vì Dropdown */}
                    <Form.Item name="isActive" label="Trạng thái" valuePropName="checked">
                        <Switch checkedChildren="Kích hoạt" unCheckedChildren="Ẩn" />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default ProductTypeList;