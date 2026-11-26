/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Row, Col, Typography, Tooltip, Modal, Form, Popconfirm, message, Tag } from 'antd';
import { SearchOutlined, DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import http, { errMsg } from '../../api/http';

const { Title, Text } = Typography;
const { Option } = Select;

const PaymentMethodList = () => {
    const [searchText, setSearchText] = useState('');
    const [loading, setLoading] = useState(false);
    const [paymentMethods, setPaymentMethods] = useState([]);

    // State cho Hộp thoại Thêm/Sửa
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingMethod, setEditingMethod] = useState(null);
    const [form] = Form.useForm();

    // 1. LẤY DỮ LIỆU TỪ DATABASE
    const fetchPaymentMethods = async () => {
        setLoading(true);
        try {
            const { data } = await http.get('/PaymentMethods');
            setPaymentMethods(data.map((item, index) => ({ ...item, key: item.id, index: index + 1 })));
        } catch (error) {
            message.error(errMsg(error, 'Không thể tải danh sách Phương thức thanh toán.'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPaymentMethods();
    }, []);

    // 2. TÌM KIẾM
    const filteredMethods = paymentMethods.filter(item =>
        item.name?.toLowerCase().includes(searchText.toLowerCase()) ||
        item.code?.toLowerCase().includes(searchText.toLowerCase())
    );

    // 3. MỞ MODAL THÊM MỚI
    const handleAdd = () => {
        setEditingMethod(null);
        form.resetFields();
        // Mặc định PTTT mới sẽ luôn Active
        form.setFieldsValue({ isActive: true });
        setIsModalVisible(true);
    };

    // 4. MỞ MODAL SỬA
    const handleEdit = (record) => {
        setEditingMethod(record);
        form.setFieldsValue(record);
        setIsModalVisible(true);
    };

    // 5. LƯU DỮ LIỆU (THÊM HOẶC SỬA)
    const handleSave = async () => {
        try {
            const values = await form.validateFields();
            if (editingMethod) {
                await http.put(`/PaymentMethods/${editingMethod.id}`, { name: values.name, isActive: values.isActive });
                message.success('Cập nhật Phương thức thanh toán thành công!');
            } else {
                await http.post('/PaymentMethods', { code: values.code, name: values.name, isActive: values.isActive });
                message.success('Tạo Phương thức thanh toán thành công!');
            }
            setIsModalVisible(false);
            fetchPaymentMethods();
        } catch (error) {
            if (error?.errorFields) return;
            message.error(errMsg(error));
        }
    };

    const handleDelete = async (id) => {
        try {
            await http.delete(`/PaymentMethods/${id}`);
            message.success('Đã xóa Phương thức thanh toán!');
            fetchPaymentMethods();
        } catch (error) {
            message.error(errMsg(error, 'Không thể xóa phương thức này.'));
        }
    };

    // CẤU HÌNH CỘT BẢNG
    const columns = [
        {
            title: '#',
            dataIndex: 'index',
            key: 'index',
            width: 60,
            align: 'center'
        },
        {
            title: 'Mã PTTT',
            dataIndex: 'code',
            key: 'code',
            width: 200,
            render: (text) => <Text strong>{text}</Text>
        },
        {
            title: 'Tên PTTT',
            dataIndex: 'name',
            key: 'name',
        },
        {
            title: 'Trạng thái',
            key: 'isActive',
            align: 'center',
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
                            title="Xóa phương thức này?"
                            description="Bạn có chắc chắn muốn xóa không?"
                            onConfirm={() => handleDelete(record.id)}
                            okText="Xóa"
                            cancelText="Hủy"
                            okButtonProps={{ danger: true }}
                        >
                            <Button type="text" danger icon={<DeleteOutlined />} />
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
                        <Title level={4} style={{ margin: 0, marginRight: 16 }}>Danh sách PTTT</Title>
                        <Input
                            placeholder="Tìm kiếm mã, tên PTTT..."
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
                    <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={handleAdd}
                        style={{ background: '#1bcedf', borderColor: '#1bcedf' }}
                    >
                        Tạo phương thức mới
                    </Button>
                </Col>
            </Row>

            {/* BẢNG DỮ LIỆU */}
            <Table
                columns={columns}
                dataSource={filteredMethods}
                loading={loading}
                pagination={{ pageSize: 10 }}
                rowClassName={(record, index) => index % 2 === 0 ? 'table-row-light' : 'table-row-dark'}
                style={{ borderTop: '1px solid #f0f0f0' }}
            />

            {/* HỘP THOẠI (MODAL) THÊM / SỬA */}
            <Modal
                title={editingMethod ? "Cập nhật Phương thức thanh toán" : "Thêm PTTT mới"}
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
                    name="paymentMethodForm"
                    style={{ marginTop: 24 }}
                >
                    <Form.Item
                        name="code"
                        label="Mã PTTT (Code)"
                        rules={[
                            { required: true, message: 'Vui lòng nhập mã phương thức!' },
                            { pattern: /^[A-Z0-9_]+$/, message: 'Mã chỉ được chứa chữ IN HOA, số và dấu gạch dưới (_)' }
                        ]}
                    >
                        <Input placeholder="VD: CASH, MOMO, VN_PAY..." disabled={!!editingMethod} />
                    </Form.Item>

                    <Form.Item
                        name="name"
                        label="Tên phương thức thanh toán"
                        rules={[{ required: true, message: 'Vui lòng nhập tên phương thức!' }]}
                    >
                        <Input placeholder="VD: Tiền mặt, Chuyển khoản Momo..." />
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

export default PaymentMethodList;