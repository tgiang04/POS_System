/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
    Row, Col, Card, Form, Input, Switch, Select, Button, Typography, Space, message, Divider, InputNumber, Alert
} from 'antd';
import { SaveOutlined, BankOutlined, WalletOutlined } from '@ant-design/icons';
import http, { errMsg, getBranchId } from '../../api/http';
import PaymentQR from '../../components/PaymentQR';

const { Title, Text, Paragraph } = Typography;

const PaymentConfig = () => {
    const [branches, setBranches] = useState([]);
    const [branchId, setBranchId] = useState(getBranchId() || null);
    const [banks, setBanks] = useState([]);
    const [form] = Form.useForm();
    const [saving, setSaving] = useState(false);
    const [loaded, setLoaded] = useState(false);

    const bankEnabled = Form.useWatch('bankEnabled', form);
    const momoEnabled = Form.useWatch('momoEnabled', form);
    const bankBin = Form.useWatch('bankBin', form);
    const bankAccountNo = Form.useWatch('bankAccountNo', form);
    const momoPhone = Form.useWatch('momoPhone', form);

    useEffect(() => {
        http.get('/Branches').then(({ data }) => {
            setBranches(data);
            if (!branchId && data.length) setBranchId(data[0].id);
        }).catch(() => {});
        http.get('/Banks', { params: { activeOnly: true } })
            .then(({ data }) => setBanks(data)).catch(() => {});
    }, []);

    useEffect(() => {
        if (!branchId) return;
        setLoaded(false);
        http.get(`/Payments/config/branch/${branchId}`)
            .then(({ data }) => {
                form.setFieldsValue({
                    bankEnabled: data.bankEnabled,
                    bankBin: data.bankBin || undefined,
                    bankName: data.bankName || undefined,
                    bankAccountNo: data.bankAccountNo || undefined,
                    bankAccountName: data.bankAccountName || undefined,
                    momoEnabled: data.momoEnabled,
                    momoPhone: data.momoPhone || undefined,
                    momoName: data.momoName || undefined,
                });
                setLoaded(true);
            })
            .catch((e) => message.error(errMsg(e, 'Không tải được cấu hình.')));
    }, [branchId]);

    const save = async () => {
        let v;
        try { v = await form.validateFields(); }
        catch { message.warning('Vui lòng điền đủ thông tin bắt buộc.'); return; }
        setSaving(true);
        try {
            const bank = banks.find((b) => b.bin === v.bankBin);
            await http.put(`/Payments/config/branch/${branchId}`, {
                branchId,
                bankEnabled: !!v.bankEnabled,
                bankBin: v.bankBin || null,
                bankName: bank ? bank.shortName : (v.bankName || null),
                bankAccountNo: v.bankAccountNo || null,
                bankAccountName: v.bankAccountName || null,
                momoEnabled: !!v.momoEnabled,
                momoPhone: v.momoPhone || null,
                momoName: v.momoName || null,
            });
            message.success('Đã lưu cấu hình thanh toán.');
        } catch (e) {
            message.error(errMsg(e, 'Không lưu được cấu hình.'));
        } finally { setSaving(false); }
    };

    return (
        <div style={{ padding: 24, background: '#f0f2f5', minHeight: '100vh' }}>
            <Row justify="space-between" align="middle" style={{ marginBottom: 16, background: '#fff', padding: '12px 24px', borderRadius: 8 }}>
                <Col><Title level={4} style={{ margin: 0 }}>Cấu hình thanh toán QR</Title></Col>
                <Col>
                    <Space>
                        <Select value={branchId} style={{ width: 240 }} onChange={setBranchId}
                            options={branches.map((b) => ({ value: b.id, label: b.name }))} />
                        <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={save}>Lưu</Button>
                    </Space>
                </Col>
            </Row>

            <Alert type="info" showIcon style={{ marginBottom: 16 }}
                message="Mã QR sẽ tự sinh theo đúng số tiền của từng hoá đơn"
                description="Khi khách chọn Chuyển khoản hoặc MoMo ở màn hình bán hàng, hệ thống hiện mã QR đã gắn sẵn số tiền + nội dung. Khách chỉ cần quét và bấm xác nhận, không phải nhập tay." />

            <Form form={form} layout="vertical">
                <Row gutter={16}>
                    <Col xs={24} lg={14}>
                        <Card title={<><BankOutlined /> Chuyển khoản ngân hàng (VietQR)</>} variant="borderless" style={{ marginBottom: 16 }}
                            extra={<Form.Item name="bankEnabled" valuePropName="checked" noStyle><Switch /></Form.Item>}>
                            <Form.Item name="bankBin" label="Ngân hàng"
                                rules={bankEnabled ? [{ required: true, message: 'Chọn ngân hàng' }] : []}
                                extra={<span style={{ fontSize: 12 }}>Thiếu ngân hàng? Thêm tại <Link to="/restaurants/banks">Danh mục ngân hàng</Link>.</span>}>
                                <Select showSearch optionFilterProp="label" placeholder="Chọn ngân hàng"
                                    disabled={!bankEnabled}
                                    options={banks.map((b) => ({ value: b.bin, label: `${b.shortName} — ${b.name}` }))} />
                            </Form.Item>
                            <Form.Item name="bankAccountNo" label="Số tài khoản"
                                rules={bankEnabled ? [{ required: true, message: 'Nhập số tài khoản' }, { pattern: /^\d{6,19}$/, message: 'Chỉ gồm chữ số' }] : []}>
                                <Input disabled={!bankEnabled} placeholder="VD: 1021391139" />
                            </Form.Item>
                            <Form.Item name="bankAccountName" label="Tên chủ tài khoản (in hoa, không dấu)"
                                rules={bankEnabled ? [{ required: true, message: 'Nhập tên chủ tài khoản' }] : []}>
                                <Input disabled={!bankEnabled} placeholder="VD: NGUYEN VAN A"
                                    onChange={(e) => form.setFieldValue('bankAccountName', e.target.value.toUpperCase())} />
                            </Form.Item>
                        </Card>

                        <Card title={<><WalletOutlined /> Ví MoMo</>} variant="borderless"
                            extra={<Form.Item name="momoEnabled" valuePropName="checked" noStyle><Switch /></Form.Item>}>
                            <Paragraph type="secondary" style={{ fontSize: 13 }}>
                                Dùng số điện thoại đăng ký MoMo cá nhân. Khách mở app MoMo → Quét mã.
                                Nếu app MoMo của khách không đọc được mã này, có thể dùng mã QR ngân hàng (app MoMo quét được VietQR).
                            </Paragraph>
                            <Form.Item name="momoPhone" label="Số điện thoại MoMo"
                                rules={momoEnabled ? [{ required: true, message: 'Nhập SĐT MoMo' }, { pattern: /^0\d{8,10}$/, message: 'SĐT không hợp lệ' }] : []}>
                                <Input disabled={!momoEnabled} placeholder="VD: 0901234567" />
                            </Form.Item>
                            <Form.Item name="momoName" label="Tên chủ ví (không dấu)">
                                <Input disabled={!momoEnabled} placeholder="VD: NGUYEN VAN A" />
                            </Form.Item>
                        </Card>
                    </Col>

                    <Col xs={24} lg={10}>
                        <Card title="Xem thử mã QR (số tiền mẫu 90.000đ)" variant="borderless">
                            {!loaded ? <Text type="secondary">Đang tải...</Text> : (
                                <Space orientation="vertical" size="large" style={{ width: '100%' }}>
                                    {bankEnabled && bankBin && bankAccountNo ? (
                                        <div>
                                            <Text strong>Chuyển khoản</Text>
                                            <PaymentQR branchId={branchId} method="BANK" amount={90000} description="XEM THU" size={200} />
                                        </div>
                                    ) : <Text type="secondary">Bật & điền thông tin ngân hàng để xem thử.</Text>}
                                    <Divider style={{ margin: '4px 0' }} />
                                    {momoEnabled && momoPhone ? (
                                        <div>
                                            <Text strong>MoMo</Text>
                                            <PaymentQR branchId={branchId} method="MOMO" amount={90000} description="XEM THU" size={200} />
                                        </div>
                                    ) : <Text type="secondary">Bật & điền SĐT MoMo để xem thử.</Text>}
                                    <Text type="secondary" style={{ fontSize: 12 }}>Lưu cấu hình trước khi xem thử để mã QR cập nhật đúng.</Text>
                                </Space>
                            )}
                        </Card>
                    </Col>
                </Row>
            </Form>
        </div>
    );
};

export default PaymentConfig;
