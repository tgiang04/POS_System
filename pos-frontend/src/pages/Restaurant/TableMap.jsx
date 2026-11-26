/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { Button, Select, Space, Row, Col, Typography, Spin, message, Modal, Form, Input, Popconfirm } from 'antd';
import { SettingOutlined, DeleteOutlined, PlusOutlined, EditOutlined } from '@ant-design/icons';
import http, { errMsg } from '../../api/http';

const { Title, Text } = Typography;
const { Option } = Select;

const TableMap = () => {
    const [loading, setLoading] = useState(false);

    // Dữ liệu bộ lọc
    const [branches, setBranches] = useState([]);
    const [selectedBranch, setSelectedBranch] = useState(null);

    const [areas, setAreas] = useState([]);
    const [selectedArea, setSelectedArea] = useState('all');

    const [tables, setTables] = useState([]);

    // State cho Modal Thêm/Sửa Bàn
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingTable, setEditingTable] = useState(null);
    const [form] = Form.useForm();

    // ==========================================
    // 1. LẤY DỮ LIỆU BAN ĐẦU (CHI NHÁNH)
    // ==========================================
    useEffect(() => {
        fetchBranches();
    }, []);

    const fetchBranches = async () => {
        try {
            const { data } = await http.get('/Branches');
            setBranches(data);
            if (data.length > 0) setSelectedBranch(data[0].id);
        } catch (error) {
            message.error("Lỗi khi tải chi nhánh.");
        }
    };

    // ==========================================
    // 2. LẤY KHU VỰC VÀ BÀN KHI CHỌN CHI NHÁNH
    // ==========================================
    useEffect(() => {
        if (selectedBranch) {
            fetchAreasAndTables(selectedBranch);
        }
    }, [selectedBranch]);

    const fetchAreasAndTables = async (branchId) => {
        setLoading(true);
        try {
            const [areaRes, tableRes] = await Promise.all([
                http.get('/Areas', { params: { branchId } }),
                http.get('/Tables', { params: { branchId } }),
            ]);
            setAreas(areaRes.data);
            setSelectedArea('all');
            setTables(tableRes.data);
        } catch (error) {
            message.error(errMsg(error, 'Không tải được sơ đồ bàn.'));
        } finally {
            setLoading(false);
        }
    };

    // ==========================================
    // 3. XỬ LÝ LỌC BÀN THEO KHU VỰC ĐANG CHỌN
    // ==========================================
    const filteredTables = selectedArea === 'all'
        ? tables
        : tables.filter(t => t.areaId === selectedArea);

    // ==========================================
    // 4. CÁC HÀM CRUD (THÊM / SỬA / XÓA)
    // ==========================================
    const handleAdd = () => {
        setEditingTable(null);
        form.resetFields();
        if (selectedArea !== 'all') {
            form.setFieldsValue({ areaId: selectedArea });
        }
        setIsModalVisible(true);
    };

    const handleEdit = (table) => {
        setEditingTable(table);
        form.setFieldsValue(table);
        setIsModalVisible(true);
    };

    const handleDelete = async (id) => {
        try {
            await http.delete(`/Tables/${id}`);
            message.success('Đã xóa bàn!');
            fetchAreasAndTables(selectedBranch);
        } catch (error) {
            message.error(errMsg(error, 'Lỗi khi xóa bàn.'));
        }
    };

    const handleSave = async () => {
        try {
            const values = await form.validateFields();
            if (editingTable) {
                await http.put(`/Tables/${editingTable.id}`, {
                    name: values.name,
                    areaId: values.areaId,
                    isActive: values.isActive ?? true,
                });
                message.success('Cập nhật bàn thành công!');
            } else {
                await http.post('/Tables', {
                    code: values.code,
                    name: values.name,
                    areaId: values.areaId,
                    isActive: values.isActive ?? true,
                });
                message.success('Tạo bàn mới thành công!');
            }
            setIsModalVisible(false);
            fetchAreasAndTables(selectedBranch);
        } catch (error) {
            if (error?.errorFields) return;
            message.error(errMsg(error));
        }
    };

    return (
        <div style={{ padding: 24, background: '#fff', minHeight: '80vh', borderRadius: 8 }}>
            {/* 1. THANH BỘ LỌC TRÊN CÙNG */}
            <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
                <Col>
                    <Space size="middle">
                        <Title level={4} style={{ margin: 0, marginRight: 16 }}>Sơ đồ bàn</Title>

                        {/* Dropdown Chi nhánh */}
                        <Select
                            value={selectedBranch}
                            style={{ width: 220 }}
                            onChange={(val) => setSelectedBranch(val)}
                        >
                            {branches.map(b => (
                                <Option key={b.id} value={b.id}>{b.name}</Option>
                            ))}
                        </Select>

                        {/* Dropdown Khu vực */}
                        <Select
                            value={selectedArea}
                            style={{ width: 150 }}
                            onChange={(val) => setSelectedArea(val)}
                        >
                            <Option value="all">Tất cả khu vực</Option>
                            {areas.map(a => (
                                <Option key={a.id} value={a.id}>{a.name}</Option>
                            ))}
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
                            style={{ background: '#1bcedf', borderColor: '#1bcedf' }}
                        >
                            Tạo bàn mới
                        </Button>
                    </Space>
                </Col>
            </Row>

            {/* 2. THANH TAB KHU VỰC (RENDER ĐỘNG TỪ API) */}
            <Row justify="start" align="middle" style={{ borderBottom: '1px solid #f0f0f0', paddingBottom: 16, marginBottom: 24, overflowX: 'auto', flexWrap: 'nowrap' }}>
                <Space size="middle">
                    <Text strong style={{ color: '#8c8c8c', fontSize: 16, marginRight: 8 }}>Khu vực:</Text>

                    <Button
                        shape="round"
                        onClick={() => setSelectedArea('all')}
                        style={{
                            background: selectedArea === 'all' ? '#1890ff' : '#f5f5f5',
                            color: selectedArea === 'all' ? '#fff' : '#000',
                            border: 'none', fontWeight: 'bold', padding: '0 20px', height: 36
                        }}
                    >
                        TẤT CẢ
                    </Button>

                    {areas.map(area => (
                        <Button
                            key={area.id}
                            shape="round"
                            onClick={() => setSelectedArea(area.id)}
                            style={{
                                background: selectedArea === area.id ? '#5b247a' : '#f5f5f5',
                                color: selectedArea === area.id ? '#fff' : '#000',
                                border: 'none', fontWeight: 'bold', padding: '0 20px', height: 36
                            }}
                        >
                            {area.name?.toUpperCase()}
                        </Button>
                    ))}
                </Space>
            </Row>

            {/* 3. LƯỚI SƠ ĐỒ BÀN */}
            <Spin spinning={loading}>
                <Row gutter={[24, 24]}>
                    {filteredTables.length > 0 ? filteredTables.map(table => {
                        // Tìm tên khu vực dựa vào areaId của bàn
                        const areaObj = areas.find(a => a.id === table.areaId);
                        const areaName = areaObj ? areaObj.name : (table.areaName || 'KHU VỰC CHUNG');

                        return (
                            <Col xs={12} sm={8} md={6} lg={4} key={table.id}>
                                <div style={{
                                    position: 'relative', // Để đặt các nút Sửa/Xóa tuyệt đối (absolute) bên trong
                                    background: '#e6f7ff',
                                    borderRadius: '16px',
                                    padding: '16px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                                    cursor: 'pointer',
                                    transition: 'all 0.3s'
                                }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.transform = 'translateY(-4px)';
                                        e.currentTarget.querySelector('.action-buttons').style.opacity = '1';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.transform = 'translateY(0)';
                                        e.currentTarget.querySelector('.action-buttons').style.opacity = '0';
                                    }}
                                >
                                    {/* NÚT SỬA & XÓA (ẨN KHI KHÔNG TRỎ CHUỘT) */}
                                    <div className="action-buttons" style={{ position: 'absolute', top: 8, right: 8, opacity: 0, transition: 'opacity 0.2s', display: 'flex', gap: 4 }}>
                                        <Button size="small" type="text" icon={<EditOutlined style={{ color: '#1890ff' }} />} onClick={(e) => { e.stopPropagation(); handleEdit(table); }} />
                                        <Popconfirm title="Xóa bàn này?" onConfirm={(e) => { e.stopPropagation(); handleDelete(table.id); }} onCancel={(e) => e.stopPropagation()}>
                                            <Button size="small" type="text" icon={<DeleteOutlined style={{ color: '#ff4d4f' }} />} onClick={(e) => e.stopPropagation()} />
                                        </Popconfirm>
                                    </div>

                                    <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', marginBottom: 16, marginTop: 8 }}>
                                        <Text strong style={{ fontSize: 18 }}>{table.name || table.number}</Text>
                                        <Text type="secondary">{table.code}</Text>
                                    </div>
                                    <div style={{
                                        background: '#b5f5ec',
                                        padding: '4px 12px',
                                        borderRadius: '12px',
                                        fontSize: '11px',
                                        fontWeight: '600',
                                        color: '#08979c',
                                        textAlign: 'center',
                                        width: '100%',
                                        overflow: 'hidden',
                                        whiteSpace: 'nowrap',
                                        textOverflow: 'ellipsis'
                                    }}>
                                        {areaName.toUpperCase()}
                                    </div>
                                </div>
                            </Col>
                        );
                    }) : (
                        <div style={{ width: '100%', textAlign: 'center', padding: '50px 0', color: '#bfbfbf' }}>
                            Không có bàn nào trong khu vực này.
                        </div>
                    )}
                </Row>
            </Spin>

            {/* HỘP THOẠI (MODAL) THÊM / SỬA BÀN */}
            <Modal
                title={editingTable ? "Cập nhật thông tin Bàn" : "Thêm Bàn mới"}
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
                    name="tableForm"
                    style={{ marginTop: 24 }}
                >
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item
                                name="code"
                                label="Mã bàn (Code)"
                                rules={[{ required: true, message: 'Vui lòng nhập mã!' }]}
                            >
                                <Input placeholder="VD: BAN_01, VIP_1..." disabled={!!editingTable} />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="name"
                                label="Tên / Số bàn"
                                rules={[{ required: true, message: 'Vui lòng nhập tên bàn!' }]}
                            >
                                <Input placeholder="VD: Bàn số 1, Bàn VIP..." />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Form.Item
                        name="areaId"
                        label="Thuộc khu vực"
                        rules={[{ required: true, message: 'Vui lòng chọn khu vực!' }]}
                    >
                        <Select placeholder="-- Chọn khu vực --">
                            {areas.map(a => (
                                <Option key={a.id} value={a.id}>{a.name}</Option>
                            ))}
                        </Select>
                    </Form.Item>

                    <Form.Item name="isActive" label="Trạng thái" initialValue={true}>
                        <Select
                            options={[{ value: true, label: 'Đang hoạt động' }, { value: false, label: 'Tạm ẩn' }]}
                        />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default TableMap;