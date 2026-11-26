/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useRef } from 'react';
import {
    Row, Col, Collapse, Switch, Slider, Input, Button, Select, Space, Typography, message, Radio, Segmented
} from 'antd';
import { PrinterOutlined, ReloadOutlined } from '@ant-design/icons';
import http, { errMsg } from '../../api/http';
import InvoiceReceipt, { DEFAULT_SETTINGS, SAMPLE_ORDER, printReceiptNode } from '../../components/InvoiceReceipt';

const { Title, Text } = Typography;

const TOGGLES = [
    {
        group: 'Bố cục & khung', items: [
            ['showLogo', 'Hiển thị tên / địa chỉ quán (đầu bill)'],
            ['showBorder', 'Hiển thị khung viền hoá đơn'],
        ],
    },
    {
        group: 'Thông tin đơn hàng', items: [
            ['showCashier', 'Hiển thị tên thu ngân'],
            ['showTable', 'Hiển thị bàn'],
            ['showCustomerCount', 'Hiển thị số khách'],
            ['showOrderSource', 'Hiển thị nguồn đơn'],
            ['showCheckInOutTime', 'Hiển thị giờ vào / giờ ra'],
            ['showPaymentMethod', 'Hiển thị phương thức thanh toán'],
        ],
    },
    {
        group: 'Chi tiết món', items: [
            ['showUnit', 'Hiển thị đơn vị tính (ĐVT)'],
            ['showItemNote', 'Hiển thị ghi chú món'],
            ['showItemDiscount', 'Luôn hiển thị dòng chiết khấu'],
            ['showVat', 'Hiển thị dòng thuế VAT'],
        ],
    },
];

const InvoiceTemplate = () => {
    const [branches, setBranches] = useState([]);
    const [branchId, setBranchId] = useState(null);
    const [settings, setSettings] = useState(DEFAULT_SETTINGS);
    const [saving, setSaving] = useState(false);

    const [previewMode, setPreviewMode] = useState('sample'); // sample | real
    const [realOrder, setRealOrder] = useState(null);

    const receiptRef = useRef(null);

    useEffect(() => {
        http.get('/Branches').then(({ data }) => {
            setBranches(data);
            if (data.length) setBranchId(data[0].id);
        }).catch((e) => message.error(errMsg(e, 'Không tải được chi nhánh.')));
    }, []);

    useEffect(() => {
        if (!branchId) return;
        http.get(`/InvoiceSettings/branch/${branchId}`)
            .then(({ data }) => setSettings({ ...DEFAULT_SETTINGS, ...data }))
            .catch((e) => message.error(errMsg(e, 'Không tải được cấu hình.')));
        // nạp 1 hoá đơn gần nhất để xem thử
        http.get('/Orders', { params: { branchId, status: 'COMPLETED' } })
            .then(({ data }) => data[0] && http.get(`/Orders/${data[0].id}`).then(({ data: full }) => setRealOrder(full)))
            .catch(() => setRealOrder(null));
    }, [branchId]);

    const set = (key, value) => setSettings((prev) => ({ ...prev, [key]: value }));

    const save = async () => {
        setSaving(true);
        try {
            await http.put(`/InvoiceSettings/branch/${branchId}`, { ...settings, branchId });
            message.success('Đã lưu cấu hình mẫu hoá đơn.');
        } catch (e) {
            message.error(errMsg(e));
        } finally {
            setSaving(false);
        }
    };

    const reload = () => {
        http.get(`/InvoiceSettings/branch/${branchId}`)
            .then(({ data }) => { setSettings({ ...DEFAULT_SETTINGS, ...data }); message.info('Đã khôi phục về cấu hình đã lưu.'); });
    };

    const branch = branches.find((b) => b.id === branchId);
    const previewOrder = previewMode === 'real' && realOrder ? realOrder : SAMPLE_ORDER;

    const collapseItems = TOGGLES.map((g, gi) => ({
        key: String(gi),
        label: <Text strong style={{ color: '#1890ff' }}>{g.group}</Text>,
        style: { background: '#fafafa', marginBottom: 12, borderRadius: 8, border: '1px solid #f0f0f0' },
        children: g.items.map(([key, label]) => (
            <Row key={key} justify="space-between" align="middle" style={{ marginBottom: 12 }}>
                <Col>{label}</Col>
                <Col><Switch checked={!!settings[key]} onChange={(v) => set(key, v)} /></Col>
            </Row>
        )),
    }));

    return (
        <div style={{ padding: 24, background: '#fff', minHeight: '80vh', borderRadius: 8 }}>
            <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
                <Col>
                    <Space size="middle">
                        <Title level={4} style={{ margin: 0 }}>Cấu hình mẫu hoá đơn</Title>
                        <Select value={branchId} style={{ width: 240 }} onChange={setBranchId}
                            options={branches.map((b) => ({ value: b.id, label: b.name }))} placeholder="Chọn chi nhánh" />
                    </Space>
                </Col>
                <Col>
                    <Space>
                        <Button icon={<ReloadOutlined />} onClick={reload}>Khôi phục</Button>
                        <Button type="primary" loading={saving} onClick={save}>Lưu cấu hình</Button>
                    </Space>
                </Col>
            </Row>

            <Row gutter={32}>
                {/* PREVIEW */}
                <Col xs={24} lg={10}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                        <Segmented value={previewMode} onChange={setPreviewMode}
                            options={[
                                { label: 'Đơn mẫu', value: 'sample' },
                                { label: 'Đơn thật gần nhất', value: 'real', disabled: !realOrder },
                            ]} />
                        <Button icon={<PrinterOutlined />} onClick={() => printReceiptNode(receiptRef.current)}>In thử</Button>
                    </div>
                    <div style={{ background: '#f0f2f5', padding: 20, borderRadius: 8, overflowX: 'auto' }}>
                        <InvoiceReceipt ref={receiptRef} order={previewOrder} settings={settings} branch={branch} />
                    </div>
                </Col>

                {/* SETTINGS */}
                <Col xs={24} lg={14}>
                    <Row gutter={16} style={{ marginBottom: 16 }}>
                        <Col span={12}>
                            <div style={{ marginBottom: 6 }}>Khổ giấy</div>
                            <Radio.Group value={settings.paperWidthMm} onChange={(e) => set('paperWidthMm', e.target.value)}
                                optionType="button" buttonStyle="solid"
                                options={[{ label: '58 mm', value: 58 }, { label: '80 mm', value: 80 }]} />
                        </Col>
                        <Col span={12}>
                            <div style={{ marginBottom: 6 }}>Cỡ chữ: <Text style={{ color: '#1890ff' }}>{settings.fontScale}%</Text></div>
                            <Slider min={70} max={140} value={settings.fontScale} onChange={(v) => set('fontScale', v)} />
                        </Col>
                    </Row>

                    <Row gutter={16} style={{ marginBottom: 16 }}>
                        <Col span={12}>
                            <div style={{ marginBottom: 6 }}>Dòng đầu bill (tên / địa chỉ quán)</div>
                            <Input.TextArea rows={3} value={settings.headerText}
                                placeholder="Để trống = tự lấy từ thông tin chi nhánh"
                                onChange={(e) => set('headerText', e.target.value)} />
                        </Col>
                        <Col span={12}>
                            <div style={{ marginBottom: 6 }}>Dòng cuối bill</div>
                            <Input.TextArea rows={3} value={settings.footerText}
                                onChange={(e) => set('footerText', e.target.value)} />
                        </Col>
                    </Row>

                    <Collapse defaultActiveKey={['0', '1', '2']} ghost expandIconPlacement="end" items={collapseItems} />
                </Col>
            </Row>
        </div>
    );
};

export default InvoiceTemplate;
