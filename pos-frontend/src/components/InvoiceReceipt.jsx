import React, { forwardRef } from 'react';

const money = (v) => new Intl.NumberFormat('vi-VN').format(Math.round(v || 0));
const time = (d) => (d ? new Date(d).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '');
const date = (d) => (d ? new Date(d).toLocaleDateString('vi-VN') : new Date().toLocaleDateString('vi-VN'));

export const DEFAULT_SETTINGS = {
    headerText: '', footerText: 'Cảm ơn quý khách và hẹn gặp lại!',
    fontScale: 100, paperWidthMm: 80, showLogo: true, showBorder: true,
    showCashier: true, showTable: true, showCustomerCount: true, showOrderSource: true,
    showCheckInOutTime: true, showPaymentMethod: true,
    showUnit: false, showItemNote: true, showItemDiscount: false, showVat: true,
};

// Đơn hàng mẫu để xem trước khi chưa chọn hoá đơn thật
export const SAMPLE_ORDER = {
    orderCode: 'ORD-000001',
    employeeName: 'Thu ngân A',
    tableName: 'Bàn 01',
    orderSourceName: 'Tại chỗ',
    paymentMethodName: 'Tiền mặt',
    customerCount: 2,
    checkInTime: new Date(Date.now() - 45 * 60000).toISOString(),
    checkOutTime: new Date().toISOString(),
    subTotal: 220000,
    discountAmount: 20000,
    netTotal: 200000,
    orderDetails: [
        { productName: 'Trà sữa trân châu', unitName: 'Ly', quantity: 2, unitPrice: 40000, subTotal: 80000, note: 'Ít đá' },
        { productName: 'Cà phê muối', unitName: 'Ly', quantity: 1, unitPrice: 35000, subTotal: 35000, note: '' },
        { productName: 'Bánh flan', unitName: 'Cái', quantity: 3, unitPrice: 35000, subTotal: 105000, note: '' },
    ],
};

/**
 * Hoá đơn nhiệt (thermal receipt). Nhận `order`, `settings`, `branch`.
 * Dùng chung cho: xem trước ở màn hình Cấu hình, và in thật ở POS / Lịch sử giao dịch.
 */
const InvoiceReceipt = forwardRef(({ order, settings = DEFAULT_SETTINGS, branch }, ref) => {
    const s = { ...DEFAULT_SETTINGS, ...settings };
    const o = order || SAMPLE_ORDER;
    const widthPx = s.paperWidthMm === 58 ? 220 : 300;
    const baseFont = 12 * (s.fontScale / 100);

    const header = (s.headerText && s.headerText.trim())
        || (branch ? `${branch.name}\n${branch.address || ''}\nĐT: ${branch.phone || ''}` : "BASTET'S HOME");

    const vat = s.showVat ? Math.round((o.netTotal || 0) * 0 /* chưa tách VAT theo món */) : 0;

    return (
        <div
            ref={ref}
            className="invoice-receipt"
            style={{
                width: widthPx, background: '#fff', color: '#000', margin: '0 auto',
                padding: 12, fontFamily: '"Courier New", monospace', fontSize: baseFont, lineHeight: 1.35,
                border: s.showBorder ? '1px solid #333' : 'none',
            }}
        >
            {s.showLogo && (
                <div style={{ textAlign: 'center', fontWeight: 700, fontSize: baseFont * 1.15, whiteSpace: 'pre-line', marginBottom: 4 }}>
                    {header}
                </div>
            )}

            <div style={{ textAlign: 'center', fontWeight: 700, fontSize: baseFont * 1.3, margin: '6px 0 2px' }}>
                HOÁ ĐƠN THANH TOÁN
            </div>
            <div style={{ textAlign: 'center', marginBottom: 6 }}>Số HĐ: {o.orderCode}</div>

            <div style={{ borderTop: '1px dashed #000', paddingTop: 4 }}>
                {s.showCashier && <div>Thu ngân: {o.employeeName || '-'}</div>}
                {s.showTable && <div>Bàn: {o.tableName || 'Mang về'}</div>}
                {s.showCustomerCount && <div>Số khách: {o.customerCount || 1}</div>}
                {s.showOrderSource && o.orderSourceName && <div>Nguồn: {o.orderSourceName}</div>}
                <div>Ngày: {date(o.checkInTime)}</div>
                {s.showCheckInOutTime && (
                    <div>Giờ vào: {time(o.checkInTime)}{o.checkOutTime ? ` - Giờ ra: ${time(o.checkOutTime)}` : ''}</div>
                )}
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', margin: '6px 0', borderTop: '1px dashed #000' }}>
                <thead>
                    <tr style={{ borderBottom: '1px dashed #000' }}>
                        <th style={{ textAlign: 'left', padding: '2px 0' }}>Món</th>
                        <th style={{ textAlign: 'center', width: 28 }}>SL</th>
                        <th style={{ textAlign: 'right', width: 60 }}>Đơn giá</th>
                        <th style={{ textAlign: 'right', width: 66 }}>T.Tiền</th>
                    </tr>
                </thead>
                <tbody>
                    {(o.orderDetails || []).map((d, i) => (
                        <tr key={i} style={{ verticalAlign: 'top' }}>
                            <td style={{ padding: '2px 0' }}>
                                {d.productName}{s.showUnit && d.unitName ? ` (${d.unitName})` : ''}
                                {(d.discountPercent || 0) > 0 ? <div style={{ fontStyle: 'italic' }}>(giảm {d.discountPercent}%)</div> : null}
                                {s.showItemNote && d.note ? <div style={{ fontStyle: 'italic' }}>+ {d.note}</div> : null}
                            </td>
                            <td style={{ textAlign: 'center' }}>{d.quantity}</td>
                            <td style={{ textAlign: 'right' }}>{money(d.unitPrice)}</td>
                            <td style={{ textAlign: 'right' }}>{money(d.subTotal)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <div style={{ borderTop: '1px dashed #000', paddingTop: 4 }}>
                <Row label="Tạm tính" value={`${money(o.subTotal)} đ`} />
                {(o.itemDiscountAmount || 0) > 0 && (
                    <Row label="Giảm giá món" value={`- ${money(o.itemDiscountAmount)} đ`} />
                )}
                {(o.billDiscountAmount || 0) > 0 && (
                    <Row label={`Giảm hoá đơn (${o.billDiscountPercent}%)`} value={`- ${money(o.billDiscountAmount)} đ`} />
                )}
                {(o.promoDiscountAmount || 0) > 0 && (
                    <Row label="Mã khuyến mãi" value={`- ${money(o.promoDiscountAmount)} đ`} />
                )}
                {!(o.itemDiscountAmount || o.billDiscountAmount || o.promoDiscountAmount) && (s.showItemDiscount || (o.discountAmount || 0) > 0) && (
                    <Row label="Chiết khấu" value={`- ${money(o.discountAmount)} đ`} />
                )}
                {s.showVat && <Row label="Thuế (VAT)" value={`${money(vat)} đ`} />}
                <Row label="THÀNH TIỀN" value={`${money(o.netTotal)} đ`} bold big />
                {s.showPaymentMethod && o.paymentMethodName && (
                    <Row label="Thanh toán" value={o.paymentMethodName} />
                )}
                {o.paymentReference && (
                    <Row label="Nội dung CK" value={o.paymentReference} />
                )}
            </div>

            <div style={{ textAlign: 'center', fontStyle: 'italic', marginTop: 8, whiteSpace: 'pre-line' }}>
                {s.footerText}
            </div>
        </div>
    );
});

const Row = ({ label, value, bold, big }) => (
    <div style={{
        display: 'flex', justifyContent: 'space-between',
        fontWeight: bold ? 700 : 400, fontSize: big ? '1.15em' : '1em', margin: '1px 0',
    }}>
        <span>{label}:</span><span>{value}</span>
    </div>
);

InvoiceReceipt.displayName = 'InvoiceReceipt';
export default InvoiceReceipt;

// Mở cửa sổ in và in nội dung 1 node hoá đơn
export function printReceiptNode(node) {
    if (!node) return;
    const win = window.open('', '_blank', 'width=380,height=640');
    if (!win) return;
    win.document.write(`<!doctype html><html><head><title>Hoá đơn</title>
      <style>
        *{box-sizing:border-box} body{margin:0;padding:8px;background:#fff}
        @page{margin:4mm}
      </style></head><body>${node.outerHTML}</body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); win.close(); }, 250);
}
