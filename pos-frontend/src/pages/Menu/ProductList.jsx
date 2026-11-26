/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import {
    Table, Button, Input, Select, Space, Row, Col, Typography, Tooltip, Switch,
    Popconfirm, message, Modal, Form, InputNumber, Tag
} from 'antd';
import {
    SearchOutlined, FilterOutlined, UploadOutlined, DeleteOutlined,
    EditOutlined, ExperimentOutlined, PlusOutlined
} from '@ant-design/icons';
import http, { errMsg } from '../../api/http';

const { Text } = Typography;
const { Option } = Select;

const ProductList = () => {
    const [searchText, setSearchText] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('all_cat');
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(false);

    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [form] = Form.useForm();

    // dropdown data
    const [categories, setCategories] = useState([]);
    const [types, setTypes] = useState([]);
    const [units, setUnits] = useState([]);

    // recipe modal
    const [recipeOpen, setRecipeOpen] = useState(false);
    const [recipeProduct, setRecipeProduct] = useState(null);
    const [recipeLoadedCount, setRecipeLoadedCount] = useState(0);
    const [ingredients, setIngredients] = useState([]);
    const [recipeForm] = Form.useForm();

    useEffect(() => { fetchDropdownData(); }, []);
    useEffect(() => {
        const t = setTimeout(fetchProducts, 500);
        return () => clearTimeout(t);
    }, [searchText, selectedCategory]);

    const fetchDropdownData = async () => {
        try {
            const [cat, typ, uni, ing] = await Promise.all([
                http.get('/Categories'),
                http.get('/ProductTypes'),
                http.get('/Units'),
                http.get('/Ingredients', { params: { status: 'ACTIVE' } }).catch(() => ({ data: [] })),
            ]);
            setCategories(cat.data.filter((c) => c.isActive !== false));
            setTypes(typ.data.filter((t) => t.isActive !== false));
            setUnits(uni.data);
            setIngredients(ing.data);
        } catch (e) {
            console.error('Lỗi tải dropdown:', e);
        }
    };

    const fetchProducts = async () => {
        setLoading(true);
        try {
            const params = {};
            if (searchText) params.keyword = searchText;
            if (selectedCategory !== 'all_cat') params.categoryId = selectedCategory;
            const { data } = await http.get('/Products', { params });
            setProducts(data.map((x) => ({ ...x, key: x.id })));
        } catch (e) {
            message.error(errMsg(e, 'Không tải được danh sách món.'));
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = () => {
        setEditingProduct(null);
        form.resetFields();
        form.setFieldsValue({ status: 'ACTIVE', vat: 0, price: 0, manageStock: false });
        setIsModalVisible(true);
    };

    const handleEdit = (record) => {
        setEditingProduct(record);
        form.setFieldsValue({
            code: record.code,
            name: record.name,
            price: record.price,
            vat: record.vat,
            categoryId: record.categoryId,
            productTypeId: record.productTypeId,
            unitId: record.unitId,
            manageStock: record.manageStock,
            status: record.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
        });
        setIsModalVisible(true);
    };

    const handleSave = async () => {
        try {
            const v = await form.validateFields();
            const payload = {
                code: v.code,
                name: v.name,
                price: v.price,
                vat: v.vat,
                categoryId: v.categoryId,
                productTypeId: v.productTypeId,
                unitId: v.unitId,
                manageStock: !!v.manageStock,
                status: v.status,
            };
            if (editingProduct) {
                await http.put(`/Products/${editingProduct.id}`, payload);
                message.success('Cập nhật món ăn thành công!');
            } else {
                await http.post('/Products', payload);
                message.success('Tạo món ăn mới thành công!');
            }
            setIsModalVisible(false);
            fetchProducts();
        } catch (e) {
            if (e?.errorFields) return;
            message.error(errMsg(e));
        }
    };

    const handleDelete = async (id) => {
        try {
            await http.delete(`/Products/${id}`);
            message.success('Đã xóa món ăn!');
            fetchProducts();
        } catch (e) { message.error(errMsg(e)); }
    };

    const handleToggleStatus = async (id) => {
        try {
            const { data } = await http.put(`/Products/${id}/toggle-status`, {});
            setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, status: data.status } : p)));
        } catch (e) { message.error(errMsg(e)); }
    };

    // ===== Định lượng =====
    const openRecipe = async (record) => {
        setRecipeProduct(record);
        recipeForm.resetFields();
        let lines = [];
        try {
            const { data } = await http.get(`/Products/${record.id}/recipe`);
            lines = data.map((l) => ({ ingredientId: l.ingredientId, quantity: l.quantity }));
        } catch { /* chưa có công thức */ }
        recipeForm.setFieldsValue({ lines });
        setRecipeLoadedCount(lines.length);
        setRecipeOpen(true);
    };

    const doSaveRecipe = async (lines) => {
        try {
            await http.put(`/Products/${recipeProduct.id}/recipe`, {
                lines: lines.map((l) => ({ ingredientId: l.ingredientId, quantity: l.quantity })),
            });
            message.success(lines.length === 0 ? 'Đã xóa toàn bộ định lượng của món.' : 'Đã lưu định lượng cho món.');
            setRecipeOpen(false);
            fetchProducts();
        } catch (e) {
            message.error(errMsg(e));
        }
    };

    const saveRecipe = async () => {
        let v;
        try {
            v = await recipeForm.validateFields();
        } catch (e) {
            if (e?.errorFields) {
                message.warning('Vui lòng điền đủ nguyên liệu và số lượng cho từng dòng.');
                return;
            }
            message.error(errMsg(e));
            return;
        }
        const lines = (v.lines || []);
        // Chặn xóa nhầm: đang có công thức mà lưu về rỗng -> hỏi lại
        if (lines.length === 0 && recipeLoadedCount > 0) {
            Modal.confirm({
                title: 'Xóa toàn bộ định lượng?',
                content: `Món "${recipeProduct?.name}" sẽ không còn khai báo nguyên liệu và sẽ KHÔNG trừ kho khi bán.`,
                okText: 'Xóa định lượng', okButtonProps: { danger: true }, cancelText: 'Giữ lại',
                onOk: () => doSaveRecipe([]),
            });
            return;
        }
        doSaveRecipe(lines);
    };

    const formatCurrency = (v) => new Intl.NumberFormat('vi-VN').format(v ?? 0) + ' đ';

    const columns = [
        { title: '#', key: 'idx', width: 50, align: 'center', render: (_, __, i) => i + 1 },
        { title: 'Mã món', dataIndex: 'code', width: 120 },
        { title: 'Tên món', dataIndex: 'name', width: 220, render: (t) => <Text strong>{t}</Text> },
        { title: 'Giá', dataIndex: 'price', align: 'right', render: (v) => formatCurrency(v) },
        { title: 'VAT (%)', dataIndex: 'vat', align: 'center', width: 80 },
        { title: 'Nhóm món', dataIndex: 'categoryName' },
        { title: 'Loại món', dataIndex: 'productTypeName' },
        { title: 'ĐVT', dataIndex: 'unitName', align: 'center', width: 80 },
        {
            title: 'Quản lý tồn', dataIndex: 'manageStock', align: 'center', width: 100,
            render: (v) => (v ? <Text type="success">Theo món</Text> : <Text type="secondary">Theo NL</Text>),
        },
        {
            title: 'Định lượng', key: 'recipe', align: 'center', width: 120,
            render: (r) => r.manageStock
                ? <Text type="secondary">—</Text>
                : (r.recipeLineCount > 0
                    ? <Tag color="green">Đã có ({r.recipeLineCount})</Tag>
                    : <Tag color="warning">Chưa khai báo</Tag>),
        },
        {
            title: 'Thao tác', key: 'action', align: 'center', width: 170, fixed: 'right',
            render: (record) => (
                <Space size="small">
                    <Switch size="small" checked={record.status === 'ACTIVE'}
                        onChange={() => handleToggleStatus(record.id)} />
                    <Tooltip title="Định lượng nguyên liệu">
                        <Button size="small" type="text" icon={<ExperimentOutlined style={{ color: record.recipeLineCount > 0 ? '#722ed1' : '#faad14' }} />}
                            onClick={() => openRecipe(record)} />
                    </Tooltip>
                    <Tooltip title="Chỉnh sửa">
                        <Button size="small" type="text" icon={<EditOutlined style={{ color: '#1890ff' }} />}
                            onClick={() => handleEdit(record)} />
                    </Tooltip>
                    <Popconfirm title="Xóa món ăn này?" onConfirm={() => handleDelete(record.id)}
                        okText="Xóa" cancelText="Hủy" okButtonProps={{ danger: true }}>
                        <Button size="small" type="text" danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div style={{ padding: 24, background: '#fff', minHeight: '80vh', borderRadius: 8 }}>
            <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
                <Col>
                    <Space size="middle">
                        <Input placeholder="Nhập tên hoặc mã món" prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                            style={{ width: 220 }} value={searchText} onChange={(e) => setSearchText(e.target.value)} allowClear />
                        <Select value={selectedCategory} onChange={setSelectedCategory} style={{ width: 160 }}>
                            <Option value="all_cat">Tất cả nhóm món</Option>
                            {categories.map((c) => <Option key={c.id} value={c.id}>{c.name}</Option>)}
                        </Select>
                    </Space>
                </Col>
                <Col>
                    <Button type="primary" onClick={handleAdd}>Tạo món</Button>
                </Col>
            </Row>

            <Table columns={columns} dataSource={products} loading={loading}
                pagination={{ pageSize: 15 }} scroll={{ x: 'max-content' }} size="middle" />

            {/* MODAL TẠO / SỬA */}
            <Modal title={editingProduct ? 'Cập nhật Món ăn' : 'Tạo Món ăn mới'} open={isModalVisible}
                onOk={handleSave} onCancel={() => setIsModalVisible(false)} okText="Lưu lại" cancelText="Hủy bỏ"
                width={760} centered>
                <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="code" label="Mã món" rules={[{ required: true, message: 'Nhập mã món!' }]}>
                                <Input placeholder="VD: P_TRASUA" disabled={!!editingProduct} />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="name" label="Tên món" rules={[{ required: true, message: 'Nhập tên món!' }]}>
                                <Input placeholder="VD: Trà sữa trân châu" />
                            </Form.Item>
                        </Col>
                    </Row>
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="price" label="Giá bán (VNĐ)" rules={[{ required: true }]}>
                                <InputNumber style={{ width: '100%' }} min={0}
                                    formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="vat" label="Thuế VAT (%)">
                                <InputNumber style={{ width: '100%' }} min={0} max={100} />
                            </Form.Item>
                        </Col>
                    </Row>
                    <Row gutter={16}>
                        <Col span={8}>
                            <Form.Item name="categoryId" label="Nhóm món" rules={[{ required: true, message: 'Chọn nhóm món!' }]}>
                                <Select placeholder="-- Nhóm món --" options={categories.map((c) => ({ value: c.id, label: c.name }))} />
                            </Form.Item>
                        </Col>
                        <Col span={8}>
                            <Form.Item name="productTypeId" label="Loại món" rules={[{ required: true, message: 'Chọn loại món!' }]}>
                                <Select placeholder="-- Loại món --" options={types.map((t) => ({ value: t.id, label: t.name }))} />
                            </Form.Item>
                        </Col>
                        <Col span={8}>
                            <Form.Item name="unitId" label="Đơn vị tính" rules={[{ required: true, message: 'Chọn đơn vị!' }]}>
                                <Select placeholder="-- ĐVT --" options={units.map((u) => ({ value: u.id, label: u.name }))} />
                            </Form.Item>
                        </Col>
                    </Row>
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="manageStock" label="Cách quản lý tồn kho" valuePropName="checked"
                                tooltip="Bật: hàng bán trực tiếp, trừ tồn chính món. Tắt: món pha chế, trừ nguyên liệu theo định lượng.">
                                <Switch checkedChildren="Theo món (retail)" unCheckedChildren="Theo nguyên liệu" />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="status" label="Trạng thái kinh doanh">
                                <Select options={[{ value: 'ACTIVE', label: 'Đang bán' }, { value: 'INACTIVE', label: 'Ngừng bán' }]} />
                            </Form.Item>
                        </Col>
                    </Row>
                </Form>
            </Modal>

            {/* MODAL ĐỊNH LƯỢNG */}
            <Modal title={`Định lượng nguyên liệu — ${recipeProduct?.name || ''}`} open={recipeOpen}
                onOk={saveRecipe} onCancel={() => setRecipeOpen(false)} okText="Lưu định lượng" cancelText="Hủy"
                width={620} centered>
                <Text type="secondary">Lượng nguyên liệu tiêu hao cho 1 {recipeProduct?.unitName || 'đơn vị'} sản phẩm.</Text>
                <Form form={recipeForm} layout="vertical" style={{ marginTop: 16 }}>
                    <Form.List name="lines">
                        {(fields, { add, remove }) => (
                            <>
                                {fields.map((field) => (
                                    <Row gutter={8} key={field.key} align="middle">
                                        <Col span={15}>
                                            <Form.Item {...field} name={[field.name, 'ingredientId']}
                                                rules={[{ required: true, message: 'Chọn nguyên liệu' }]}>
                                                <Select showSearch optionFilterProp="label" placeholder="Nguyên liệu"
                                                    options={ingredients.map((i) => ({ value: i.id, label: `${i.name} (${i.unitName})` }))} />
                                            </Form.Item>
                                        </Col>
                                        <Col span={7}>
                                            <Form.Item {...field} name={[field.name, 'quantity']}
                                                rules={[{ required: true, message: 'Nhập SL' }, { type: 'number', min: 0.001, message: 'SL > 0' }]}>
                                                <InputNumber style={{ width: '100%' }} min={0} placeholder="Định lượng" />
                                            </Form.Item>
                                        </Col>
                                        <Col span={2}>
                                            <Button danger type="text" onClick={() => remove(field.name)}>X</Button>
                                        </Col>
                                    </Row>
                                ))}
                                <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add()}>
                                    Thêm nguyên liệu
                                </Button>
                                {ingredients.length === 0 && (
                                    <Text type="warning" style={{ display: 'block', marginTop: 8 }}>
                                        Chưa có nguyên liệu nào. Vào <b>Kho hàng → Nguyên liệu</b> để thêm trước.
                                    </Text>
                                )}
                            </>
                        )}
                    </Form.List>
                </Form>
            </Modal>
        </div>
    );
};

export default ProductList;
