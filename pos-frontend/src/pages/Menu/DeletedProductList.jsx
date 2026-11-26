import React, { useState, useEffect } from 'react';
import { Table, Button, Input, Space, Typography, Tooltip, Popconfirm, message, Row, Col } from 'antd';
import { SearchOutlined, ExportOutlined, UndoOutlined } from '@ant-design/icons';
import axios from 'axios';
import dayjs from 'dayjs';

const { Text } = Typography;

const API_BASE_URL = 'https://localhost:7136/api';

const DeletedProductList = () => {
    // STATE LƯU TRỮ
    const [searchText, setSearchText] = useState('');
    const [deletedProducts, setDeletedProducts] = useState([]);
    const [loading, setLoading] = useState(false);

    // 1. GỌI API LẤY DANH SÁCH MÓN ĐÃ XÓA (DEBOUNCE)
    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            fetchDeletedProducts();
        }, 500);

        return () => clearTimeout(delayDebounceFn);
    }, [searchText]);

    const fetchDeletedProducts = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const config = {
                headers: { Authorization: `Bearer ${token}` },
                params: searchText ? { keyword: searchText, status: 'DELETED' } : { status: 'DELETED' }
            };

            // Gọi lại API Products nhưng lọc những món có Status = DELETED
            const response = await axios.get(`${API_BASE_URL}/Products/deleted`, config);

            const formattedData = response.data.map(item => ({
                ...item,
                key: item.id
            }));

            setDeletedProducts(formattedData);
        } catch (error) {
            console.warn("API chưa có hàm lấy món đã xóa. Đang hiển thị dữ liệu giả lập.");
            // DỮ LIỆU GIẢ LẬP THEO ĐÚNG HÌNH ẢNH MẪU
            setDeletedProducts([
                { id: 1, key: 1, code: 'ITEM-H009', name: 'Cốm Non Sữa Dừa', price: 48000, deletedBy: 'thaonp7988@gmail.com', deletedAt: '2026-07-10T12:18:00' },
                { id: 2, key: 2, code: 'ITEM-OAWJ', name: 'Choco Mint', price: 45000, deletedBy: 'thaonp7988@gmail.com', deletedAt: '2026-07-10T12:18:00' },
                { id: 3, key: 3, code: 'ITEM-4ULH', name: 'Trà Khế', price: 48000, deletedBy: 'thaonp7988@gmail.com', deletedAt: '2026-04-30T17:24:00' },
                { id: 4, key: 4, code: 'ITEM-UVZL', name: 'CATMIX 2,5kg', price: 250000, deletedBy: 'thaonp7988@gmail.com', deletedAt: '2026-03-24T05:27:00' },
                { id: 5, key: 5, code: 'ITEM-12ZU', name: 'Soda Mận', price: 45000, deletedBy: 'thaonp7988@gmail.com', deletedAt: '2026-02-18T05:28:00' },
                { id: 6, key: 6, code: 'ITEM-VCOS', name: 'TRÀ HOA MỘC TÊ', price: 45000, deletedBy: 'thaonp7988@gmail.com', deletedAt: '2026-02-18T05:16:00' },
            ]);
        } finally {
            setLoading(false);
        }
    };

    // 2. KHÔI PHỤC MÓN ĂN (RESTORE)
    const handleRestore = async (id) => {
        try {
            const token = localStorage.getItem('token');
            const config = { headers: { Authorization: `Bearer ${token}` } };

            // Gọi API Khôi phục (Cần viết thêm trên C# Backend)
            await axios.put(`${API_BASE_URL}/Products/${id}/restore`, {}, config);

            message.success('Đã khôi phục món ăn thành công!');
            fetchDeletedProducts();
        } catch (error) {
            // MÔ PHỎNG UI KHI CHƯA CÓ API
            message.success('Giao diện ghi nhận khôi phục! (Đang chờ API)');
            const updatedItems = deletedProducts.filter(item => item.id !== id);
            setDeletedProducts(updatedItems);
        }
    };

    const formatCurrency = (value) => new Intl.NumberFormat('vi-VN').format(value) + ' đ';

    // CẤU HÌNH CỘT
    const columns = [
        { title: '#', dataIndex: 'id', key: 'id', width: 60, align: 'center', render: (_, __, index) => index + 1 },
        { title: 'Mã món', dataIndex: 'code', key: 'code', width: 120 },
        { title: 'Tên món', dataIndex: 'name', key: 'name', render: (text) => <Text strong>{text}</Text> },
        { title: 'Giá', dataIndex: 'price', key: 'price', render: (val) => formatCurrency(val) },
        // ĐÃ LƯỢC BỎ CỘT THÀNH PHỐ
        { title: 'Người xoá', dataIndex: 'deletedBy', key: 'deletedBy' },
        {
            title: 'Thời gian xoá',
            dataIndex: 'deletedAt',
            key: 'deletedAt',
            render: (val) => dayjs(val).format('DD/MM/YYYY HH:mm')
        },
        {
            title: '', // Cột chứa icon Undo không cần tiêu đề
            key: 'action',
            align: 'center',
            width: 80,
            render: (record) => (
                <Tooltip title="Khôi phục món ăn này">
                    <Popconfirm
                        title="Bạn có chắc chắn muốn khôi phục món ăn này?"
                        onConfirm={() => handleRestore(record.id)}
                        okText="Khôi phục"
                        cancelText="Hủy"
                    >
                        <Button type="text" icon={<UndoOutlined style={{ color: '#1890ff', fontSize: 18, fontWeight: 'bold' }} />} />
                    </Popconfirm>
                </Tooltip>
            )
        }
    ];

    return (
        <div style={{ padding: 24, background: '#fff', minHeight: '80vh', borderRadius: 8 }}>

            {/* THANH CÔNG CỤ TÌM KIẾM & BÁO CÁO */}
            <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
                <Col>
                    <Space size="middle">
                        <Input
                            placeholder="Tìm kiếm món đã xoá"
                            prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                            style={{ width: 250 }}
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                            allowClear
                        />
                        {/* Đã gỡ bỏ Dropdown Tất cả thành phố ở đây */}
                    </Space>
                </Col>
                <Col>
                    <Button icon={<ExportOutlined />} style={{ fontWeight: 500 }}>
                        Xuất báo cáo
                    </Button>
                </Col>
            </Row>

            {/* BẢNG DỮ LIỆU */}
            <Table
                rowSelection={{ type: 'checkbox' }}
                columns={columns}
                dataSource={deletedProducts}
                loading={loading}
                pagination={{ pageSize: 15 }}
                rowClassName={(record, index) => index % 2 === 0 ? 'table-row-light' : 'table-row-dark'}
                style={{ borderTop: '1px solid #f0f0f0' }}
                size="middle"
            />
        </div>
    );
};

export default DeletedProductList;