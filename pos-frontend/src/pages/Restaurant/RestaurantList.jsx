/* eslint-disable no-unused-vars */
import { useState, useEffect } from 'react';
import { Table, Button, Input, Space, Tag, Tooltip, Row, Col, Typography, Modal, Form, Popconfirm, message, Select } from 'antd';
import { SearchOutlined, EditOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import http, { errMsg } from '../../api/http';

const { Title, Text } = Typography;

const STATUS_OPTIONS = [
    { value: 'OPEN', label: 'Đang mở cửa' },
    { value: 'CLOSED', label: 'Đóng cửa' },
    { value: 'MAINTENANCE', label: 'Bảo trì' },
];
const STATUS_LABEL = Object.fromEntries(STATUS_OPTIONS.map((s) => [s.value, s.label]));

const RestaurantList = () => {
    const [loading, setLoading] = useState(false);
    const [branches, setBranches] = useState([]);
    const [searchText, setSearchText] = useState('');

    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingBranch, setEditingBranch] = useState(null);
    const [form] = Form.useForm();

    const fetchBranches = async () => {
        setLoading(true);
        try {
            const { data } = await http.get('/Branches');
            setBranches(data.map((item, index) => ({ ...item, key: item.id, index: index + 1 })));
        } catch (error) {
            message.error(errMsg(error, 'Không thể tải danh sách chi nhánh.'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchBranches(); }, []);

    const filteredBranches = branches.filter((item) =>
        item.name?.toLowerCase().includes(searchText.toLowerCase()) ||
        item.phone?.includes(searchText) ||
        item.email?.toLowerCase().includes(searchText.toLowerCase()) ||
        item.code?.toLowerCase().includes(searchText.toLowerCase())
    );

    const handleAdd = () => {
        setEditingBranch(null);
        form.resetFields();
        form.setFieldsValue({ status: 'OPEN' });
        setIsModalVisible(true);
    };

    const handleEdit = (record) => {
        setEditingBranch(record);
        form.setFieldsValue({
            code: record.code,
            name: record.name,
            address: record.address,
            phone: record.phone,
            email: record.email,
            status: record.status || 'OPEN',
        });
        setIsModalVisible(true);
    };

    const handleDelete = async (id) => {
        try {
            await http.delete(`/Branches/${id}`);
            message.success('Đã đóng / xóa chi nhánh.');
            fetchBranches();
        } catch (error) {
            message.error(errMsg(error, 'Không thể xóa chi nhánh.'));
        }
    };

    const handleSave = async () => {
        try {
            const values = await form.validateFields();
            if (editingBranch) {
                await http.put(`/Branches/${editingBranch.id}`, {
                    name: values.name,
                    address: values.address,
                    phone: values.phone,
                    email: values.email,
                    status: values.status,
                });
                message.success('Cập nhật thông tin thành công!');
            } else {
                await http.post('/Branches', {
                    code: values.code,
                    name: values.name,
                    address: values.address,
                    phone: values.phone,
                    email: values.email,
                });
                message.success('Tạo chi nhánh mới thành công!');
            }
            setIsModalVisible(false);
            fetchBranches();
        } catch (error) {
            if (error?.errorFields) return;
            message.error(errMsg(error));
        }
    };

    const columns = [
        { title: '#', dataIndex: 'index', width: 50, align: 'center' },
        { title: 'Mã cửa hàng', dataIndex: 'code', width: 130, render: (t) => <Text strong>{t}</Text> },
        { title: 'Tên cửa hàng', dataIndex: 'name', render: (t) => <Text style={{ color: '#5b247a', fontWeight: 500 }}>{t}</Text> },
        { title: 'Địa chỉ', dataIndex: 'address' },
        { title: 'Số điện thoại', dataIndex: 'phone', width: 130 },
        { title: 'Email', dataIndex: 'email' },
        {
            title: 'Trạng thái', dataIndex: 'status', width: 130, align: 'center',
            render: (s) => <Tag color={s === 'OPEN' ? 'success' : s === 'MAINTENANCE' ? 'warning' : 'default'}>{STATUS_LABEL[s] || s}</Tag>,
        },
        {
            title: 'Thao tác', key: 'actions', align: 'center', width: 120,
            render: (_, record) => (
                <Space>
                    <Tooltip title="Chỉnh sửa">
                        <Button type="primary" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
                    </Tooltip>
                    <Popconfirm title="Xóa cửa hàng này?" description="Chi nhánh còn nhân viên đang hoạt động sẽ không xóa được."
                        onConfirm={() => handleDelete(record.id)} okText="Xóa" cancelText="Hủy" okButtonProps={{ danger: true }}>
                        <Button danger type="primary" size="small" icon={<DeleteOutlined />} />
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
                        <Title level={4} style={{ margin: 0, marginRight: 16 }}>Danh sách cửa hàng</Title>
                        <Input placeholder="Tìm theo mã, tên, SĐT..." suffix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                            style={{ width: 280 }} value={searchText} onChange={(e) => setSearchText(e.target.value)} allowClear />
                    </Space>
                </Col>
                <Col>
                    <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}
                        style={{ background: '#1bcedf', borderColor: '#1bcedf' }}>
                        Tạo cửa hàng mới
                    </Button>
                </Col>
            </Row>

            <Table columns={columns} dataSource={filteredBranches} loading={loading}
                pagination={{ pageSize: 10 }} scroll={{ x: 'max-content' }} />

            <Modal title={editingBranch ? 'Cập nhật thông tin cửa hàng' : 'Thêm cửa hàng mới'} open={isModalVisible}
                onOk={handleSave} onCancel={() => setIsModalVisible(false)} okText="Lưu lại" cancelText="Hủy bỏ" width={600} centered>
                <Form form={form} layout="vertical" style={{ marginTop: 24 }}>
                    <Row gutter={16}>
                        <Col span={8}>
                            <Form.Item name="code" label="Mã cửa hàng" rules={[{ required: true, message: 'Vui lòng nhập mã!' }]}>
                                <Input placeholder="VD: HN02" disabled={!!editingBranch} />
                            </Form.Item>
                        </Col>
                        <Col span={16}>
                            <Form.Item name="name" label="Tên cửa hàng" rules={[{ required: true, message: 'Vui lòng nhập tên!' }]}>
                                <Input placeholder="VD: Bastet's Home Cơ sở 2" />
                            </Form.Item>
                        </Col>
                    </Row>
                    <Form.Item name="address" label="Địa chỉ chi tiết" rules={[{ required: true, message: 'Vui lòng nhập địa chỉ!' }]}>
                        <Input placeholder="Nhập địa chỉ đầy đủ" />
                    </Form.Item>
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="phone" label="Số điện thoại" rules={[{ required: true, message: 'Vui lòng nhập số điện thoại!' }]}>
                                <Input placeholder="Số điện thoại liên hệ" />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="email" label="Email" rules={[{ type: 'email', message: 'Email không hợp lệ!' }]}>
                                <Input placeholder="Email cửa hàng" />
                            </Form.Item>
                        </Col>
                    </Row>
                    {editingBranch && (
                        <Form.Item name="status" label="Trạng thái hoạt động">
                            <Select options={STATUS_OPTIONS} />
                        </Form.Item>
                    )}
                </Form>
            </Modal>
        </div>
    );
};

export default RestaurantList;
