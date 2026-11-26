/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useMemo } from 'react';
import {
    Table, Button, Space, Row, Col, Typography, Tag, message, Modal, Form,
    Select, InputNumber, Input, Tabs, DatePicker, Alert
} from 'antd';
import { PlusOutlined, ReloadOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import http, { errMsg, getBranchId } from '../../api/http';

const { Text } = Typography;
const { RangePicker } = DatePicker;

const TXN_TYPES = [
    { value: 'IMPORT', label: 'Nhập mua hàng (+)' },
    { value: 'IMPORT_ADJUST', label: 'Kiểm kê tăng (+)' },
    { value: 'EXPORT_ADJUST', label: 'Kiểm kê giảm (-)' },
    { value: 'EXPORT_CANCEL', label: 'Hỏng / hủy (-)' },
    { value: 'EXPORT_USAGE', label: 'Tiêu hao khác (-)' },
];
const TYPE_LABEL = {
    IMPORT: 'Nhập mua', IMPORT_ADJUST: 'Kiểm kê tăng', IMPORT_RETURN: 'Hoàn kho (hủy đơn)',
    EXPORT_SALE: 'Xuất bán', EXPORT_ADJUST: 'Kiểm kê giảm', EXPORT_CANCEL: 'Hỏng/hủy', EXPORT_USAGE: 'Tiêu hao',
};
const TYPE_COLOR = {
    IMPORT: 'green', IMPORT_ADJUST: 'green', IMPORT_RETURN: 'cyan',
    EXPORT_SALE: 'orange', EXPORT_ADJUST: 'red', EXPORT_CANCEL: 'red', EXPORT_USAGE: 'volcano',
};
const fmt = (v) => new Intl.NumberFormat('vi-VN').format(v ?? 0);

const InventoryStock = () => {
    const [branches, setBranches] = useState([]);
    const [branchId, setBranchId] = useState(getBranchId() || null);

    const [stocks, setStocks] = useState([]);
    const [txns, setTxns] = useState([]);
    const [ingredients, setIngredients] = useState([]);
    const [loading, setLoading] = useState(false);

    const [modalOpen, setModalOpen] = useState(false);
    const [form] = Form.useForm();
    const txnType = Form.useWatch('transactionType', form);
    const isImport = txnType === 'IMPORT';
    const isIncrease = txnType === 'IMPORT' || txnType === 'IMPORT_ADJUST';
    const [range, setRange] = useState([dayjs().subtract(7, 'day'), dayjs()]);

    useEffect(() => {
        http.get('/Branches').then(({ data }) => {
            setBranches(data);
            if (!branchId && data.length) setBranchId(data[0].id);
        }).catch(() => {});
        http.get('/Ingredients', { params: { status: 'ACTIVE' } })
            .then(({ data }) => setIngredients(data)).catch(() => {});
    }, []);

    const loadStocks = async () => {
        if (!branchId) return;
        setLoading(true);
        try {
            const { data } = await http.get('/Inventory/stocks', { params: { branchId } });
            setStocks(data.map((x, i) => ({ ...x, key: i })));
        } catch (e) {
            message.error(errMsg(e, 'Không tải được tồn kho.'));
        } finally { setLoading(false); }
    };

    const loadTxns = async () => {
        if (!branchId) return;
        try {
            const params = { branchId };
            if (range?.[0]) params.from = range[0].format('YYYY-MM-DD');
            if (range?.[1]) params.to = range[1].format('YYYY-MM-DD');
            const { data } = await http.get('/Inventory/transactions', { params });
            setTxns(data.map((x) => ({ ...x, key: x.id })));
        } catch (e) { /* im lặng */ }
    };

    useEffect(() => { loadStocks(); loadTxns(); }, [branchId]);
    useEffect(() => { loadTxns(); }, [range]);

    const openCreate = () => {
        form.resetFields();
        form.setFieldsValue({ transactionType: 'IMPORT', lines: [{ ingredientId: undefined, quantity: undefined, price: 0 }] });
        setModalOpen(true);
    };

    const submitTxn = async () => {
        try {
            const v = await form.validateFields();
            const payload = {
                branchId,
                transactionType: v.transactionType,
                note: v.note,
                details: (v.lines || []).map((l) => ({
                    ingredientId: l.ingredientId,
                    quantity: l.quantity,
                    price: l.price || 0,
                })),
            };
            const { data } = await http.post('/Inventory/transaction', payload);
            message.success(`${data.message} (${data.transactionCode})`);
            if (data.warnings?.length) data.warnings.forEach((w) => message.warning(w));
            setModalOpen(false);
            loadStocks(); loadTxns();
        } catch (e) {
            if (e?.errorFields) return;
            message.error(errMsg(e));
        }
    };

    const stockColumns = [
        { title: 'Loại', dataIndex: 'itemType', width: 110, render: (t) => <Tag>{t === 'INGREDIENT' ? 'Nguyên liệu' : 'Sản phẩm'}</Tag> },
        { title: 'Mã', dataIndex: 'itemCode', width: 120 },
        { title: 'Tên', dataIndex: 'itemName', render: (t) => <Text strong>{t}</Text> },
        { title: 'ĐVT', dataIndex: 'unitName', width: 80 },
        { title: 'Tồn hiện tại', dataIndex: 'currentQuantity', align: 'right', width: 130, render: (v) => fmt(v) },
        { title: 'Tồn tối thiểu', dataIndex: 'minQuantity', align: 'right', width: 130, render: (v) => fmt(v) },
        {
            title: 'Cảnh báo', dataIndex: 'isLow', width: 120, align: 'center',
            render: (low) => (low ? <Tag color="red">Sắp hết</Tag> : <Tag color="green">Đủ</Tag>),
        },
    ];

    const txnColumns = [
        { title: 'Mã phiếu', dataIndex: 'transactionCode', width: 190 },
        { title: 'Loại', dataIndex: 'transactionType', width: 150, render: (t) => <Tag color={TYPE_COLOR[t]}>{TYPE_LABEL[t] || t}</Tag> },
        { title: 'Thời gian', dataIndex: 'transactionDate', width: 170, render: (d) => dayjs(d).format('DD/MM/YYYY HH:mm') },
        {
            title: 'Chi tiết', dataIndex: 'details',
            render: (ds) => (ds || []).map((d, i) => (
                <div key={i} style={{ fontSize: 13 }}>
                    {d.itemName} — <b>{fmt(d.quantity)}</b> {d.unitName}
                    {d.price ? ` @ ${fmt(d.price)}` : ''}
                </div>
            )),
        },
        { title: 'Ghi chú', dataIndex: 'note', width: 200 },
    ];

    return (
        <div style={{ padding: 24, background: '#fff', minHeight: '80vh', borderRadius: 8 }}>
            <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
                <Col>
                    <Space size="middle">
                        <Typography.Title level={4} style={{ margin: 0 }}>Kho hàng</Typography.Title>
                        <Select value={branchId} style={{ width: 240 }} onChange={setBranchId}
                            options={branches.map((b) => ({ value: b.id, label: b.name }))} />
                    </Space>
                </Col>
                <Col>
                    <Space>
                        <Button icon={<ReloadOutlined />} onClick={() => { loadStocks(); loadTxns(); }}>Làm mới</Button>
                        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Tạo phiếu nhập / xuất</Button>
                    </Space>
                </Col>
            </Row>

            <Tabs
                items={[
                    {
                        key: 'stock', label: 'Tồn kho hiện tại',
                        children: <Table columns={stockColumns} dataSource={stocks} loading={loading}
                            pagination={{ pageSize: 20 }} scroll={{ x: 'max-content' }} size="middle" />,
                    },
                    {
                        key: 'history', label: 'Lịch sử phiếu kho',
                        children: (
                            <>
                                <Space style={{ marginBottom: 12 }}>
                                    <RangePicker value={range} onChange={setRange} format="DD/MM/YYYY" />
                                </Space>
                                <Table columns={txnColumns} dataSource={txns}
                                    pagination={{ pageSize: 15 }} scroll={{ x: 'max-content' }} size="middle" />
                            </>
                        ),
                    },
                ]}
            />

            <Modal title="Tạo phiếu nhập / xuất kho" open={modalOpen} onOk={submitTxn}
                onCancel={() => setModalOpen(false)} okText="Lưu phiếu" cancelText="Hủy" width={720} centered>
                <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="transactionType" label="Loại phiếu" rules={[{ required: true }]}
                                tooltip="Phiếu (+) làm tăng tồn kho (nhập mua, kiểm kê thừa). Phiếu (-) làm giảm tồn kho (kiểm kê thiếu, hỏng/hủy, tiêu hao).">
                                <Select options={TXN_TYPES} />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="note" label="Ghi chú"
                                tooltip="Lý do / nguồn của phiếu để tra cứu về sau. Không bắt buộc.">
                                <Input placeholder="VD: Nhập hàng đầu tuần từ NCC A" />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Alert
                        type="info"
                        showIcon
                        style={{ marginBottom: 12 }}
                        message="Cách nhập từng dòng nguyên liệu"
                        description={
                            <ul style={{ margin: 0, paddingLeft: 18 }}>
                                <li><b>Nguyên liệu</b>: chọn nguyên liệu cần {isIncrease ? 'nhập vào' : 'trừ khỏi'} kho.</li>
                                <li><b>Số lượng</b>: khối lượng {isIncrease ? 'nhập thêm' : 'xuất ra'}, tính theo đơn vị của nguyên liệu (vd: 5000 nếu đơn vị là <i>ml</i>, 20 nếu đơn vị là <i>kg</i>).</li>
                                <li>
                                    <b>Đơn giá nhập</b>: giá mua vào cho <i>một đơn vị</i> nguyên liệu (vd: 30 đ/ml).{' '}
                                    {isImport
                                        ? 'Hệ thống sẽ dùng giá này để cập nhật lại giá vốn của nguyên liệu.'
                                        : 'Chỉ dùng cho phiếu "Nhập mua hàng" — với loại phiếu hiện tại có thể để trống.'}
                                </li>
                            </ul>
                        }
                    />

                    <Row gutter={8} style={{ marginBottom: 4, fontSize: 12, color: '#8c8c8c', fontWeight: 600 }}>
                        <Col span={11}>Nguyên liệu</Col>
                        <Col span={6}>Số lượng (theo ĐVT)</Col>
                        <Col span={5}>Đơn giá nhập (đ / 1 ĐVT)</Col>
                        <Col span={2} />
                    </Row>

                    <Form.List name="lines">
                        {(fields, { add, remove }) => (
                            <>
                                {fields.map(({ key, ...field }) => (
                                    <Row gutter={8} key={key} align="middle">
                                        <Col span={11}>
                                            <Form.Item {...field} name={[field.name, 'ingredientId']}
                                                rules={[{ required: true, message: 'Chọn nguyên liệu' }]}>
                                                <Select showSearch optionFilterProp="label" placeholder="Chọn nguyên liệu"
                                                    options={ingredients.map((i) => ({ value: i.id, label: `${i.name} (${i.unitName})` }))} />
                                            </Form.Item>
                                        </Col>
                                        <Col span={6}>
                                            <Form.Item {...field} name={[field.name, 'quantity']}
                                                rules={[{ required: true, message: 'Nhập số lượng' }, { type: 'number', min: 0.001, message: '> 0' }]}>
                                                <InputNumber style={{ width: '100%' }} min={0} placeholder="vd: 5000" />
                                            </Form.Item>
                                        </Col>
                                        <Col span={5}>
                                            <Form.Item {...field} name={[field.name, 'price']}>
                                                <InputNumber style={{ width: '100%' }} min={0} placeholder={isImport ? 'vd: 30' : 'không bắt buộc'}
                                                    formatter={(v) => (v == null || v === '' ? '' : `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.'))}
                                                    parser={(v) => (v || '').replace(/\./g, '')} />
                                            </Form.Item>
                                        </Col>
                                        <Col span={2}>
                                            <Button danger type="text" onClick={() => remove(field.name)}>X</Button>
                                        </Col>
                                    </Row>
                                ))}
                                <Button type="dashed" block icon={<PlusOutlined />}
                                    onClick={() => add({ quantity: undefined, price: 0 })}>Thêm dòng</Button>
                            </>
                        )}
                    </Form.List>
                </Form>
            </Modal>
        </div>
    );
};

export default InventoryStock;
