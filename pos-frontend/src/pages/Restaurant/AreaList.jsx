/* eslint-disable no-unused-vars */
/* eslint-disable react-hooks/immutability */
import React, { useState, useEffect } from 'react';
import { Table, Button, Select, Space, Row, Col, Typography, Tooltip, Switch, message, Modal, Form, Input, Popconfirm } from 'antd';
import { EditOutlined, DeleteOutlined, MoreOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons';
import http, { errMsg } from '../../api/http';

const { Title, Text } = Typography;
const { Option } = Select;

const AreaList = () => {
    const [loading, setLoading] = useState(false);
    const [areas, setAreas] = useState([]);
    const [branches, setBranches] = useState([]);
    const [selectedBranch, setSelectedBranch] = useState(null);
    const [searchText, setSearchText] = useState('');

    // State phục vụ Modal Thêm/Sửa
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingArea, setEditingArea] = useState(null);
    const [form] = Form.useForm();

    // 1. TẢI DANH SÁCH CHI NHÁNH
    useEffect(() => {
        fetchBranches();
    }, []);

    // 2. TẢI DANH SÁCH KHU VỰC KHI CHI NHÁNH THAY ĐỔI
    useEffect(() => {
        if (selectedBranch) {
            fetchAreas(selectedBranch);
        }
    }, [selectedBranch]);

    const fetchBranches = async () => {
        try {
            const { data } = await http.get('/Branches');
            setBranches(data);
            if (data.length > 0) setSelectedBranch(data[0].id);
        } catch (error) {
            message.error("Không thể tải danh sách Cửa hàng.");
        }
    };

    const fetchAreas = async (branchId) => {
        setLoading(true);
        try {
            const [areaRes, tableRes] = await Promise.all([
                http.get('/Areas', { params: { branchId } }),
                http.get('/Tables', { params: { branchId } }).catch(() => ({ data: [] })),
            ]);
            const countByArea = tableRes.data.reduce((acc, t) => {
                acc[t.areaId] = (acc[t.areaId] || 0) + 1;
                return acc;
            }, {});
            setAreas(areaRes.data.map((item, index) => ({
                ...item,
                key: item.id,
                index: index + 1,
                tableCount: countByArea[item.id] || 0,
            })));
        } catch (error) {
            message.error(errMsg(error, "Không tải được danh sách khu vực."));
        } finally {
            setLoading(false);
        }
    };

    // LỌC TÌM KIẾM
    const filteredAreas = areas.filter(item =>
        item.name?.toLowerCase().includes(searchText.toLowerCase()) ||
        item.code?.toLowerCase().includes(searchText.toLowerCase())
    );

    // ==========================================
    // CÁC HÀM XỬ LÝ SỰ KIỆN THÊM / SỬA / XÓA
    // ==========================================

    const handleAdd = () => {
        setEditingArea(null);
        form.resetFields();
        form.setFieldsValue({ isActive: true });
        setIsModalVisible(true);
    };

    const handleEdit = (record) => {
        setEditingArea(record);
        form.setFieldsValue(record);
        setIsModalVisible(true);
    };

    const handleSave = async () => {
        try {
            const values = await form.validateFields();
            const payload = {
                code: values.code,
                name: values.name,
                branchId: selectedBranch,
                isActive: values.isActive,
            };
            if (editingArea) {
                await http.put(`/Areas/${editingArea.id}`, payload);
                message.success('Cập nhật khu vực thành công!');
            } else {
                await http.post('/Areas', payload);
                message.success('Tạo khu vực mới thành công!');
            }
            setIsModalVisible(false);
            fetchAreas(selectedBranch);
        } catch (error) {
            if (error?.errorFields) return;
            message.error(errMsg(error));
        }
    };

    const handleDelete = async (id) => {
        try {
            await http.delete(`/Areas/${id}`);
            message.success('Đã xóa khu vực thành công!');
            fetchAreas(selectedBranch);
        } catch (error) {
            message.error(errMsg(error, 'Lỗi khi xóa khu vực.'));
        }
    };

    // Cập nhật nhanh trạng thái qua nút Switch
    const handleStatusChange = async (checked, record) => {
        try {
            await http.put(`/Areas/${record.id}`, {
                code: record.code,
                name: record.name,
                branchId: selectedBranch,
                isActive: checked,
            });
            message.success(`Đã ${checked ? 'mở' : 'đóng'} khu vực ${record.name}`);
            fetchAreas(selectedBranch);
        } catch (error) {
            message.error('Cập nhật trạng thái thất bại.');
            fetchAreas(selectedBranch);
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
            title: 'Tên khu vực',
            dataIndex: 'name',
            key: 'name',
            render: (text) => <Text strong style={{ color: '#5b247a' }}>{text}</Text>
        },
        {
            title: 'Mã khu vực',
            dataIndex: 'code',
            key: 'code',
        },
        {
            title: 'Điểm áp dụng',
            key: 'branchName',
            render: () => {
                const branch = branches.find(b => b.id === selectedBranch);
                return <Text>{branch ? branch.name : 'Đang tải...'}</Text>;
            }
        },
        {
            title: 'Sức chứa',
            key: 'tables',
            render: (record) => (
                <Space style={{ color: '#1890ff', cursor: 'pointer' }}>
                    {record.tableCount} bàn <MoreOutlined />
                </Space>
            )
        },
        {
            title: 'Thao tác',
            key: 'action',
            align: 'right',
            width: 200,
            render: (record) => (
                <Space size="middle">
                    <Switch
                        checked={record.isActive ?? true}
                        checkedChildren="Mở"
                        unCheckedChildren="Tắt"
                        onChange={(checked) => handleStatusChange(checked, record)}
                    />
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
                            title="Xóa khu vực này?"
                            description="Tất cả các bàn trong khu vực này có thể bị ảnh hưởng."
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
            <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
                <Col>
                    <Space size="middle">
                        <Title level={4} style={{ margin: 0, marginRight: 16 }}>Danh sách khu vực</Title>

                        {/* THANH TÌM KIẾM MỚI BỔ SUNG */}
                        <Input
                            placeholder="Tìm kiếm khu vực..."
                            suffix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                            style={{ width: 220 }}
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                            allowClear
                        />

                        {/* DROPDOWN CHỌN CHI NHÁNH */}
                        <Select
                            value={selectedBranch}
                            style={{ width: 250 }}
                            onChange={(value) => setSelectedBranch(value)}
                            loading={branches.length === 0}
                        >
                            {branches.map(branch => (
                                <Option key={branch.id} value={branch.id}>{branch.name}</Option>
                            ))}
                        </Select>
                    </Space>
                </Col>
                <Col>
                    <Space>
                        <Button>Thêm từ file</Button>
                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={handleAdd}
                            style={{ background: '#1bcedf', borderColor: '#1bcedf' }}
                        >
                            Tạo khu vực mới
                        </Button>
                    </Space>
                </Col>
            </Row>

            <Table
                rowSelection={{ type: 'checkbox' }}
                columns={columns}
                dataSource={filteredAreas}
                loading={loading}
                pagination={{ pageSize: 10 }}
                rowClassName={(record, index) => index % 2 === 0 ? 'table-row-light' : 'table-row-dark'}
                style={{ borderTop: '1px solid #f0f0f0' }}
            />

            {/* HỘP THOẠI (MODAL) THÊM / SỬA KHU VỰC */}
            <Modal
                title={editingArea ? "Cập nhật Khu vực" : "Thêm Khu vực mới"}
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
                    name="areaForm"
                    style={{ marginTop: 24 }}
                >
                    <Form.Item
                        name="code"
                        label="Mã khu vực (Code)"
                        rules={[
                            { required: true, message: 'Vui lòng nhập mã khu vực!' },
                            { pattern: /^[A-Z0-9_]+$/, message: 'Mã chỉ chứa chữ IN HOA, số và dấu gạch dưới' }
                        ]}
                    >
                        <Input placeholder="VD: TANG_1, SAN_VUON..." disabled={!!editingArea} />
                    </Form.Item>

                    <Form.Item
                        name="name"
                        label="Tên khu vực"
                        rules={[{ required: true, message: 'Vui lòng nhập tên khu vực!' }]}
                    >
                        <Input placeholder="VD: Tầng 1, Sân vườn, Ban công..." />
                    </Form.Item>

                    <Form.Item
                        name="isActive"
                        label="Trạng thái hoạt động"
                        initialValue={true}
                    >
                        <Select>
                            <Option value={true}>Đang hoạt động (Mở)</Option>
                            <Option value={false}>Tạm ẩn / Đóng</Option>
                        </Select>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default AreaList;