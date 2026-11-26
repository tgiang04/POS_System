/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useRef } from 'react';
import {
    Layout, Row, Col, Card, Typography, Space, Button, Input, Divider, Modal,
    message, Select, InputNumber, Empty
} from 'antd';
import {
    ArrowLeftOutlined, SearchOutlined, UserOutlined,
    PlusOutlined, MinusOutlined, DeleteOutlined,
    QrcodeOutlined, DollarOutlined, BankOutlined, CheckCircleOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import http, { errMsg, getSession } from '../../api/http';
import InvoiceReceipt, { DEFAULT_SETTINGS, printReceiptNode } from '../../components/InvoiceReceipt';
import PaymentQR from '../../components/PaymentQR';

const { Header, Content, Sider } = Layout;
const { Title, Text } = Typography;
const { Option, OptGroup } = Select;

const formatCurrency = (value) => new Intl.NumberFormat('vi-VN').format(value || 0);

const POSOrderScreen = () => {
    const navigate = useNavigate();
    const { branchId, employeeId, employeeName } = getSession();
    const orderSourceId = localStorage.getItem('posOrderSourceId') || null;
    const orderSourceName = localStorage.getItem('posOrderSourceName') || '';

    // Dữ liệu đồng bộ
    const [categories, setCategories] = useState([{ id: 'ALL', name: 'TẤT CẢ' }]);
    const [products, setProducts] = useState([]);
    const [areas, setAreas] = useState([]);
    const [paymentMethods, setPaymentMethods] = useState([]);

    // Ca làm việc
    const [shiftId, setShiftId] = useState(null);
    const [shiftModalOpen, setShiftModalOpen] = useState(false);
    const [startingBalance, setStartingBalance] = useState(0);

    // Bán hàng
    const [activeCategory, setActiveCategory] = useState('ALL');
    const [cart, setCart] = useState([]);
    const [tableId, setTableId] = useState(undefined);
    const [guests, setGuests] = useState(1);
    const [promoCode, setPromoCode] = useState('');
    const [promoDiscount, setPromoDiscount] = useState(0);
    const [billDiscountPercent, setBillDiscountPercent] = useState(0); // % giảm trên tổng hoá đơn

    // Thanh toán
    const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
    const [paymentMethodId, setPaymentMethodId] = useState(null);
    const [customerGiven, setCustomerGiven] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const [paymentRef, setPaymentRef] = useState('');   // nội dung CK tự sinh cho lần thanh toán này

    // In hoá đơn
    const [invoiceSettings, setInvoiceSettings] = useState(DEFAULT_SETTINGS);
    const [branchInfo, setBranchInfo] = useState(null);
    const [printOrder, setPrintOrder] = useState(null);
    const receiptRef = useRef(null);

    useEffect(() => {
        if (!branchId) {
            message.error('Tài khoản chưa gắn chi nhánh. Vui lòng đăng nhập lại.');
            navigate('/login');
            return;
        }
        fetchInitialData();
        checkOpenShift();
    }, []);

    const fetchInitialData = async () => {
        try {
            const [catRes, menuRes, mapRes, pmRes, invRes, brRes] = await Promise.all([
                http.get('/Categories'),
                http.get('/Products/menu', { params: { branchId } }),
                http.get(`/Areas/branch/${branchId}/map`),
                http.get('/PaymentMethods'),
                http.get(`/InvoiceSettings/branch/${branchId}`).catch(() => ({ data: DEFAULT_SETTINGS })),
                http.get(`/Branches/${branchId}`).catch(() => ({ data: null })),
            ]);
            setCategories([{ id: 'ALL', name: 'TẤT CẢ' }, ...catRes.data]);
            setProducts(menuRes.data);
            setAreas(mapRes.data || []);
            setInvoiceSettings({ ...DEFAULT_SETTINGS, ...invRes.data });
            setBranchInfo(brRes.data);
            const pms = (pmRes.data || []).filter((p) => p.isActive);
            setPaymentMethods(pms);
            setPaymentMethodId(pms.find((p) => p.code === 'CASH')?.id ?? pms[0]?.id ?? null);
        } catch (e) {
            message.error(errMsg(e, 'Không đồng bộ được dữ liệu bán hàng.'));
        }
    };

    const checkOpenShift = async () => {
        try {
            const { data } = await http.get('/Shifts', { params: { branchId, employeeId } });
            const open = (data || []).find((s) => s.status === 'OPEN');
            if (open) setShiftId(open.id);
            else setShiftModalOpen(true);
        } catch {
            setShiftModalOpen(true);
        }
    };

    const openShift = async () => {
        try {
            const { data } = await http.post('/Shifts/open', {
                employeeId, branchId, startingBalance: startingBalance || 0,
            });
            setShiftId(data.shiftId);
            setShiftModalOpen(false);
            message.success('Đã mở ca làm việc.');
        } catch (e) {
            message.error(errMsg(e, 'Không mở được ca.'));
        }
    };

    const filteredProducts = activeCategory === 'ALL'
        ? products
        : products.filter((p) => p.categoryId === activeCategory);

    const addToCart = (product) => {
        if (product.isAvailable === false) { message.warning(`"${product.name}" đã hết nguyên liệu.`); return; }
        setCart((prev) => {
            const i = prev.findIndex((x) => x.id === product.id);
            if (i >= 0) {
                const c = [...prev]; c[i] = { ...c[i], quantity: c[i].quantity + 1 }; return c;
            }
            return [...prev, { id: product.id, name: product.name, price: product.price, quantity: 1 }];
        });
    };
    const updateQuantity = (index, delta) => {
        setCart((prev) => {
            const c = [...prev];
            c[index] = { ...c[index], quantity: c[index].quantity + delta };
            if (c[index].quantity <= 0) c.splice(index, 1);
            return c;
        });
    };
    const removeCartItem = (index) => setCart((prev) => prev.filter((_, i) => i !== index));
    const setItemDiscount = (index, pct) => setCart((prev) => {
        const c = [...prev];
        c[index] = { ...c[index], discountPercent: Math.min(100, Math.max(0, pct || 0)) };
        return c;
    });

    // ---- Tính tiền: giá gốc -> giảm từng món -> giảm tổng hoá đơn -> giảm mã KM ----
    const lineGross = (it) => it.price * it.quantity;
    const lineDiscountAmt = (it) => Math.round(lineGross(it) * (it.discountPercent || 0) / 100);
    const lineNet = (it) => lineGross(it) - lineDiscountAmt(it);

    const subTotal = cart.reduce((s, it) => s + lineGross(it), 0);           // tổng tiền hàng (gross)
    const itemDiscountTotal = cart.reduce((s, it) => s + lineDiscountAmt(it), 0);
    const afterItemDiscount = subTotal - itemDiscountTotal;
    const billDiscountAmt = Math.round(afterItemDiscount * (billDiscountPercent || 0) / 100);
    const totalAmount = Math.max(0, afterItemDiscount - billDiscountAmt - promoDiscount);
    const changeAmount = Math.max(0, customerGiven - totalAmount);

    const applyPromo = async () => {
        if (!promoCode.trim()) { setPromoDiscount(0); return; }
        try {
            const { data } = await http.get('/Promotions/validate', {
                params: { code: promoCode.trim(), orderTotal: subTotal, branchId },
            });
            setPromoDiscount(data.discountAmount || 0);
            message.success(`Áp mã: -${formatCurrency(data.discountAmount)}`);
        } catch (e) {
            setPromoDiscount(0);
            message.error(errMsg(e, 'Mã khuyến mãi không hợp lệ.'));
        }
    };

    const handleNumpad = (value) => {
        if (value === 'C') setCustomerGiven(0);
        else setCustomerGiven((prev) => parseInt(`${prev || ''}${value}`, 10) || 0);
    };

    const handleConfirmPayment = async () => {
        const pmCode = paymentMethods.find((p) => p.id === paymentMethodId)?.code;
        if (pmCode === 'CASH' && customerGiven < totalAmount) {
            message.warning('Khách đưa chưa đủ tiền!');
            return;
        }
        if (!shiftId) { message.error('Chưa mở ca làm việc.'); setShiftModalOpen(true); return; }

        setSubmitting(true);
        try {
            const payload = {
                shiftId,
                employeeId,
                branchId,
                tableId: tableId || null,
                orderSourceId: orderSourceId ? Number(orderSourceId) : null,
                paymentMethodId: paymentMethodId || null,
                customerCount: Number(guests) || 1,
                promoCode: promoCode.trim() || null,
                billDiscountPercent: Number(billDiscountPercent) || 0,
                paymentReference: pmCode !== 'CASH' ? paymentRef : null,
                details: cart.map((it) => ({
                    productId: it.id,
                    quantity: it.quantity,
                    discountPercent: Number(it.discountPercent) || 0,
                })),
            };
            const { data } = await http.post('/Orders', payload);
            message.success(`Thanh toán thành công! Hóa đơn ${data.orderCode}`);
            (data.inventoryWarnings || []).forEach((w) => message.warning(w));

            setCart([]); setTableId(undefined); setGuests(1);
            setPromoCode(''); setPromoDiscount(0); setBillDiscountPercent(0); setCustomerGiven(0);
            setIsCheckoutOpen(false);

            try {
                const { data: full } = await http.get(`/Orders/${data.orderId}`);
                setPrintOrder(full);
                Modal.confirm({
                    title: `Hoá đơn ${data.orderCode}`,
                    content: 'In hoá đơn cho khách?',
                    okText: 'In hoá đơn',
                    cancelText: 'Bỏ qua',
                    onOk: () => { printReceiptNode(receiptRef.current); navigate('/pos'); },
                    onCancel: () => navigate('/pos'),
                });
            } catch {
                navigate('/pos');
            }
        } catch (e) {
            message.error(errMsg(e, 'Lỗi khi lưu hóa đơn.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Layout style={{ height: '100vh', overflow: 'hidden', background: '#f0f2f5' }}>
            <Header style={{ background: '#fff', padding: '0 16px', height: 50, lineHeight: '50px', display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #e8e8e8' }}>
                <Space>
                    <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/pos')} style={{ fontWeight: 500 }}>Về màn hình chính</Button>
                    <Text strong style={{ fontSize: 16, color: '#1890ff', marginLeft: 16 }}>
                        {localStorage.getItem('branchName') || 'BASTET\'S HOME'} · {orderSourceName || 'Tại chỗ'}
                    </Text>
                </Space>
                <Space>
                    <Input prefix={<SearchOutlined />} placeholder="Tìm sản phẩm" style={{ width: 240, borderRadius: 20 }} />
                    <div style={{ fontWeight: 500 }}><UserOutlined /> {employeeName || 'Thu ngân'}</div>
                </Space>
            </Header>

            <Layout>
                <Sider width={140} style={{ background: '#fff', overflowY: 'auto', borderRight: '1px solid #e8e8e8' }}>
                    <div style={{ padding: 8 }}>
                        {categories.map((cat) => (
                            <div key={cat.id} onClick={() => setActiveCategory(cat.id)}
                                style={{ padding: '16px 8px', marginBottom: 8, borderRadius: 8, textAlign: 'center', cursor: 'pointer', fontWeight: activeCategory === cat.id ? 700 : 500, background: activeCategory === cat.id ? '#1890ff' : '#f5f5f5', color: activeCategory === cat.id ? '#fff' : '#595959' }}>
                                {cat.name}
                            </div>
                        ))}
                    </div>
                </Sider>

                <Content style={{ padding: 12, overflowY: 'auto' }}>
                    {filteredProducts.length === 0 ? (
                        <Empty description="Chưa có món nào đang bán" style={{ marginTop: 80 }} />
                    ) : (
                        <Row gutter={[12, 12]}>
                            {filteredProducts.map((product) => (
                                <Col xs={12} sm={8} md={6} lg={6} xl={4} key={product.id}>
                                    <Card hoverable onClick={() => addToCart(product)}
                                        styles={{ body: { padding: 12, display: 'flex', flexDirection: 'column', height: 120, justifyContent: 'space-between' } }}
                                        style={{ borderRadius: 8, border: '1px solid #e8e8e8', opacity: product.isAvailable === false ? 0.45 : 1 }}>
                                        <Text style={{ fontWeight: 600, fontSize: 14 }}>{product.name}</Text>
                                        <Text strong style={{ color: '#1890ff', fontSize: 15, textAlign: 'right' }}>
                                            {formatCurrency(product.price)}
                                            {product.price !== product.listPrice && (
                                                <span style={{ color: '#bfbfbf', textDecoration: 'line-through', fontSize: 12, marginLeft: 6 }}>
                                                    {formatCurrency(product.listPrice)}
                                                </span>
                                            )}
                                        </Text>
                                    </Card>
                                </Col>
                            ))}
                        </Row>
                    )}
                </Content>

                <Sider width={380} style={{ background: '#fff', display: 'flex', flexDirection: 'column', borderLeft: '1px solid #e8e8e8' }}>
                    <div style={{ padding: 12, borderBottom: '1px solid #e8e8e8', background: '#fafafa' }}>
                        <Row gutter={8}>
                            <Col span={14}>
                                <Select showSearch placeholder="-- Chọn bàn --" value={tableId}
                                    onChange={setTableId} style={{ width: '100%', fontWeight: 600 }} optionFilterProp="children" allowClear>
                                    {areas.map((area) => (
                                        <OptGroup label={area.name} key={area.id}>
                                            {(area.tables || []).map((t) => (
                                                <Option key={t.id} value={t.id}>{t.name} {t.status === 'OCCUPIED' ? '(có khách)' : ''}</Option>
                                            ))}
                                        </OptGroup>
                                    ))}
                                </Select>
                            </Col>
                            <Col span={10}>
                                <InputNumber min={1} placeholder="Số khách" value={guests}
                                    onChange={(v) => setGuests(v || 1)} style={{ width: '100%' }} prefix={<UserOutlined style={{ color: '#bfbfbf' }} />} />
                            </Col>
                        </Row>
                    </div>

                    <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
                        {cart.length === 0 ? (
                            <div style={{ textAlign: 'center', color: '#bfbfbf', marginTop: 100 }}>Chưa có sản phẩm nào</div>
                        ) : cart.map((item, index) => {
                            const hasDisc = (item.discountPercent || 0) > 0;
                            return (
                                <div key={index} style={{ marginBottom: 16, borderBottom: '1px dashed #e8e8e8', paddingBottom: 12 }}>
                                    <Row justify="space-between" wrap={false}>
                                        <Col flex="auto"><Text strong>{index + 1}. {item.name}</Text><div style={{ color: '#8c8c8c', fontSize: 13 }}>{formatCurrency(item.price)}</div></Col>
                                        <Col flex="none" style={{ textAlign: 'right' }}>
                                            <Text strong style={{ color: '#1890ff' }}>{formatCurrency(lineNet(item))}</Text>
                                            {hasDisc && (
                                                <div style={{ fontSize: 12, color: '#bfbfbf', textDecoration: 'line-through' }}>{formatCurrency(lineGross(item))}</div>
                                            )}
                                        </Col>
                                    </Row>
                                    <Row justify="space-between" align="middle" style={{ marginTop: 8 }}>
                                        <Space size="middle">
                                            <Button size="small" shape="circle" icon={<MinusOutlined />} onClick={() => updateQuantity(index, -1)} />
                                            <Text strong style={{ fontSize: 16 }}>{item.quantity}</Text>
                                            <Button size="small" shape="circle" icon={<PlusOutlined />} onClick={() => updateQuantity(index, 1)} />
                                        </Space>
                                        <Space size={4} align="center">
                                            <Text type="secondary" style={{ fontSize: 13 }}>Giảm</Text>
                                            <InputNumber size="small" min={0} max={100} value={item.discountPercent || 0}
                                                onChange={(v) => setItemDiscount(index, v)} style={{ width: 62 }} suffix="%" controls={false} />
                                            <Button type="text" danger icon={<DeleteOutlined />} onClick={() => removeCartItem(index)} />
                                        </Space>
                                    </Row>
                                </div>
                            );
                        })}
                    </div>

                    <div style={{ padding: 16, borderTop: '1px solid #e8e8e8', background: '#fafafa' }}>
                        <Row justify="space-between" align="middle" style={{ marginBottom: 8 }}>
                            <Text type="secondary">Giảm giá cả hoá đơn</Text>
                            <InputNumber size="small" min={0} max={100} value={billDiscountPercent}
                                onChange={(v) => setBillDiscountPercent(Math.min(100, Math.max(0, v || 0)))}
                                style={{ width: 80 }} suffix="%" controls={false} />
                        </Row>
                        <Space.Compact style={{ width: '100%', marginBottom: 8 }}>
                            <Input placeholder="Mã khuyến mãi" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} />
                            <Button onClick={applyPromo}>Áp dụng</Button>
                        </Space.Compact>

                        {cart.length > 0 && (
                            <div style={{ fontSize: 13, marginBottom: 6 }}>
                                <Row justify="space-between"><Text type="secondary">Tạm tính</Text><Text>{formatCurrency(subTotal)}</Text></Row>
                                {itemDiscountTotal > 0 && (
                                    <Row justify="space-between"><Text type="secondary">Giảm giá món</Text><Text type="danger">-{formatCurrency(itemDiscountTotal)}</Text></Row>
                                )}
                                {billDiscountAmt > 0 && (
                                    <Row justify="space-between"><Text type="secondary">Giảm hoá đơn ({billDiscountPercent}%)</Text><Text type="danger">-{formatCurrency(billDiscountAmt)}</Text></Row>
                                )}
                                {promoDiscount > 0 && (
                                    <Row justify="space-between"><Text type="secondary">Mã khuyến mãi</Text><Text type="danger">-{formatCurrency(promoDiscount)}</Text></Row>
                                )}
                            </div>
                        )}

                        <Row justify="space-between" align="middle" style={{ margin: '12px 0' }}>
                            <Text strong style={{ fontSize: 18 }}>KHÁCH CẦN TRẢ</Text>
                            <Text strong style={{ fontSize: 24, color: '#f5222d' }}>{formatCurrency(totalAmount)}</Text>
                        </Row>
                        <Button type="primary" block size="large" icon={<DollarOutlined />}
                            style={{ height: 56, fontSize: 18, fontWeight: 700, background: '#52c41a' }}
                            onClick={() => {
                                if (cart.length === 0) { message.warning('Vui lòng chọn món trước!'); return; }
                                setCustomerGiven(totalAmount);
                                setPaymentRef('HD' + dayjs().format('YYMMDDHHmmss'));
                                setIsCheckoutOpen(true);
                            }}>
                            THANH TOÁN
                        </Button>
                    </div>
                </Sider>
            </Layout>

            {/* MODAL MỞ CA */}
            <Modal title="Mở ca làm việc" open={shiftModalOpen} closable={false} mask={{ closable: false }}
                okText="Mở ca" cancelText="Thoát" onOk={openShift} onCancel={() => navigate('/pos')}>
                <p>Bạn chưa có ca làm việc đang mở. Nhập số tiền đầu ca trong két để bắt đầu bán hàng.</p>
                <InputNumber style={{ width: '100%' }} min={0} value={startingBalance}
                    onChange={(v) => setStartingBalance(v || 0)} suffix="đ"
                    formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} />
            </Modal>

            {/* MODAL THANH TOÁN */}
            <Modal open={isCheckoutOpen} onCancel={() => setIsCheckoutOpen(false)} footer={null} closable={false} width={900} centered
                styles={{ body: { padding: 0, height: 600, borderRadius: 16, overflow: 'hidden' } }}>
                <Row style={{ height: '100%' }}>
                    <Col span={8} style={{ background: '#f5f5f5', borderRight: '1px solid #e8e8e8', padding: 24, display: 'flex', flexDirection: 'column' }}>
                        <Title level={4} style={{ marginBottom: 24 }}>Phương thức</Title>
                        {paymentMethods.map((pm) => (
                            <div key={pm.id} className={`payment-tab ${paymentMethodId === pm.id ? 'active' : ''}`} onClick={() => setPaymentMethodId(pm.id)}>
                                {pm.code === 'CASH' ? <DollarOutlined style={{ fontSize: 22, marginRight: 14 }} />
                                    : pm.code === 'BANK' ? <BankOutlined style={{ fontSize: 22, marginRight: 14 }} />
                                        : <QrcodeOutlined style={{ fontSize: 22, marginRight: 14 }} />}
                                {pm.name}
                            </div>
                        ))}
                        <div style={{ marginTop: 'auto' }}>
                            <Button size="large" block onClick={() => setIsCheckoutOpen(false)} style={{ height: 48, fontWeight: 600 }}>Quay lại</Button>
                        </div>
                    </Col>

                    <Col span={16} style={{ background: '#fff', padding: 32, display: 'flex', flexDirection: 'column' }}>
                        <div style={{ background: '#e6f7ff', padding: '16px 24px', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                            <Text style={{ fontSize: 18, color: '#0050b3' }}>Khách cần trả</Text>
                            <Text strong style={{ fontSize: 32, color: '#1890ff' }}>{formatCurrency(totalAmount)}</Text>
                        </div>

                        {paymentMethods.find((p) => p.id === paymentMethodId)?.code === 'CASH' && (
                            <Row gutter={32} style={{ flex: 1 }}>
                                <Col span={10}>
                                    <Text style={{ fontSize: 15, color: '#8c8c8c', display: 'block' }}>Tiền khách đưa:</Text>
                                    <Text strong style={{ fontSize: 28 }}>{formatCurrency(customerGiven)}</Text>
                                    <div style={{ margin: '16px 0' }}>
                                        <Text style={{ fontSize: 15, color: '#8c8c8c', display: 'block' }}>Tiền thừa:</Text>
                                        <Text strong style={{ fontSize: 28, color: '#52c41a' }}>{formatCurrency(changeAmount)}</Text>
                                    </div>
                                    <Divider />
                                    <Row gutter={[8, 8]}>
                                        {[50000, 100000, 200000, 500000].map((amt) => (
                                            <Col span={12} key={amt}><Button block onClick={() => setCustomerGiven(amt)}>{formatCurrency(amt)}</Button></Col>
                                        ))}
                                    </Row>
                                </Col>
                                <Col span={14}>
                                    <div className="numpad-grid">
                                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, '000'].map((btn, i) => (
                                            <div key={i} className={`numpad-btn ${btn === 'C' ? 'clear-btn' : ''}`} onClick={() => handleNumpad(btn)}>{btn}</div>
                                        ))}
                                    </div>
                                </Col>
                            </Row>
                        )}

                        {(() => {
                            const code = paymentMethods.find((p) => p.id === paymentMethodId)?.code;
                            if (!code || code === 'CASH') return null;
                            if (code === 'BANK' || code === 'MOMO') {
                                return (
                                    <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                                        <PaymentQR branchId={branchId} method={code} amount={totalAmount}
                                            description={paymentRef} size={200} />
                                        <Text type="secondary" style={{ marginTop: 8 }}>
                                            Khách quét xong &rarr; bấm <b>XÁC NHẬN THANH TOÁN</b>
                                        </Text>
                                    </div>
                                );
                            }
                            return (
                                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                                    <QrcodeOutlined style={{ fontSize: 96, color: '#bfbfbf' }} />
                                    <Title level={5} style={{ marginTop: 16 }}>Quẹt thẻ trên máy POS rồi bấm xác nhận</Title>
                                </div>
                            );
                        })()}

                        <div style={{ marginTop: 'auto', paddingTop: 16 }}>
                            <Button type="primary" size="large" block icon={<CheckCircleOutlined />} loading={submitting}
                                style={{ height: 60, fontSize: 20, fontWeight: 700, background: '#52c41a' }}
                                onClick={handleConfirmPayment}>
                                XÁC NHẬN THANH TOÁN
                            </Button>
                        </div>
                    </Col>
                </Row>
            </Modal>

            <style>{`
                .payment-tab { padding: 18px; background: #fff; border: 1px solid #d9d9d9; border-radius: 8px; margin-bottom: 12px; font-size: 16px; font-weight: 600; color: #595959; cursor: pointer; display: flex; align-items: center; transition: all 0.2s; }
                .payment-tab:hover { border-color: #1890ff; color: #1890ff; }
                .payment-tab.active { background: #e6f7ff; border-color: #1890ff; color: #1890ff; }
                .numpad-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
                .numpad-btn { height: 72px; background: #f0f2f5; border-radius: 12px; display: flex; justify-content: center; align-items: center; font-size: 26px; font-weight: 600; color: #262626; cursor: pointer; user-select: none; }
                .numpad-btn:active { background: #d9d9d9; }
                .clear-btn { color: #ff4d4f; }
            `}</style>

            {/* Hoá đơn ẩn để in sau khi thanh toán */}
            <div style={{ position: 'absolute', left: -99999, top: 0 }} aria-hidden>
                <InvoiceReceipt ref={receiptRef} order={printOrder} settings={invoiceSettings} branch={branchInfo} />
            </div>
        </Layout>
    );
};

export default POSOrderScreen;
