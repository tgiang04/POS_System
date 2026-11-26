/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
    Card, Row, Col, Typography, Space, Button, Table, Tabs, Statistic, Switch,
    Input, DatePicker, Tag, message, Modal, InputNumber, Empty, Descriptions,
    Form, Divider, Popconfirm, Select
} from 'antd';
import {
    ClockCircleOutlined, DollarOutlined, FileTextOutlined,
    CheckCircleOutlined, StopOutlined, SearchOutlined, ReloadOutlined, EyeOutlined,
    PrinterOutlined, EditOutlined, DeleteOutlined, PlusOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import http, { errMsg, getSession } from '../../api/http';
import InvoiceReceipt, { DEFAULT_SETTINGS, printReceiptNode } from '../../components/InvoiceReceipt';

const { Text } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;

const money = (v) => new Intl.NumberFormat('vi-VN').format(v || 0) + ' đ';
const statusTag = (s) => <Tag color={s === 'COMPLETED' ? 'green' : 'red'}>{s === 'COMPLETED' ? 'Hoàn thành' : 'Đã hủy'}</Tag>;

const POSRestaurantManagement = () => {
    const { branchId, employeeId, employeeName, role } = getSession();
    // Mọi nhân viên (thu ngân + quản lý) đều được xem / sửa / hủy / xóa hóa đơn.
    const canManage = true;

    const [shift, setShift] = useState(null);
    const [invoices, setInvoices] = useState([]);
    const [products, setProducts] = useState([]);
    const [searchText, setSearchText] = useState('');
    const [range, setRange] = useState([dayjs().startOf('day'), dayjs().endOf('day')]);
    const [loading, setLoading] = useState(false);

    const [closeOpen, setCloseOpen] = useState(false);
    const [actualCash, setActualCash] = useState(0);

    // xem lại hoá đơn
    const [viewOrder, setViewOrder] = useState(null);
    const [invSettings, setInvSettings] = useState(DEFAULT_SETTINGS);
    const [branchInfo, setBranchInfo] = useState(null);
    const receiptRef = useRef(null);

    // sửa hoá đơn
    const [editOpen, setEditOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [tables, setTables] = useState([]);
    const [sources, setSources] = useState([]);
    const [methods, setMethods] = useState([]);
    const [form] = Form.useForm();
    const watchedDetails = Form.useWatch('details', form) || [];

    useEffect(() => {
        if (!branchId) return;
        http.get(`/InvoiceSettings/branch/${branchId}`).then(({ data }) => setInvSettings({ ...DEFAULT_SETTINGS, ...data })).catch(() => {});
        http.get(`/Branches/${branchId}`).then(({ data }) => setBranchInfo(data)).catch(() => {});
        http.get('/Tables', { params: { branchId } }).then(({ data }) => setTables(data || [])).catch(() => {});
        http.get('/OrderSources').then(({ data }) => setSources((data || []).filter((s) => s.isActive))).catch(() => {});
        http.get('/PaymentMethods').then(({ data }) => setMethods((data || []).filter((m) => m.isActive))).catch(() => {});
    }, [branchId]);

    const openInvoice = async (row) => {
        try {
            const { data } = await http.get(`/Orders/${row.id}`);
            setViewOrder(data);
        } catch (e) { message.error(errMsg(e, 'Không tải được hoá đơn.')); }
    };

    const loadShift = useCallback(async () => {
        if (!branchId) return;
        try {
            const { data } = await http.get('/Shifts', { params: { branchId, employeeId } });
            const open = (data || []).find((s) => s.status === 'OPEN')
                || (data || []).sort((a, b) => new Date(b.openTime) - new Date(a.openTime))[0];
            setShift(open || null);
        } catch { setShift(null); }
    }, [branchId, employeeId]);

    const loadInvoices = useCallback(async () => {
        if (!branchId) return;
        setLoading(true);
        try {
            const params = { branchId, status: 'COMPLETED' };
            if (range?.[0]) params.from = range[0].format('YYYY-MM-DD');
            if (range?.[1]) params.to = range[1].format('YYYY-MM-DD');
            const { data } = await http.get('/Orders', { params });
            setInvoices(data.map((o) => ({ ...o, key: o.id })));
        } catch (e) {
            message.error(errMsg(e, 'Không tải được danh sách hoá đơn.'));
        } finally { setLoading(false); }
    }, [branchId, range]);

    const loadProducts = useCallback(async () => {
        try {
            const { data } = await http.get('/Products');
            setProducts(data.filter((p) => p.status !== 'DELETED').map((p) => ({ ...p, key: p.id })));
        } catch { /* im lặng */ }
    }, []);

    useEffect(() => { loadShift(); loadProducts(); }, [loadShift, loadProducts]);
    useEffect(() => { loadInvoices(); }, [loadInvoices]);

    const refreshAll = () => { loadShift(); loadInvoices(); loadProducts(); message.success('Đã làm mới số liệu.'); };

    const toggleProduct = async (p) => {
        try {
            const { data } = await http.put(`/Products/${p.id}/toggle-status`, {});
            setProducts((prev) => prev.map((x) => (x.id === p.id ? { ...x, status: data.status } : x)));
            message.success(`"${p.name}" → ${data.status === 'ACTIVE' ? 'Còn hàng' : 'Tạm ngưng'}`);
        } catch (e) { message.error(errMsg(e)); }
    };

    const closeShift = async () => {
        if (!shift) return;
        try {
            const { data } = await http.post(`/Shifts/${shift.id}/close`, { actualEndingBalance: actualCash || 0 });
            message.success(`Đã chốt ca. Doanh thu: ${money(data.netRevenue)}, lệch két: ${money(data.difference)}`);
            setCloseOpen(false);
            loadShift();
        } catch (e) { message.error(errMsg(e)); }
    };

    // ---------- SỬA / XÓA hoá đơn ----------
    const activeProducts = products.filter((p) => p.status === 'ACTIVE');

    const openEdit = async (row) => {
        try {
            const { data: full } = await http.get(`/Orders/${row.id}`);
            setEditing(full);
            form.setFieldsValue({
                tableId: full.tableId || undefined,
                orderSourceId: full.orderSourceId || undefined,
                paymentMethodId: full.paymentMethodId || undefined,
                customerCount: full.customerCount || 1,
                billDiscountPercent: full.billDiscountPercent || 0,
                details: (full.orderDetails || []).map((d) => ({
                    productId: d.productId, quantity: d.quantity, note: d.note || undefined,
                    discountPercent: d.discountPercent || 0,
                })),
            });
            setViewOrder(null);
            setEditOpen(true);
        } catch (e) { message.error(errMsg(e, 'Không tải được hoá đơn để sửa.')); }
    };

    const submitEdit = async () => {
        let vals;
        try { vals = await form.validateFields(); }
        catch { message.warning('Vui lòng chọn món và nhập số lượng hợp lệ cho từng dòng.'); return; }
        if (!vals.details?.length) { message.warning('Hóa đơn phải có ít nhất 1 món.'); return; }
        setSaving(true);
        try {
            const { data } = await http.put(`/Orders/${editing.id}`, {
                tableId: vals.tableId || null,
                orderSourceId: vals.orderSourceId || null,
                paymentMethodId: vals.paymentMethodId || null,
                customerCount: vals.customerCount || 1,
                billDiscountPercent: Number(vals.billDiscountPercent) || 0,
                details: vals.details.map((d) => ({
                    productId: d.productId, quantity: d.quantity, note: d.note || null,
                    discountPercent: Number(d.discountPercent) || 0,
                })),
            });
            message.success('Đã cập nhật hóa đơn.');
            (data?.inventoryWarnings || []).forEach((w) => message.warning(w));
            setEditOpen(false);
            loadInvoices();
            loadShift();
        } catch (e) {
            message.error(errMsg(e, 'Không cập nhật được hóa đơn.'));
        } finally { setSaving(false); }
    };

    const deleteInvoice = async (id) => {
        try {
            await http.delete(`/Orders/${id}`);
            message.success('Đã xóa hóa đơn khỏi hệ thống.');
            setViewOrder(null);
            loadInvoices();
            loadShift();
        } catch (e) { message.error(errMsg(e)); }
    };

    const cancelInvoice = async (id) => {
        try {
            await http.post(`/Orders/${id}/cancel`, { reason: 'Hủy tại màn hình nhà hàng' });
            message.success('Đã hủy hóa đơn và hoàn kho.');
            setViewOrder(null);
            loadInvoices();
            loadShift();
        } catch (e) { message.error(errMsg(e)); }
    };

    const watchedBillPct = Form.useWatch('billDiscountPercent', form) || 0;
    const priceOf = (pid) => products.find((p) => p.id === pid)?.price || 0;
    const editGross = watchedDetails.reduce(
        (s, d) => s + (d?.productId ? priceOf(d.productId) * (d?.quantity || 0) : 0), 0);
    const editItemDiscount = watchedDetails.reduce(
        (s, d) => s + (d?.productId ? Math.round(priceOf(d.productId) * (d?.quantity || 0) * (d?.discountPercent || 0) / 100) : 0), 0);
    const editBillDiscount = Math.round((editGross - editItemDiscount) * (watchedBillPct || 0) / 100);
    const editSubtotal = Math.max(0, editGross - editItemDiscount - editBillDiscount);

    const filteredProducts = products.filter((p) => p.name.toLowerCase().includes(searchText.toLowerCase()));
    const revenue = shift?.netRevenue || 0;
    const expectedCash = (shift?.startingBalance || 0) + revenue;

    const invoiceActions = (r) => (
        <Space size={0} wrap>
            <Button size="small" type="link" icon={<EyeOutlined />} onClick={() => openInvoice(r)}>Xem</Button>
            {canManage && <Button size="small" type="link" icon={<EditOutlined />} onClick={() => openEdit(r)}>Sửa</Button>}
            {canManage && (
                <Popconfirm title="Hủy hóa đơn này?" description="Hoàn doanh thu ca + tồn kho. Đơn được lưu ở lịch sử hủy."
                    onConfirm={() => cancelInvoice(r.id)} okText="Hủy đơn" cancelText="Đóng" okButtonProps={{ danger: true }}>
                    <Button size="small" type="link" danger>Hủy</Button>
                </Popconfirm>
            )}
            {canManage && (
                <Popconfirm title="Xóa hẳn hóa đơn?" description="Dùng cho đơn tạo nhầm. Không khôi phục được."
                    onConfirm={() => deleteInvoice(r.id)} okText="Xóa" cancelText="Đóng" okButtonProps={{ danger: true }}>
                    <Button size="small" type="link" danger icon={<DeleteOutlined />}>Xóa</Button>
                </Popconfirm>
            )}
        </Space>
    );

    return (
        <div style={{ padding: 24, height: 'calc(100vh - 120px)', overflowY: 'auto' }} className="hide-scrollbar">
            <Tabs
                defaultActiveKey="shift"
                type="card"
                size="large"
                items={[
                    {
                        key: 'shift',
                        label: 'Thông tin ca làm việc',
                        children: !shift ? (
                            <Empty description="Chưa có ca làm việc. Vào màn hình bán hàng để mở ca." />
                        ) : (
                            <div>
                                <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
                                    <Col xs={12} lg={6}>
                                        <Card variant="borderless" style={{ background: '#e6f7ff', borderRadius: 12 }}>
                                            <Statistic title={<Text strong>Số dư đầu ca</Text>} value={shift.startingBalance} suffix="đ"
                                                groupSeparator="." styles={{ content: { color: '#0050b3', fontSize: 20, whiteSpace: 'nowrap' } }} />
                                            <Text style={{ fontSize: 12, color: '#8c8c8c' }}>
                                                <ClockCircleOutlined /> Mở ca: {dayjs(shift.openTime).format('DD/MM HH:mm')}
                                            </Text>
                                        </Card>
                                    </Col>
                                    <Col xs={12} lg={6}>
                                        <Card variant="borderless" style={{ background: '#f6ffed', borderRadius: 12 }}>
                                            <Statistic title={<Text strong>Doanh thu ca (net)</Text>} value={revenue} suffix="đ"
                                                groupSeparator="." styles={{ content: { color: '#389e0d', fontSize: 20, whiteSpace: 'nowrap' } }} />
                                            <Text style={{ fontSize: 12, color: '#8c8c8c' }}><FileTextOutlined /> {shift.totalOrders} hoá đơn</Text>
                                        </Card>
                                    </Col>
                                    <Col xs={12} lg={6}>
                                        <Card variant="borderless" style={{ background: '#fff7e6', borderRadius: 12 }}>
                                            <Statistic title={<Text strong>Tiền dự kiến trong két</Text>} value={expectedCash} suffix="đ"
                                                groupSeparator="." styles={{ content: { color: '#d46b08', fontSize: 20, whiteSpace: 'nowrap' } }} />
                                            <Text style={{ fontSize: 12, color: '#8c8c8c' }}><DollarOutlined /> Đầu ca + doanh thu</Text>
                                        </Card>
                                    </Col>
                                    <Col xs={12} lg={6}>
                                        <Card variant="borderless" style={{ background: '#f9f0ff', borderRadius: 12 }}>
                                            <Statistic title={<Text strong>Trạng thái</Text>}
                                                value={shift.status === 'OPEN' ? 'Đang mở ca' : 'Đã chốt'}
                                                styles={{ content: { color: shift.status === 'OPEN' ? '#531dab' : '#8c8c8c', fontSize: 20 } }} />
                                        </Card>
                                    </Col>
                                </Row>

                                <Card title="Chi tiết ca hiện tại" variant="borderless" style={{ borderRadius: 12 }}>
                                    <Row gutter={24} align="middle">
                                        <Col span={16}>
                                            <Space orientation="vertical" size="middle">
                                                <div><Text strong>Mã ca:</Text> <Tag color="blue">{shift.shiftCode}</Tag></div>
                                                <div><Text strong>Thu ngân:</Text> {employeeName || '—'}</div>
                                                <div><Text strong>Trạng thái:</Text>{' '}
                                                    <Tag color={shift.status === 'OPEN' ? 'green' : 'default'}>
                                                        {shift.status === 'OPEN' ? 'Đang mở ca' : 'Đã chốt'}
                                                    </Tag>
                                                </div>
                                            </Space>
                                        </Col>
                                        <Col span={8} style={{ textAlign: 'right' }}>
                                            <Space>
                                                <Button size="large" icon={<ReloadOutlined />} onClick={refreshAll}>Làm mới</Button>
                                                <Button type="primary" size="large" danger disabled={shift.status !== 'OPEN'}
                                                    onClick={() => { setActualCash(expectedCash); setCloseOpen(true); }}>
                                                    Bàn giao & Chốt ca
                                                </Button>
                                            </Space>
                                        </Col>
                                    </Row>
                                </Card>
                            </div>
                        ),
                    },
                    {
                        key: 'invoices',
                        label: 'Tra cứu hoá đơn',
                        children: (
                            <Card variant="borderless" style={{ borderRadius: 12 }}>
                                <Space size="middle" style={{ marginBottom: 16 }}>
                                    <RangePicker value={range} onChange={setRange} format="DD/MM/YYYY" />
                                    <Input placeholder="Mã hoá đơn / bàn..." prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                                        style={{ width: 220 }} value={searchText} onChange={(e) => setSearchText(e.target.value)} allowClear />
                                    <Button icon={<ReloadOutlined />} onClick={loadInvoices}>Làm mới</Button>
                                </Space>
                                <Table
                                    dataSource={invoices.filter((o) =>
                                        !searchText ||
                                        o.orderCode?.toLowerCase().includes(searchText.toLowerCase()) ||
                                        (o.tableName || '').toLowerCase().includes(searchText.toLowerCase()))}
                                    loading={loading}
                                    pagination={{ pageSize: 8 }}
                                    scroll={{ x: 'max-content' }}
                                    columns={[
                                        { title: 'Mã hoá đơn', dataIndex: 'orderCode', render: (t) => <Text strong style={{ color: '#1890ff' }}>{t}</Text> },
                                        { title: 'Thời gian', dataIndex: 'checkInTime', render: (d) => dayjs(d).format('DD/MM/YYYY HH:mm') },
                                        { title: 'Bàn', dataIndex: 'tableName', render: (t) => t || 'Mang về' },
                                        { title: 'Nguồn', dataIndex: 'orderSourceName' },
                                        { title: 'PTTT', dataIndex: 'paymentMethodName' },
                                        { title: 'Tổng tiền', dataIndex: 'netTotal', align: 'right', render: (v) => <Text strong>{money(v)}</Text> },
                                        { title: 'Trạng thái', dataIndex: 'status', align: 'center', render: () => <Tag color="green">Hoàn thành</Tag> },
                                        { title: 'Thao tác', key: 'act', align: 'center', width: canManage ? 260 : 90, fixed: 'right', render: (r) => invoiceActions(r) },
                                    ]}
                                />
                            </Card>
                        ),
                    },
                    {
                        key: 'products',
                        label: 'Tắt / bật sản phẩm (hết hàng)',
                        children: (
                            <Card variant="borderless" style={{ borderRadius: 12 }}>
                                <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
                                    <Col>
                                        <Input placeholder="Tìm sản phẩm..." prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                                            style={{ width: 250 }} value={searchText} onChange={(e) => setSearchText(e.target.value)} allowClear />
                                    </Col>
                                    <Col><Text type="secondary">Gạt công tắc để ẩn / hiện món trên màn hình bán hàng ngay lập tức.</Text></Col>
                                </Row>
                                <Table
                                    dataSource={filteredProducts}
                                    pagination={{ pageSize: 10 }}
                                    columns={[
                                        { title: 'Mã món', dataIndex: 'code', width: 120 },
                                        { title: 'Tên món', dataIndex: 'name', render: (t) => <Text strong>{t}</Text> },
                                        { title: 'Nhóm món', dataIndex: 'categoryName' },
                                        { title: 'Giá bán', dataIndex: 'price', align: 'right', render: money },
                                        {
                                            title: 'Trạng thái bán', dataIndex: 'status', align: 'center', width: 220,
                                            render: (status, record) => {
                                                const on = status === 'ACTIVE';
                                                return (
                                                    <Space>
                                                        <Switch checked={on} onChange={() => toggleProduct(record)}
                                                            checkedChildren={<CheckCircleOutlined />} unCheckedChildren={<StopOutlined />}
                                                            style={{ background: on ? '#52c41a' : '#ff4d4f' }} />
                                                        <Text style={{ color: on ? '#52c41a' : '#ff4d4f', fontWeight: 600 }}>
                                                            {on ? 'Đang bán' : 'Tạm ngưng'}
                                                        </Text>
                                                    </Space>
                                                );
                                            },
                                        },
                                    ]}
                                />
                            </Card>
                        ),
                    },
                ]}
            />

            <Modal title="Bàn giao & Chốt ca" open={closeOpen} onOk={closeShift}
                onCancel={() => setCloseOpen(false)} okText="Chốt ca" cancelText="Huỷ" okButtonProps={{ danger: true }}>
                <p>Doanh thu ca: <b>{money(revenue)}</b> ({shift?.totalOrders || 0} hoá đơn)</p>
                <p>Tiền dự kiến trong két: <b>{money(expectedCash)}</b></p>
                <div style={{ marginBottom: 6 }}>Tiền mặt thực tế đếm được:</div>
                <InputNumber style={{ width: '100%' }} min={0} value={actualCash}
                    onChange={(v) => setActualCash(v || 0)}
                    step={1000} controls={false} suffix="đ"
                    formatter={(v) => (v == null || v === '' ? '' : `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.'))}
                    parser={(v) => (v || '').replace(/\./g, '')} />
            </Modal>

            {/* XEM LẠI HOÁ ĐƠN — chỉ hiển thị thông tin */}
            <Modal open={!!viewOrder} onCancel={() => setViewOrder(null)} width={600} centered
                title={`Hoá đơn ${viewOrder?.orderCode || ''}`}
                footer={[
                    canManage && viewOrder?.status === 'COMPLETED' && (
                        <Button key="e" icon={<EditOutlined />} onClick={() => openEdit(viewOrder)}>Sửa</Button>
                    ),
                    <Button key="p" icon={<PrinterOutlined />} onClick={() => printReceiptNode(receiptRef.current)}>In</Button>,
                    <Button key="c" type="primary" onClick={() => setViewOrder(null)}>Đóng</Button>,
                ]}>
                {viewOrder && (
                    <>
                        <Descriptions column={2} size="small" bordered
                            items={[
                                { label: 'Mã hoá đơn', children: viewOrder.orderCode },
                                { label: 'Trạng thái', children: statusTag(viewOrder.status) },
                                { label: 'Thu ngân', children: viewOrder.employeeName || '—' },
                                { label: 'Bàn', children: viewOrder.tableName || 'Mang về' },
                                { label: 'Nguồn đơn', children: viewOrder.orderSourceName || '—' },
                                { label: 'Thanh toán', children: viewOrder.paymentMethodName || '—' },
                                { label: 'Số khách', children: viewOrder.customerCount },
                                { label: 'Giờ vào', children: dayjs(viewOrder.checkInTime).format('DD/MM/YYYY HH:mm') },
                            ]} />
                        <Table style={{ marginTop: 12 }} size="small" pagination={false}
                            dataSource={(viewOrder.orderDetails || []).map((d, i) => ({ ...d, key: i }))}
                            columns={[
                                {
                                    title: 'Món', dataIndex: 'productName',
                                    render: (t, r) => <>{t}{r.unitName ? <Text type="secondary"> ({r.unitName})</Text> : null}
                                        {(r.discountPercent || 0) > 0 ? <Text type="danger" style={{ fontSize: 12 }}> (giảm {r.discountPercent}%)</Text> : null}
                                        {r.note ? <div style={{ fontStyle: 'italic', color: '#8c8c8c', fontSize: 12 }}>+ {r.note}</div> : null}</>,
                                },
                                { title: 'SL', dataIndex: 'quantity', align: 'center', width: 45 },
                                { title: 'Đơn giá', dataIndex: 'unitPrice', align: 'right', render: money },
                                { title: 'Thành tiền', dataIndex: 'subTotal', align: 'right', render: money },
                            ]}
                            summary={() => (
                                <>
                                    <Table.Summary.Row>
                                        <Table.Summary.Cell index={0} colSpan={3}>Tạm tính</Table.Summary.Cell>
                                        <Table.Summary.Cell index={1} align="right">{money(viewOrder.subTotal)}</Table.Summary.Cell>
                                    </Table.Summary.Row>
                                    {viewOrder.itemDiscountAmount > 0 && (
                                        <Table.Summary.Row>
                                            <Table.Summary.Cell index={0} colSpan={3}>Giảm giá món</Table.Summary.Cell>
                                            <Table.Summary.Cell index={1} align="right">- {money(viewOrder.itemDiscountAmount)}</Table.Summary.Cell>
                                        </Table.Summary.Row>
                                    )}
                                    {viewOrder.billDiscountAmount > 0 && (
                                        <Table.Summary.Row>
                                            <Table.Summary.Cell index={0} colSpan={3}>Giảm hoá đơn ({viewOrder.billDiscountPercent}%)</Table.Summary.Cell>
                                            <Table.Summary.Cell index={1} align="right">- {money(viewOrder.billDiscountAmount)}</Table.Summary.Cell>
                                        </Table.Summary.Row>
                                    )}
                                    {viewOrder.promoDiscountAmount > 0 && (
                                        <Table.Summary.Row>
                                            <Table.Summary.Cell index={0} colSpan={3}>Mã khuyến mãi</Table.Summary.Cell>
                                            <Table.Summary.Cell index={1} align="right">- {money(viewOrder.promoDiscountAmount)}</Table.Summary.Cell>
                                        </Table.Summary.Row>
                                    )}
                                    <Table.Summary.Row>
                                        <Table.Summary.Cell index={0} colSpan={3}><b>Thành tiền</b></Table.Summary.Cell>
                                        <Table.Summary.Cell index={1} align="right"><b>{money(viewOrder.netTotal)}</b></Table.Summary.Cell>
                                    </Table.Summary.Row>
                                </>
                            )} />
                    </>
                )}
            </Modal>

            {/* SỬA HOÁ ĐƠN */}
            <Modal open={editOpen} onCancel={() => setEditOpen(false)} width={720} centered
                title={`Sửa hoá đơn ${editing?.orderCode || ''}`}
                okText="Lưu thay đổi" cancelText="Đóng" confirmLoading={saving} onOk={submitEdit} mask={{ closable: false }}>
                <Form form={form} layout="vertical" style={{ marginTop: 8 }}>
                    <Row gutter={12}>
                        <Col span={8}>
                            <Form.Item name="tableId" label="Bàn">
                                <Select allowClear placeholder="Mang về" showSearch optionFilterProp="children">
                                    {tables.map((t) => <Option key={t.id} value={t.id}>{t.name}</Option>)}
                                </Select>
                            </Form.Item>
                        </Col>
                        <Col span={8}>
                            <Form.Item name="orderSourceId" label="Nguồn đơn">
                                <Select allowClear placeholder="Chọn nguồn">
                                    {sources.map((s) => <Option key={s.id} value={s.id}>{s.name}</Option>)}
                                </Select>
                            </Form.Item>
                        </Col>
                        <Col span={8}>
                            <Form.Item name="paymentMethodId" label="Phương thức thanh toán">
                                <Select allowClear placeholder="Chọn PTTT">
                                    {methods.map((m) => <Option key={m.id} value={m.id}>{m.name}</Option>)}
                                </Select>
                            </Form.Item>
                        </Col>
                    </Row>
                    <Row gutter={12}>
                        <Col span={8}>
                            <Form.Item name="customerCount" label="Số khách">
                                <InputNumber min={1} style={{ width: '100%' }} />
                            </Form.Item>
                        </Col>
                        <Col span={8}>
                            <Form.Item name="billDiscountPercent" label="Giảm giá cả hoá đơn (%)">
                                <InputNumber min={0} max={100} style={{ width: '100%' }} suffix="%" />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Divider titlePlacement="left" style={{ margin: '4px 0 12px' }}>Danh sách món</Divider>
                    <Row gutter={8} style={{ marginBottom: 4, fontSize: 12, color: '#8c8c8c', fontWeight: 600 }}>
                        <Col span={9}>Món</Col><Col span={4}>Số lượng</Col><Col span={4}>Giảm %</Col><Col span={5}>Ghi chú</Col><Col span={2} />
                    </Row>
                    <Form.List name="details">
                        {(fields, { add, remove }) => (
                            <>
                                {fields.map(({ key, name, ...rest }) => (
                                    <Row key={key} gutter={8} align="baseline" style={{ marginBottom: 4 }}>
                                        <Col span={9}>
                                            <Form.Item {...rest} name={[name, 'productId']} rules={[{ required: true, message: 'Chọn món' }]}>
                                                <Select showSearch optionFilterProp="children" placeholder="Chọn món">
                                                    {activeProducts.map((p) => (
                                                        <Option key={p.id} value={p.id}>{p.name} — {money(p.price)}</Option>
                                                    ))}
                                                </Select>
                                            </Form.Item>
                                        </Col>
                                        <Col span={4}>
                                            <Form.Item {...rest} name={[name, 'quantity']} rules={[{ required: true, message: 'SL' }, { type: 'number', min: 1, message: '≥ 1' }]}>
                                                <InputNumber min={1} style={{ width: '100%' }} placeholder="SL" />
                                            </Form.Item>
                                        </Col>
                                        <Col span={4}>
                                            <Form.Item {...rest} name={[name, 'discountPercent']} initialValue={0}>
                                                <InputNumber min={0} max={100} style={{ width: '100%' }} placeholder="0" />
                                            </Form.Item>
                                        </Col>
                                        <Col span={5}>
                                            <Form.Item {...rest} name={[name, 'note']}>
                                                <Input placeholder="Ghi chú" />
                                            </Form.Item>
                                        </Col>
                                        <Col span={2}>
                                            <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(name)} />
                                        </Col>
                                    </Row>
                                ))}
                                <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add({ quantity: 1, discountPercent: 0 })}>Thêm món</Button>
                            </>
                        )}
                    </Form.List>

                    <div style={{ textAlign: 'right', marginTop: 12, fontSize: 13 }}>
                        <div><Text type="secondary">Tạm tính: </Text>{money(editGross)}</div>
                        {editItemDiscount > 0 && <div><Text type="secondary">Giảm giá món: </Text><Text type="danger">-{money(editItemDiscount)}</Text></div>}
                        {editBillDiscount > 0 && <div><Text type="secondary">Giảm hoá đơn: </Text><Text type="danger">-{money(editBillDiscount)}</Text></div>}
                        <div style={{ marginTop: 4 }}><Text type="secondary">Thành tiền (chưa gồm mã KM & lịch thực đơn): </Text>
                            <Text strong style={{ fontSize: 16 }}>{money(editSubtotal)}</Text></div>
                    </div>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                        Giá và khuyến mãi cuối cùng do máy chủ chốt lại. Tồn kho sẽ tự trừ/hoàn theo món mới.
                    </Text>
                </Form>
            </Modal>

            {/* Node ẩn để in hoá đơn */}
            <div style={{ position: 'absolute', left: -99999, top: 0 }} aria-hidden>
                <InvoiceReceipt ref={receiptRef} order={viewOrder} settings={invSettings} branch={branchInfo} />
            </div>
        </div>
    );
};

export default POSRestaurantManagement;
