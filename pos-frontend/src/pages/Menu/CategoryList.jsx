/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable react-hooks/immutability */
/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Row, Col, Typography, Tooltip, Switch, Popconfirm, message, Modal, Form } from 'antd';
import { SearchOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import axios from 'axios';

const { Title, Text } = Typography;
const { Option } = Select;

const API_BASE_URL = 'https://localhost:7136/api';

const CategoryList = () => {
    // STATE LƯU TRỮ
    const [searchText, setSearchText] = useState('');
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);

    // STATE CHO MODAL THÊM / SỬA
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);
    const [form] = Form.useForm();

    // 1. TỰ ĐỘNG GỌI API KHI TÌM KIẾM
    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            fetchCategories();
        }, 500); // Đợi 500ms sau khi ngừng gõ

        return () => clearTimeout(delayDebounceFn);
    }, [searchText]);

    const fetchCategories = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const config = {
                headers: { Authorization: `Bearer ${token}` },
                params: searchText ? { keyword: searchText } : {}
            };

            // Gọi đến API Categories
            const response = await axios.get(`${API_BASE_URL}/Categories`, config);

            const formattedData = response.data.map(item => ({
                ...item,
                key: item.id
            }));

            setCategories(formattedData);
        } catch (error) {
            console.error("Lỗi khi tải nhóm món:", error);
            // Tạm thời hiển thị mảng rỗng nếu Backend chưa có CategoriesController
            setCategories([]);
        } finally {
            setLoading(false);
        }
    };

    // 2. MỞ MODAL THÊM / SỬA
    const handleAdd = () => {
        setEditingCategory(null);
        form.resetFields();
        form.setFieldsValue({ isActive: true });
        setIsModalVisible(true);
    };

    const handleEdit = (record) => {
        setEditingCategory(record);
        form.setFieldsValue({
            code: record.code,
            name: record.name,
            isActive: record.isActive
        });
        setIsModalVisible(true);
    };

    // 3. LƯU DỮ LIỆU (POST / PUT)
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

            if (editingCategory) {
                await axios.put(`${API_BASE_URL}/Categories/${editingCategory.id}`, payload, config);
                message.success('Cập nhật nhóm món thành công!');
            } else {
                await axios.post(`${API_BASE_URL}/Categories`, payload, config);
                message.success('Tạo nhóm món mới thành công!');
            }

            setIsModalVisible(false);
            fetchCategories(); // Refresh lại bảng
        } catch (error) {
            if (error.response) message.error(error.response.data.message || 'Có lỗi xảy ra!');
        }
    };

    // 4. XÓA NHÓM MÓN
    const handleDelete = async (id) => {
        try {
            const token = localStorage.getItem('token');
            const config = { headers: { Authorization: `Bearer ${token}` } };

            await axios.delete(`${API_BASE_URL}/Categories/${id}`, config);
            message.success('Đã xóa nhóm món!');
            fetchCategories();
        } catch (error) {
            message.error('Lỗi khi xóa! Có thể nhóm này đang chứa Sản phẩm.');
        }
    };

    // 5. CẬP NHẬT TRẠNG THÁI ACTIVE / INACTIVE
    const handleToggleStatus = async (id, currentIsActive) => {
        try {
            const token = localStorage.getItem('token');
            const config = { headers: { Authorization: `Bearer ${token}` } };

            const response = await axios.put(`${API_BASE_URL}/Categories/${id}/toggle-status`, {}, config);
            const newStatus = response.data.status;
            const newIsActive = newStatus === 'ACTIVE';

            const updatedItems = categories.map(item =>
                item.id === id ? { ...item, isActive: newIsActive, status: newStatus } : item
            );
            setCategories(updatedItems);
            message.success(`Đã ${newIsActive ? 'kích hoạt' : 'vô hiệu hóa'} nhóm món.`);
        } catch (error) {
            message.error('Lỗi khi cập nhật trạng thái.');
        }
    };

    // CẤU HÌNH CỘT BẢNG
    const columns = [
        { title: '#', dataIndex: 'id', key: 'id', width: 60, align: 'center', render: (_, __, index) => index + 1 },
        { title: 'Mã nhóm', dataIndex: 'code', key: 'code', width: 250 },
        { title: 'Tên nhóm', dataIndex: 'name', key: 'name', render: (text) => <Text strong style={{ color: '#595959' }}>{text}</Text> },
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
                    <Tooltip title="Xóa nhóm">
                        <Popconfirm
                            title="Xóa nhóm món này?"
                            description="Chỉ có thể xóa nếu không có món ăn nào thuộc nhóm này."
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

            {/* TIÊU ĐỀ VÀ MÔ TẢ GIỐNG ẢNH */}
            <div style={{ marginBottom: 24 }}>
                <Title level={4} style={{ margin: 0 }}>Danh sách nhóm món</Title>
                <Text type="secondary">
                    Nhóm món giúp bạn sắp xếp và tổ chức các món, báo cáo về doanh số bán hàng và định tuyến các món đến máy in cụ thể.
                </Text>
            </div>

            {/* THANH CÔNG CỤ */}
            <Row justify="end" align="middle" style={{ marginBottom: 16 }}>
                <Space size="middle">
                    <Input
                        placeholder="Tìm kiếm nhóm món"
                        prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                        style={{ width: 250 }}
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        allowClear
                    />
                    <Select defaultValue="utilities" style={{ width: 120 }}>
                        <Option value="utilities">Tiện ích</Option>
                        <Option value="import">Nhập từ Excel</Option>
                    </Select>
                    <Button type="primary" style={{ fontWeight: 500 }} onClick={handleAdd}>
                        Tạo nhóm
                    </Button>
                </Space>
            </Row>

            {/* BẢNG DỮ LIỆU */}
            <Table
                columns={columns}
                dataSource={categories}
                loading={loading}
                pagination={{ pageSize: 15 }}
                rowClassName={(record, index) => index % 2 === 0 ? 'table-row-light' : 'table-row-dark'}
                style={{ borderTop: '1px solid #f0f0f0' }}
            />

            {/* MODAL THÊM / SỬA NHÓM MÓN */}
            <Modal
                title={editingCategory ? "Cập nhật Nhóm món" : "Thêm Nhóm món mới"}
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
                        label="Mã nhóm"
                        rules={[
                            { required: true, message: 'Vui lòng nhập mã nhóm!' },
                            { pattern: /^[A-Z0-9_-]+$/, message: 'Mã chỉ chứa chữ IN HOA, số, gạch ngang và gạch dưới' }
                        ]}
                    >
                        <Input placeholder="VD: MATCHA, ITEM_TYPE_OTHER..." disabled={!!editingCategory} />
                    </Form.Item>

                    <Form.Item
                        name="name"
                        label="Tên nhóm"
                        rules={[{ required: true, message: 'Vui lòng nhập tên nhóm!' }]}
                    >
                        <Input placeholder="VD: Trà sữa, Đồ uống, Món khai vị..." />
                    </Form.Item>

                    <Form.Item name="isActive" label="Trạng thái" valuePropName="checked">
                        <Select>
                            <Option value={true}>Active (Kích hoạt)</Option>
                            <Option value={false}>Deactive (Ẩn)</Option>
                        </Select>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default CategoryList;