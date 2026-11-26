/* eslint-disable no-unused-vars */
import React, { useState } from 'react';
import { Form, Input, Button, Card, Typography, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import http from './api/http';

const { Title, Text } = Typography;

const Login = () => {
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const onFinish = async (values) => {
        setLoading(true);
        try {
            // Gọi API Đăng nhập backend
            const { data } = await http.post('/Auth/login', {
                email: values.email,
                password: values.password
            });

            // Backend trả về token + role + thông tin nhân viên & chi nhánh
            localStorage.setItem('token', data.token);
            localStorage.setItem('role', data.role || '');
            localStorage.setItem('loginScope', data.loginScope || '');
            localStorage.setItem('employeeId', data.employeeId || '');
            localStorage.setItem('employeeName', data.employeeName || '');
            localStorage.setItem('branchId', data.branchId || '');
            localStorage.setItem('branchName', data.branchName || '');

            message.success(`Đăng nhập thành công! Xin chào ${data.employeeName || data.role}`);
            window.location.href = '/';

        } catch (error) {
            console.error("Lỗi đăng nhập:", error);
            if (error.response && (error.response.status === 401 || error.response.status === 400)) {
                message.error(error.response.data?.message || error.response.data || 'Email hoặc mật khẩu không chính xác!');
            } else {
                message.error('Lỗi kết nối đến máy chủ.');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            height: '100vh',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)' // Nền gradient nhẹ nhàng
        }}>
            <Card style={{ width: 400, boxShadow: '0 10px 25px rgba(0,0,0,0.1)', borderRadius: 12 }}>
                <div style={{ textAlign: 'center', marginBottom: 32 }}>
                    <Title level={2} style={{ color: '#1890ff', margin: 0 }}>BASTET'S HOME</Title>
                    <Text type="secondary">Hệ thống quản lý POS</Text>
                </div>

                <Form
                    name="login_form"
                    initialValues={{ remember: true }}
                    onFinish={onFinish}
                    size="large"
                >
                    <Form.Item
                        name="email"
                        rules={[
                            { required: true, message: 'Vui lòng nhập Email!' },
                            { type: 'email', message: 'Email không hợp lệ!' }
                        ]}
                    >
                        <Input prefix={<UserOutlined style={{ color: '#bfbfbf' }} />} placeholder="Email đăng nhập" />
                    </Form.Item>

                    <Form.Item
                        name="password"
                        rules={[{ required: true, message: 'Vui lòng nhập Mật khẩu!' }]}
                    >
                        <Input.Password prefix={<LockOutlined style={{ color: '#bfbfbf' }} />} placeholder="Mật khẩu" />
                    </Form.Item>

                    <Form.Item>
                        <Button type="primary" htmlType="submit" style={{ width: '100%', marginTop: 16 }} loading={loading}>
                            ĐĂNG NHẬP
                        </Button>
                    </Form.Item>
                </Form>
            </Card>
        </div>
    );
};

export default Login;