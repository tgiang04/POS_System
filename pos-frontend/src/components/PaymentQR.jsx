/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { Spin, Typography, Button, Alert, Space, message } from 'antd';
import { CopyOutlined, ReloadOutlined } from '@ant-design/icons';
import http, { errMsg } from '../api/http';

const { Text } = Typography;
const money = (v) => new Intl.NumberFormat('vi-VN').format(v || 0) + ' đ';

// Hiển thị mã QR thanh toán (đã gắn sẵn số tiền) cho 1 lần bán hàng.
// props: branchId, method ('BANK' | 'MOMO'), amount, description, orderId (tuỳ chọn — xem lại hoá đơn)
export default function PaymentQR({ branchId, method, amount, description, orderId, size = 220 }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState('');

    const load = async () => {
        if (!method || (method !== 'BANK' && method !== 'MOMO')) return;
        setLoading(true); setErr('');
        try {
            const res = orderId
                ? await http.get(`/Payments/qr/order/${orderId}`, { params: { method } })
                : await http.get('/Payments/qr', { params: { branchId, method, amount, description } });
            setData(res.data);
        } catch (e) {
            setErr(errMsg(e, 'Không tạo được mã QR.'));
            setData(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); /* eslint-disable-next-line */ }, [branchId, method, amount, description, orderId]);

    const copy = (txt, label) => {
        navigator.clipboard?.writeText(txt).then(
            () => message.success(`Đã sao chép ${label}`),
            () => message.warning('Trình duyệt không cho sao chép')
        );
    };

    if (loading) return <div style={{ textAlign: 'center', padding: 24 }}><Spin tip="Đang tạo mã QR..." /></div>;

    if (err) {
        return (
            <Alert type="warning" showIcon message={err}
                description={
                    <Button size="small" icon={<ReloadOutlined />} onClick={load} style={{ marginTop: 8 }}>Thử lại</Button>
                } />
        );
    }

    if (!data) return null;

    return (
        <div style={{ textAlign: 'center' }}>
            <img src={data.qrImage} alt="Mã QR thanh toán"
                style={{ width: size, height: size, border: '1px solid #eee', borderRadius: 8, background: '#fff' }} />

            <div style={{ marginTop: 10 }}>
                <Text type="secondary">Số tiền</Text>
                <div><Text strong style={{ fontSize: 22, color: '#1890ff' }}>{money(data.amount)}</Text></div>
            </div>

            <Space orientation="vertical" size={2} style={{ marginTop: 8, fontSize: 13 }}>
                {data.method === 'BANK' && (
                    <>
                        <div>{data.bankName} — <Text strong>{data.accountNo}</Text>
                            <Button type="link" size="small" icon={<CopyOutlined />} onClick={() => copy(data.accountNo, 'số tài khoản')} /></div>
                        <div>{data.accountName}</div>
                    </>
                )}
                {data.method === 'MOMO' && (
                    <div>Ví MoMo — <Text strong>{data.momoPhone}</Text> {data.accountName ? `(${data.accountName})` : ''}</div>
                )}
                <div>
                    Nội dung: <Text strong>{data.description}</Text>
                    <Button type="link" size="small" icon={<CopyOutlined />} onClick={() => copy(data.description, 'nội dung')} />
                </div>
            </Space>

            <div style={{ marginTop: 6, color: '#8c8c8c', fontSize: 12 }}>{data.note}</div>
        </div>
    );
}
