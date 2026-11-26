import React from 'react'
import ReactDOM from 'react-dom/client'
import { ConfigProvider } from 'antd'
import viVN from 'antd/locale/vi_VN'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        {/* warning.strict:false: gộp cảnh báo deprecated của antd v6 thành 1 dòng thay vì spam console */}
        <ConfigProvider locale={viVN} warning={{ strict: false }}>
            <App />
        </ConfigProvider>
    </React.StrictMode>
)
