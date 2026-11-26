/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useRef } from 'react';
import {
    Card, Row, Col, DatePicker, Select, Space, Table, Input, Tabs, Tag, Typography,
    message, Button, Popconfirm, Modal, Descriptions, Form, InputNumber, Divider
} from 'antd';
import {
    SearchOutlined, PrinterOutlined, EyeOutlined, EditOutlined, DeleteOutlined, PlusOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import http, { errMsg } from '../../api/http';
import { RANGE_PRESETS } from '../../utils/datePresets';
import InvoiceReceipt, { DEFAULT_SETTINGS, printReceiptNode } from '../../components/InvoiceReceipt';
import PaymentQR from '../../components/PaymentQR';

const { Text } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;

const money = (v) => new Intl.NumberFormat('vi-VN').format(v || 0) + ' đ';
const statusTag = (s) => <Tag color={s === 'COMPLETED' ? 'green' : 'red'}>{s === 'COMPLETED' ? 'Hoàn thành' : 'Đã hủy'}</Tag>;

const InvoiceHistoryReport = () => {
    const [dateRange, setDateRange] = useState([dayjs().subtract(7, 'day'), dayjs()]);
    const [branches, setBranches] = useState([]);
    const [branchId, setBranchId] = useState('all');
    const [searchText, setSearchText] = useState('');
    const [activeTab, setActiveTab] = useState('COMPLETED');
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(false);

    // ---- xem lại hoá đơn ----
    const [current, setCurrent] = useState(null);
    const [currentSettings, setCurrentSettings] = useState(DEFAULT_SETTINGS);
    const [currentBranch, setCurrentBranch] = useState(null);
    const [viewOpen, setViewOpen] = useState(false);
    const settingsCache = useRef({});
    const receiptRef = useRef(null);

    // ---- sửa hoá đơn ----
    const [editOpen, setEditOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [products, setProducts] = useState([]);
    const [tables, setTables] = useState([]);
    const [sources, setSources] = useState([]);
    const [methods, setMethods] = useState([]);
    const [form] = Form.useForm();
    const watchedDetails = Form.useWatch('details', form) || [];

    useEffect(() => {
        http.get('/Branches').then(({ data }) => setBranches(data)).catch(() => {});
        http.get('/OrderSources').then(({ data }) => setSources((data || []).filter((s) => s.isActive))).catch(() => {});
        http.get('/PaymentMethods').then(({ data }) => setMethods((data || []).filter((m) => m.isActive))).catch(() => {});
    }, []);

    const getSettings = async (bid) => {
        if (settingsCache.current[bid]) return settingsCache.current[bid];
        const { data } = await http.get(`/InvoiceSettings/branch/${bid}`).catch(() => ({ data: DEFAULT_SETTINGS }));
        const merged = { ...DEFAULT_SETTINGS, ...data };
        settingsCache.current[bid] = merged;
        return merged;
    };
    const getBranch = async (bid) => {
        const b = branches.find((x) => x.id === bid);
        if (b) return b;
        const { data } = await http.get(`/Branches/${bid}`).catch(() => ({ data: null }));
        return data;
    };

    const loadFull = async (row) => {
        const [{ data: full }, settings, branch] = await Promise.all([
            http.get(`/Orders/${row.id}`),
            getSettings(row.branchId),
            getBranch(row.branchId),
        ]);
        setCurrent(full);
        setCurrentSettings(settings);
        setCurrentBranch(branch);
        return full;
    };

    const viewInvoice = async (row) => {
        try { await loadFull(row); setViewOpen(true); }
        catch (e) { message.error(errMsg(e, 'Không tải được hoá đơn.')); }
    };

    const printInvoice = async (row) => {
        try {
            await loadFull(row);
            setTimeout(() => printReceiptNode(receiptRef.current), 150);
        } catch (e) { message.error(errMsg(e, 'Không in được hoá đơn.')); }
    };

    useEffect(() => { loadOrders(); }, [dateRange, branchId, activeTab]);

    const loadOrders = async () => {
        setLoading(true);
        try {
            const params = { status: activeTab };
            if (dateRange?.[0]) params.from = dateRange[0].format('YYYY-MM-DD');
            if (dateRange?.[1]) params.to = dateRange[1].format('YYYY-MM-DD');
            if (branchId !== 'all') params.branchId = branchId;
            const { data } = await http.get('/Orders', { params });
            setOrders(data.map((o) => ({ ...o, key: o.id })));
        } catch (e) {
            message.error(errMsg(e, 'Không tải được danh sách hóa đơn.'));
        } finally {
            setLoading(false);
        }
    };

    const cancelOrder = async (id) => {
        try {
            await http.post(`/Orders/${id}/cancel`, { reason: 'Hủy từ trang quản trị' });
            message.success('Đã hủy hóa đơn và hoàn kho.');
            setViewOpen(false);
            loadOrders();
        } catch (e) { message.error(errMsg(e)); }
    };

    const deleteOrder = async (id) => {
        try {
            await http.delete(`/Orders/${id}`);
            message.success('Đã xóa hóa đơn khỏi hệ thống.');
            setViewOpen(false);
            loadOrders();
        } catch (e) { message.error(errMsg(e)); }
    };

    // ---------- SỬA ----------
    const openEdit = async (row) => {
        try {
            const reqs = [
                http.get(`/Orders/${row.id}`),
                products.length ? Promise.resolve({ data: null }) : http.get('/Products'),
                http.get('/Tables', { params: { branchId: row.branchId } }).catch(() => ({ data: [] })),
            ];
            const [{ data: full }, prodRes, { data: tbls }] = await Promise.all(reqs);
            if (prodRes.data) setProducts((prodRes.data || []).filter((p) => p.status === 'ACTIVE'));
            setTables(tbls || []);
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
            setEditOpen(true);
        } catch (e) {
            message.error(errMsg(e, 'Không tải được hoá đơn để sửa.'));
        }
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
            setViewOpen(false);
            loadOrders();
        } catch (e) {
            message.error(errMsg(e, 'Không cập nhật được hóa đơn.'));
        } finally { setSaving(false); }
    };

    const watchedBillPct = Form.useWatch('billDiscountPercent', form) || 0;
    const priceOf = (pid) => products.find((p) => p.id === pid)?.price || 0;
    const editGross = watchedDetails.reduce(
        (s, d) => s + (d?.productId ? priceOf(d.productId) * (d?.quantity || 0) : 0), 0);
    const editItemDiscount = watchedDetails.reduce(
        (s, d) => s + (d?.productId ? Math.round(priceOf(d.productId) * (d?.quantity || 0) * (d?.discountPercent || 0) / 100) : 0), 0);
    const editBillDiscount = Math.round((editGross - editItemDiscount) * (watchedBillPct || 0) / 100);
    const editSubtotal = Math.max(0, editGross - editItemDiscount - editBillDiscount);

    const filtered = orders.filter((o) =>
        !searchText || o.orderCode?.toLowerCase().includes(searchText.toLowerCase()));

    const columns = [
        { title: '#', key: 'idx', width: 50, align: 'center', render: (_, __, i) => i + 1 },
        { title: 'Mã hóa đơn', dataIndex: 'orderCode', render: (t) => <Text strong style={{ color: '#1890ff' }}>{t}</Text> },
        { title: 'Nhân viên', dataIndex: 'employeeName' },
        { title: 'Bàn', dataIndex: 'tableName', render: (t) => t || 'Mang về' },
        { title: 'Nguồn', dataIndex: 'orderSourceName' },
        { title: 'PTTT', dataIndex: 'paymentMethodName' },
        { title: 'Số khách', dataIndex: 'customerCount', align: 'center' },
        { title: 'SL món', dataIndex: 'itemCount', align: 'center' },
        { title: 'Giảm giá', dataIndex: 'discountAmount', align: 'right', render: money },
        { title: 'Thành tiền', dataIndex: 'netTotal', align: 'right', render: (v) => <Text strong>{money(v)}</Text> },
        { title: 'Thời gian', dataIndex: 'checkInTime', width: 160, render: (d) => dayjs(d).format('DD/MM/YYYY HH:mm') },
        {
            title: 'Trạng thái', dataIndex: 'status', align: 'center', width: 110,
            render: statusTag,
        },
        {
            title: 'Thao tác', key: 'act', align: 'center', width: 270, fixed: 'right',
            render: (r) => (
                <Space size={0} wrap>
                    <Button size="small" type="text" icon={<EyeOutlined />} onClick={() => viewInvoice(r)}>Xem</Button>
                    <Button size="small" type="text" icon={<PrinterOutlined />} onClick={() => printInvoice(r)}>In</Button>
                    {r.status === 'COMPLETED' && (
                        <Button size="small" type="text" icon={<EditOutlined />} onClick={() => openEdit(r)}>Sửa</Button>
                    )}
                    {r.status === 'COMPLETED' && (
                        <Popconfirm title="Hủy hóa đơn này?" description="Doanh thu ca và tồn kho sẽ được hoàn lại. Đơn vẫn được lưu ở tab Đã hủy."
                            onConfirm={() => cancelOrder(r.id)} okText="Hủy đơn" cancelText="Đóng" okButtonProps={{ danger: true }}>
                            <Button size="small" danger type="text">Hủy</Button>
                        </Popconfirm>
                    )}
                    <Popconfirm title="Xóa hẳn hóa đơn khỏi hệ thống?" description="Dùng cho đơn tạo nhầm. Đơn của khách nên chọn Hủy. Không khôi phục được."
                        onConfirm={() => deleteOrder(r.id)} okText="Xóa" cancelText="Đóng" okButtonProps={{ danger: true }}>
                        <Button size="small" danger type="text" icon={<DeleteOutlined />}>Xóa</Button>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div style={{ padding: 24, background: '#f0f2f5', minHeight: '100vh' }}>
            <Row justify="space-between" align="middle" style={{ marginBottom: 16, background: '#fff', padding: '12px 24px', borderRadius: 8 }}>
                <Col>
                    <Space size="middle">
                        <RangePicker value={dateRange} onChange={setDateRange} format="DD/MM/YYYY"
                            presets={RANGE_PRESETS} allowClear={false} />
                        <Select value={branchId} style={{ width: 200 }} onChange={setBranchId}>
                            <Option value="all">Tất cả cửa hàng</Option>
                            {branches.map((b) => <Option key={b.id} value={b.id}>{b.name}</Option>)}
                        </Select>
                    </Space>
                </Col>
            </Row>

            <Tabs type="card" activeKey={activeTab} onChange={setActiveTab}
                items={[{ key: 'COMPLETED', label: 'Hóa đơn hợp lệ' }, { key: 'CANCELLED', label: 'Hóa đơn đã hủy' }]}
                style={{ marginBottom: 16 }} />

            <Card variant="borderless">
                <Input placeholder="Tìm mã hóa đơn..." prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                    style={{ width: 250, marginBottom: 16 }} value={searchText} onChange={(e) => setSearchText(e.target.value)} allowClear />
                <Table columns={columns} dataSource={filtered} loading={loading}
                    pagination={{ pageSize: 15 }} scroll={{ x: 'max-content', y: 500 }} />
            </Card>

            {/* MODAL XEM LẠI HOÁ ĐƠN — chỉ hiển thị thông tin, không mô phỏng phiếu in */}
            <Modal open={viewOpen} onCancel={() => setViewOpen(false)} width={620} centered
                title={`Hoá đơn ${current?.orderCode || ''}`}
                footer={[
                    current?.status === 'COMPLETED' && (
                        <Button key="edit" icon={<EditOutlined />} onClick={() => { setViewOpen(false); openEdit(current); }}>Sửa</Button>
                    ),
                    <Button key="print" icon={<PrinterOutlined />}
                        onClick={() => printReceiptNode(receiptRef.current)}>In hoá đơn</Button>,
                    current?.status === 'COMPLETED' && (
                        <Popconfirm key="cancel" title="Hủy hóa đơn này?" description="Hoàn doanh thu ca + tồn kho."
                            onConfirm={() => cancelOrder(current.id)} okText="Hủy đơn" cancelText="Đóng" okButtonProps={{ danger: true }}>
                            <Button danger>Hủy hóa đơn</Button>
                        </Popconfirm>
                    ),
                    <Button key="close" type="primary" onClick={() => setViewOpen(false)}>Đóng</Button>,
                ]}>
                {current && (
                    <>
                        <Descriptions column={2} size="small" bordered
                            items={[
                                { label: 'Mã hoá đơn', children: current.orderCode },
                                { label: 'Trạng thái', children: statusTag(current.status) },
                                { label: 'Nhân viên', children: current.employeeName || '—' },
                                { label: 'Bàn', children: current.tableName || 'Mang về' },
                                { label: 'Nguồn đơn', children: current.orderSourceName || '—' },
                                { label: 'Thanh toán', children: current.paymentMethodName || '—' },
                                { label: 'Số khách', children: current.customerCount },
                                { label: 'Giờ vào', children: dayjs(current.checkInTime).format('DD/MM/YYYY HH:mm') },
                                ...(current.paymentReference ? [{ label: 'Nội dung CK', children: current.paymentReference }] : []),
                                ...(current.checkOutTime ? [{ label: 'Cập nhật/kết thúc', children: dayjs(current.checkOutTime).format('DD/MM/YYYY HH:mm') }] : []),
                            ]} />

                        {(current.paymentMethodCode === 'BANK' || current.paymentMethodCode === 'MOMO') && (
                            <div style={{ marginTop: 12, padding: 12, background: '#fafafa', borderRadius: 8 }}>
                                <Text strong>Mã QR thanh toán ({current.paymentMethodName})</Text>
                                <PaymentQR orderId={current.id} method={current.paymentMethodCode} size={170} />
                            </div>
                        )}
                        <Table style={{ marginTop: 12 }} size="small" pagination={false}
                            dataSource={(current.orderDetails || []).map((d, i) => ({ ...d, key: i }))}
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
                                        <Table.Summary.Cell index={1} align="right">{money(current.subTotal)}</Table.Summary.Cell>
                                    </Table.Summary.Row>
                                    {current.itemDiscountAmount > 0 && (
                                        <Table.Summary.Row>
                                            <Table.Summary.Cell index={0} colSpan={3}>Giảm giá món</Table.Summary.Cell>
                                            <Table.Summary.Cell index={1} align="right">- {money(current.itemDiscountAmount)}</Table.Summary.Cell>
                                        </Table.Summary.Row>
                                    )}
                                    {current.billDiscountAmount > 0 && (
                                        <Table.Summary.Row>
                                            <Table.Summary.Cell index={0} colSpan={3}>Giảm hoá đơn ({current.billDiscountPercent}%)</Table.Summary.Cell>
                                            <Table.Summary.Cell index={1} align="right">- {money(current.billDiscountAmount)}</Table.Summary.Cell>
                                        </Table.Summary.Row>
                                    )}
                                    {current.promoDiscountAmount > 0 && (
                                        <Table.Summary.Row>
                                            <Table.Summary.Cell index={0} colSpan={3}>Mã khuyến mãi</Table.Summary.Cell>
                                            <Table.Summary.Cell index={1} align="right">- {money(current.promoDiscountAmount)}</Table.Summary.Cell>
                                        </Table.Summary.Row>
                                    )}
                                    <Table.Summary.Row>
                                        <Table.Summary.Cell index={0} colSpan={3}><b>Thành tiền</b></Table.Summary.Cell>
                                        <Table.Summary.Cell index={1} align="right"><b>{money(current.netTotal)}</b></Table.Summary.Cell>
                                    </Table.Summary.Row>
                                </>
                            )} />
                    </>
                )}
            </Modal>

            {/* MODAL SỬA HOÁ ĐƠN */}
            <Modal open={editOpen} onCancel={() => setEditOpen(false)} width={720} centered
                title={`Sửa hoá đơn ${editing?.orderCode || ''}`}
                okText="Lưu thay đổi" cancelText="Đóng" confirmLoading={saving} onOk={submitEdit}
                mask={{ closable: false }}>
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
                                                    {products.map((p) => (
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
                                <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add({ quantity: 1, discountPercent: 0 })}>
                                    Thêm món
                                </Button>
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

            {/* Node ẩn để in (dùng cho cả nút In ở bảng và trong modal Xem) */}
            <div style={{ position: 'absolute', left: -99999, top: 0 }} aria-hidden>
                <InvoiceReceipt ref={receiptRef} order={current} settings={currentSettings} branch={currentBranch} />
            </div>
        </div>
    );
};

export default InvoiceHistoryReport;
