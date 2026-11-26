/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import {
    Table, Button, Select, Space, Typography, Tooltip, Popconfirm, message, Modal,
    Form, Input, DatePicker, Empty, Row, Col, InputNumber, Switch, Tag
} from 'antd';
import { EditOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import http, { errMsg } from '../../api/http';

const { Title, Text } = Typography;
const { Option } = Select;
const { RangePicker } = DatePicker;

const scheduleState = (s) => {
    const now = dayjs();
    if (dayjs(s.fromDate).isAfter(now)) return { text: 'Sắp diễn ra', color: 'blue' };
    if (dayjs(s.toDate).isBefore(now)) return { text: 'Đã kết thúc', color: 'default' };
    return { text: 'Đang diễn ra', color: 'green' };
};

const MenuScheduleList = () => {
    const [filterStatus, setFilterStatus] = useState('');
    const [schedules, setSchedules] = useState([]);
    const [branches, setBranches] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(false);

    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form] = Form.useForm();

    useEffect(() => {
        http.get('/Branches').then(({ data }) => setBranches(data)).catch(() => {});
        http.get('/Products', { params: { status: 'ACTIVE' } }).then(({ data }) => setProducts(data)).catch(() => {});
    }, []);

    useEffect(() => { fetchSchedules(); }, [filterStatus]);

    const fetchSchedules = async () => {
        setLoading(true);
        try {
            const params = filterStatus ? { status: filterStatus } : {};
            const { data } = await http.get('/MenuSchedules', { params });
            setSchedules(data.map((x) => ({ ...x, key: x.id })));
        } catch (e) {
            message.error(errMsg(e, 'Không tải được danh sách lịch.'));
            setSchedules([]);
        } finally {
            setLoading(false);
        }
    };

    const openCreate = () => {
        setEditing(null);
        form.resetFields();
        form.setFieldsValue({ isActive: true, details: [] });
        setIsModalVisible(true);
    };

    const openEdit = (record) => {
        setEditing(record);
        form.setFieldsValue({
            name: record.name,
            branchId: record.branchId,
            dateRange: [dayjs(record.fromDate), dayjs(record.toDate)],
            isActive: record.isActive,
            details: (record.details || []).map((d) => ({
                productId: d.productId,
                discountAmount: d.discountAmount,
                discountPercentage: d.discountPercentage,
            })),
        });
        setIsModalVisible(true);
    };

    const handleSave = async () => {
        try {
            const v = await form.validateFields();
            const payload = {
                name: v.name,
                branchId: v.branchId,
                fromDate: v.dateRange[0].toISOString(),
                toDate: v.dateRange[1].toISOString(),
                isActive: !!v.isActive,
                details: (v.details || []).map((d) => ({
                    productId: d.productId,
                    discountAmount: d.discountAmount || 0,
                    discountPercentage: d.discountPercentage || 0,
                })),
            };
            if (editing) {
                await http.put(`/MenuSchedules/${editing.id}`, payload);
                message.success('Cập nhật lịch thành công!');
            } else {
                await http.post('/MenuSchedules', payload);
                message.success('Tạo lịch mới thành công!');
            }
            setIsModalVisible(false);
            fetchSchedules();
        } catch (e) {
            if (e?.errorFields) return;
            message.error(errMsg(e));
        }
    };

    const handleDelete = async (id) => {
        try {
            await http.delete(`/MenuSchedules/${id}`);
            message.success('Đã xóa lịch!');
            fetchSchedules();
        } catch (e) { message.error(errMsg(e)); }
    };

    const columns = [
        { title: '#', key: 'idx', width: 55, align: 'center', render: (_, __, i) => i + 1 },
        { title: 'Tên lịch trình', dataIndex: 'name', render: (t) => <Text strong>{t || 'Chưa đặt tên'}</Text> },
        { title: 'Từ ngày', dataIndex: 'fromDate', render: (v) => dayjs(v).format('DD/MM/YYYY HH:mm') },
        { title: 'Đến ngày', dataIndex: 'toDate', render: (v) => dayjs(v).format('DD/MM/YYYY HH:mm') },
        { title: 'Cửa hàng', dataIndex: 'branchName' },
        { title: 'Số món giảm giá', key: 'cnt', align: 'center', render: (r) => (r.details || []).length },
        {
            title: 'Tình trạng', key: 'st', align: 'center',
            render: (r) => {
                const s = scheduleState(r);
                return (
                    <Space>
                        <Tag color={s.color}>{s.text}</Tag>
                        {!r.isActive && <Tag>Tắt</Tag>}
                    </Space>
                );
            },
        },
        {
            title: 'Thao tác', key: 'action', align: 'right', width: 110,
            render: (record) => (
                <Space>
                    <Tooltip title="Chỉnh sửa">
                        <Button size="small" type="text" icon={<EditOutlined style={{ color: '#1890ff' }} />} onClick={() => openEdit(record)} />
                    </Tooltip>
                    <Popconfirm title="Xóa lịch trình này?" onConfirm={() => handleDelete(record.id)}
                        okText="Xóa" cancelText="Hủy" okButtonProps={{ danger: true }}>
                        <Button size="small" type="text" danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div style={{ padding: 24, background: '#fff', minHeight: '80vh', borderRadius: 8 }}>
            <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Space size="large">
                    <Title level={4} style={{ margin: 0 }}>Lập lịch thực đơn (giảm giá theo lịch)</Title>
                    <Select value={filterStatus} onChange={setFilterStatus} style={{ width: 190 }}>
                        <Option value="">Tất cả lịch</Option>
                        <Option value="upcoming">Sắp diễn ra</Option>
                        <Option value="ongoing">Đang diễn ra</Option>
                        <Option value="ended">Đã kết thúc</Option>
                    </Select>
                </Space>
                <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Tạo lịch</Button>
            </div>

            <Table columns={columns} dataSource={schedules} loading={loading} pagination={{ pageSize: 10 }}
                locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có lịch nào" /> }}
                scroll={{ x: 'max-content' }} />

            <Modal title={editing ? 'Cập nhật Lịch thực đơn' : 'Tạo Lịch thực đơn mới'} open={isModalVisible}
                onOk={handleSave} onCancel={() => setIsModalVisible(false)} okText="Lưu lại" cancelText="Hủy bỏ"
                width={720} centered>
                <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="name" label="Tên lịch trình" rules={[{ required: true, message: 'Nhập tên lịch!' }]}>
                                <Input placeholder="VD: Thực đơn cuối tuần, Khuyến mãi Tết..." />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="branchId" label="Áp dụng cho chi nhánh" rules={[{ required: true, message: 'Chọn chi nhánh!' }]}>
                                <Select placeholder="-- Chọn chi nhánh --" options={branches.map((b) => ({ value: b.id, label: b.name }))} />
                            </Form.Item>
                        </Col>
                    </Row>
                    <Row gutter={16}>
                        <Col span={16}>
                            <Form.Item name="dateRange" label="Thời gian áp dụng" rules={[{ required: true, message: 'Chọn thời gian!' }]}>
                                <RangePicker showTime format="DD/MM/YYYY HH:mm" style={{ width: '100%' }} placeholder={['Bắt đầu', 'Kết thúc']} />
                            </Form.Item>
                        </Col>
                        <Col span={8}>
                            <Form.Item name="isActive" label="Kích hoạt" valuePropName="checked">
                                <Switch checkedChildren="Bật" unCheckedChildren="Tắt" />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Text strong>Danh sách món giảm giá</Text>
                    <div style={{ marginTop: 8 }}>
                        <Form.List name="details">
                            {(fields, { add, remove }) => (
                                <>
                                    {fields.map((field) => (
                                        <Row gutter={8} key={field.key} align="middle">
                                            <Col span={10}>
                                                <Form.Item {...field} name={[field.name, 'productId']}
                                                    rules={[{ required: true, message: 'Chọn món' }]}>
                                                    <Select showSearch optionFilterProp="label" placeholder="Món"
                                                        options={products.map((p) => ({ value: p.id, label: p.name }))} />
                                                </Form.Item>
                                            </Col>
                                            <Col span={6}>
                                                <Form.Item {...field} name={[field.name, 'discountAmount']} label={null}>
                                                    <InputNumber style={{ width: '100%' }} min={0} placeholder="Giảm (đ)" />
                                                </Form.Item>
                                            </Col>
                                            <Col span={6}>
                                                <Form.Item {...field} name={[field.name, 'discountPercentage']} label={null}>
                                                    <InputNumber style={{ width: '100%' }} min={0} max={100} placeholder="Giảm (%)" />
                                                </Form.Item>
                                            </Col>
                                            <Col span={2}>
                                                <Button danger type="text" onClick={() => remove(field.name)}>X</Button>
                                            </Col>
                                        </Row>
                                    ))}
                                    <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add({ discountAmount: 0, discountPercentage: 0 })}>
                                        Thêm món
                                    </Button>
                                    <Text type="secondary" style={{ display: 'block', marginTop: 6, fontSize: 12 }}>
                                        Nếu nhập cả 2, hệ thống ưu tiên số tiền giảm cố định.
                                    </Text>
                                </>
                            )}
                        </Form.List>
                    </div>
                </Form>
            </Modal>
        </div>
    );
};

export default MenuScheduleList;
