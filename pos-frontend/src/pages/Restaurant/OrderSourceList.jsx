/* eslint-disable react-hooks/immutability */
import React, { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Row, Col, Typography, Tooltip, message, Modal, Form, Popconfirm, Tag } from 'antd';
import { SearchOutlined, DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import http, { errMsg } from '../../api/http';

const { Title, Text } = Typography;
const { Option } = Select;

const OrderSourceList = () => {
    const [loading, setLoading] = useState(false);
    const [orderSources, setOrderSources] = useState([]);
    const [searchText, setSearchText] = useState('');

    // State phục vụ Modal Thêm/Sửa
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingSource, setEditingSource] = useState(null);
    const [form] = Form.useForm();

    // 1. GỌI API LẤY DỮ LIỆU
    useEffect(() => {
        fetchOrderSources();
    }, []);

    const fetchOrderSources = async () => {
        setLoading(true);
        try {
            const { data } = await http.get('/OrderSources');
            setOrderSources(data.map((item, index) => ({ ...item, key: item.id, index: index + 1 })));
        } catch (error) {
            message.error(errMsg(error, 'Không thể tải danh sách nguồn đơn.'));
        } finally {
            setLoading(false);
        }
    };

    // 2. LỌC TÌM KIẾM THEO MÃ VÀ TÊN
    const filteredSources = orderSources.filter(item =>
        item.name?.toLowerCase().includes(searchText.toLowerCase()) ||
        item.code?.toLowerCase().includes(searchText.toLowerCase())
    );

    // 3. MỞ MODAL THÊM MỚI
    const handleAdd = () => {
        setEditingSource(null);
        form.resetFields();
        form.setFieldsValue({ isActive: true }); // Mặc định nguồn đơn mới tạo sẽ "Đang hoạt động"
        setIsModalVisible(true);
    };

    // 4. MỞ MODAL SỬA
    const handleEdit = (record) => {
        setEditingSource(record);
        form.setFieldsValue(record);
        setIsModalVisible(true);
    };

    // 5. LƯU DỮ LIỆU (POST / PUT)
    const handleSave = async () => {
        try {
            const values = await form.validateFields();
            if (editingSource) {
                await http.put(`/OrderSources/${editingSource.id}`, { name: values.name, isActive: values.isActive });
                message.success('Cập nhật Nguồn đơn hàng thành công!');
            } else {
                await http.post('/OrderSources', { code: values.code, name: values.name, isActive: values.isActive });
                message.success('Tạo Nguồn đơn hàng mới thành công!');
            }
            setIsModalVisible(false);
            fetchOrderSources();
        } catch (error) {
            if (error?.errorFields) return;
            message.error(errMsg(error));
        }
    };

    const handleDelete = async (id) => {
        try {
            await http.delete(`/OrderSources/${id}`);
            message.success('Đã xóa Nguồn đơn hàng thành công!');
            fetchOrderSources();
        } catch (error) {
            message.error(errMsg(error, 'Không thể xóa nguồn đơn này.'));
        }
    };

    // CẤU HÌNH CÁC CỘT CHO BẢNG
    const columns = [
        {
            title: '#',
            dataIndex: 'index',
            key: 'index',
            width: 60,
            align: 'center'
        },
        {
            title: 'Mã nguồn đơn',
            dataIndex: 'code',
            key: 'code',
            width: 250,
            render: (text) => <Text strong>{text}</Text>
        },
        {
            title: 'Tên',
            dataIndex: 'name',
            key: 'name',
        },
        {
            title: 'Trạng thái',
            key: 'isActive',
            align: 'center',
            width: 150,
            render: (record) => (
                <Tag color={record.isActive ? 'success' : 'default'} style={{ borderRadius: 12 }}>
                    {record.isActive ? 'Đang hoạt động' : 'Tạm ẩn'}
                </Tag>
            )
        },
        {
            title: 'Thao tác',
            key: 'action',
            align: 'right',
            width: 120,
            render: (_, record) => (
                <Space>
                    <Tooltip title="Chỉnh sửa">
                        <Button
                            type="text"
                            icon={<EditOutlined />}
                            style={{ color: '#1890ff' }}
                            onClick={() => handleEdit(record)}
                        />
                    </Tooltip>
                    <Tooltip title="Xóa">
                        <Popconfirm
                            title="Xóa nguồn đơn hàng?"
                            description="Bạn có chắc chắn muốn xóa không?"
                            onConfirm={() => handleDelete(record.id)}
                            okText="Xóa"
                            cancelText="Hủy"
                            okButtonProps={{ danger: true }}
                        >
                            <Button type="text" danger icon={<DeleteOutlined />} style={{ color: '#ff4d4f' }} />
                        </Popconfirm>
                    </Tooltip>
                </Space>
            )
        }
    ];

    return (
        <div style={{ padding: 24, background: '#fff', minHeight: '80vh', borderRadius: 8 }}>
            {/* THANH CÔNG CỤ TRÊN CÙNG */}
            <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
                <Col>
                    <Space size="middle">
                        <Title level={4} style={{ margin: 0, marginRight: 16 }}>Danh sách nguồn</Title>
                        <Input
                            placeholder="Tìm kiếm mã, tên nguồn..."
                            suffix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                            style={{ width: 250 }}
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                            allowClear
                        />
                        <Select defaultValue="all" style={{ width: 150 }}>
                            <Option value="all">Tất cả điểm</Option>
                            <Option value="active">Đang hoạt động</Option>
                        </Select>
                    </Space>
                </Col>
                <Col>
                    <Space>
                        <Button>Tiện ích ▾</Button>
                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={handleAdd}
                        >
                            Thêm nguồn đơn hàng
                        </Button>
                    </Space>
                </Col>
            </Row>

            {/* BẢNG DỮ LIỆU */}
            <Table
                columns={columns}
                dataSource={filteredSources} // Chạy qua filter
                loading={loading}
                pagination={{ pageSize: 10 }}
                rowClassName={(record, index) => index % 2 === 0 ? 'table-row-light' : 'table-row-dark'}
                style={{ borderTop: '1px solid #f0f0f0' }}
            />

            {/* HỘP THOẠI (MODAL) THÊM / SỬA */}
            <Modal
                title={editingSource ? "Cập nhật Nguồn đơn hàng" : "Thêm Nguồn đơn hàng mới"}
                open={isModalVisible}
                onOk={handleSave}
                onCancel={() => setIsModalVisible(false)}
                okText="Lưu lại"
                cancelText="Hủy bỏ"
                centered
            >
                <Form
                    form={form}
                    layout="vertical"
                    name="orderSourceForm"
                    style={{ marginTop: 24 }}
                >
                    <Form.Item
                        name="code"
                        label="Mã nguồn đơn (Code)"
                        rules={[
                            { required: true, message: 'Vui lòng nhập mã nguồn đơn!' },
                            { pattern: /^[A-Z0-9_]+$/, message: 'Mã chỉ được chứa chữ IN HOA, số và dấu gạch dưới (_)' }
                        ]}
                    >
                        <Input placeholder="VD: SHOPEEFOOD, MANG_VE, ZALO..." disabled={!!editingSource} />
                    </Form.Item>

                    <Form.Item
                        name="name"
                        label="Tên nguồn đơn hàng"
                        rules={[{ required: true, message: 'Vui lòng nhập tên nguồn đơn!' }]}
                    >
                        <Input placeholder="VD: Mang về, Giao hàng Grab..." />
                    </Form.Item>

                    <Form.Item name="isActive" label="Trạng thái hoạt động" initialValue={true}>
                        <Select>
                            <Option value={true}>Đang hoạt động</Option>
                            <Option value={false}>Tạm ẩn / Ngừng sử dụng</Option>
                        </Select>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default OrderSourceList;