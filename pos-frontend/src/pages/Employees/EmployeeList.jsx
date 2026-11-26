/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useMemo } from 'react';
import { Table, Button, Input, Select, Space, Typography, Row, Col, Modal, Form, Switch, Tooltip, message } from 'antd';
import { SearchOutlined, DownloadOutlined, FilterOutlined, EditOutlined } from '@ant-design/icons';
import http, { errMsg } from '../../api/http';

const { Title, Text } = Typography;
const { Option } = Select;

const EmployeeList = () => {
    const [searchText, setSearchText] = useState('');
    const [selectedRole, setSelectedRole] = useState('all');
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(false);

    const [roles, setRoles] = useState([]);
    const [branches, setBranches] = useState([]);

    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState(null);
    const [saving, setSaving] = useState(false);
    const [form] = Form.useForm();
    const watchedRoleId = Form.useWatch('roleId', form);

    // Chức vụ đang chọn có bắt buộc gán chi nhánh không (LoginScope POS / BOTH)
    const roleNeedsBranch = useMemo(() => {
        const r = roles.find((x) => x.id === watchedRoleId);
        return r ? (r.loginScope === 'POS' || r.loginScope === 'BOTH') : false;
    }, [roles, watchedRoleId]);

    useEffect(() => {
        http.get('/EmployeeRoles')
            .then(({ data }) => setRoles((data || []).filter((r) => r.isActive)))
            .catch((e) => message.error(errMsg(e, 'Không tải được danh sách chức vụ.')));
        http.get('/Branches')
            .then(({ data }) => setBranches(data || []))
            .catch((e) => message.error(errMsg(e, 'Không tải được danh sách chi nhánh.')));
    }, []);

    useEffect(() => {
        const t = setTimeout(fetchEmployees, 400);
        return () => clearTimeout(t);
    }, [searchText, selectedRole]);

    const fetchEmployees = async () => {
        setLoading(true);
        try {
            const params = {};
            if (searchText) params.keyword = searchText;
            if (selectedRole !== 'all') params.roleId = selectedRole;
            const { data } = await http.get('/Employees', { params });
            setEmployees((data || []).map((x) => ({ ...x, key: x.id })));
        } catch (e) {
            message.error(errMsg(e, 'Không tải được danh sách nhân viên.'));
            setEmployees([]);
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = () => {
        setEditingEmployee(null);
        form.resetFields();
        form.setFieldsValue({ isActive: true });
        setIsModalVisible(true);
    };

    const handleEdit = (record) => {
        setEditingEmployee(record);
        form.setFieldsValue({
            name: record.name,
            email: record.email,
            phoneNumber: record.phoneNumber,
            roleId: record.roleId,
            branchId: record.branchId || undefined,
            isActive: record.isActive,
        });
        setIsModalVisible(true);
    };

    const handleSave = async () => {
        let values;
        try { values = await form.validateFields(); }
        catch { return; }
        setSaving(true);
        try {
            const payload = {
                name: values.name,
                email: values.email,
                phoneNumber: values.phoneNumber || '',
                roleId: values.roleId,
                branchId: values.branchId || null,
                isActive: values.isActive,
            };
            if (editingEmployee) {
                await http.put(`/Employees/${editingEmployee.id}`, payload);
                message.success('Cập nhật nhân viên thành công!');
            } else {
                await http.post('/Employees', payload);
                message.success('Tạo nhân viên mới thành công!');
            }
            setIsModalVisible(false);
            fetchEmployees();
        } catch (e) {
            message.error(errMsg(e, 'Không lưu được nhân viên.'));
        } finally {
            setSaving(false);
        }
    };

    const handleToggleStatus = async (id) => {
        try {
            await http.put(`/Employees/${id}/toggle-status`, {});
            fetchEmployees();
            message.success('Đã cập nhật trạng thái.');
        } catch (e) {
            message.error(errMsg(e, 'Lỗi khi cập nhật trạng thái.'));
        }
    };

    const columns = [
        { title: '#', key: 'idx', width: 60, align: 'center', render: (_, __, i) => i + 1 },
        { title: 'Tên', dataIndex: 'name', render: (t) => <Text style={{ textTransform: 'uppercase' }}>{t}</Text> },
        { title: 'Chức vụ', dataIndex: 'roleName' },
        { title: 'Email', dataIndex: 'email' },
        { title: 'Số điện thoại', dataIndex: 'phoneNumber' },
        { title: 'Cửa hàng', dataIndex: 'branchName', render: (t) => t || <Text type="secondary">—</Text> },
        {
            title: 'Thao tác', key: 'action', align: 'right', width: 140,
            render: (record) => (
                <Space size="middle">
                    <Switch size="small" checked={record.isActive} onChange={() => handleToggleStatus(record.id)}
                        style={{ background: record.isActive ? '#52c41a' : '#fff', border: record.isActive ? 'none' : '1px solid #ff4d4f' }} />
                    <Tooltip title="Sửa">
                        <Button size="small" type="text" icon={<EditOutlined style={{ color: '#1890ff' }} />} onClick={() => handleEdit(record)} />
                    </Tooltip>
                </Space>
            ),
        },
    ];

    return (
        <div style={{ padding: 24, background: '#fff', minHeight: '80vh', borderRadius: 8 }}>
            <div style={{ marginBottom: 16 }}>
                <Title level={4} style={{ margin: 0, fontWeight: 500 }}>Danh sách nhân viên</Title>
            </div>

            <Row justify="space-between" align="middle" style={{ marginBottom: 20 }}>
                <Col>
                    <Space size="middle">
                        <Input placeholder="Tìm kiếm email, SĐT, tên" prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                            style={{ width: 250 }} value={searchText} onChange={(e) => setSearchText(e.target.value)} allowClear />
                        <Select value={selectedRole} onChange={setSelectedRole} style={{ width: 180 }}>
                            <Option value="all">Tất cả chức vụ</Option>
                            {roles.map((r) => <Option key={r.id} value={r.id}>{r.name}</Option>)}
                        </Select>
                        <Button icon={<FilterOutlined />}>Nâng cao</Button>
                    </Space>
                </Col>
                <Col>
                    <Space>
                        <Button icon={<DownloadOutlined style={{ color: '#1890ff' }} />} style={{ color: '#1890ff', borderColor: '#1890ff' }}>
                            Xuất DS nhân viên
                        </Button>
                        <Button type="primary" style={{ fontWeight: 500 }} onClick={handleAdd}>Tạo nhân viên</Button>
                    </Space>
                </Col>
            </Row>

            <Table columns={columns} dataSource={employees} loading={loading} pagination={{ pageSize: 15 }}
                rowClassName={(record, index) => (index % 2 === 0 ? 'table-row-light' : 'table-row-dark')}
                style={{ borderTop: '1px solid #f0f0f0', borderLeft: '1px solid #f0f0f0', borderRight: '1px solid #f0f0f0' }} />

            <Modal title={editingEmployee ? 'Cập nhật Nhân viên' : 'Tạo Nhân viên mới'}
                open={isModalVisible} onOk={handleSave} confirmLoading={saving}
                onCancel={() => setIsModalVisible(false)} okText="Lưu lại" cancelText="Hủy bỏ" width={700} centered>
                <Form form={form} layout="vertical" style={{ marginTop: 24 }}>
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="name" label="Họ và Tên" rules={[{ required: true, message: 'Nhập tên nhân viên!' }]}>
                                <Input placeholder="VD: Nguyễn Văn A" />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="roleId" label="Chức vụ" rules={[{ required: true, message: 'Chọn chức vụ!' }]}>
                                <Select placeholder="-- Chọn chức vụ --">
                                    {roles.map((r) => (
                                        <Option key={r.id} value={r.id}>
                                            {r.name}{r.loginScope ? ` — ${r.loginScope === 'POS' ? 'Bán hàng' : r.loginScope === 'WEB_ADMIN' ? 'Quản trị' : 'Bán hàng + Quản trị'}` : ''}
                                        </Option>
                                    ))}
                                </Select>
                            </Form.Item>
                        </Col>
                    </Row>

                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="email" label="Email (Tài khoản đăng nhập)"
                                rules={[{ required: true, message: 'Nhập email đăng nhập!' }, { type: 'email', message: 'Email không hợp lệ!' }]}>
                                <Input placeholder="example@gmail.com" />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="phoneNumber" label="Số điện thoại">
                                <Input placeholder="09xxxxxxxxx" />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="branchId" label="Cửa hàng làm việc (Chi nhánh)"
                                rules={roleNeedsBranch ? [{ required: true, message: 'Tài khoản bán hàng phải được gán chi nhánh!' }] : []}
                                extra={roleNeedsBranch ? 'Chức vụ này đăng nhập được màn hình bán hàng nên bắt buộc chọn chi nhánh.' : 'Chức vụ chỉ quản trị có thể để trống.'}>
                                <Select placeholder="-- Chọn chi nhánh --" allowClear showSearch optionFilterProp="children">
                                    {branches.map((b) => <Option key={b.id} value={b.id}>{b.name}</Option>)}
                                </Select>
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="isActive" label="Trạng thái tài khoản" valuePropName="checked">
                                <Switch checkedChildren="Đang hoạt động" unCheckedChildren="Khóa tài khoản" />
                            </Form.Item>
                        </Col>
                    </Row>
                </Form>
            </Modal>
        </div>
    );
};

export default EmployeeList;
