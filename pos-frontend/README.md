# POS Frontend (React + Vite + Ant Design v6)

## Chạy môi trường phát triển

Frontend gọi API tại **`https://localhost:7136`**, nên backend **bắt buộc** chạy bằng profile `https`.

### Cách nhanh nhất — chạy cả 2 cùng lúc
Ở thư mục gốc repo, double-click **`start-dev.bat`** (mở 2 cửa sổ: API + Frontend).

### Chạy thủ công
```bash
# Cửa sổ 1 — Backend
cd POSSystem.API
dotnet run --launch-profile https      # KHÔNG bỏ --launch-profile https

# Cửa sổ 2 — Frontend
cd pos-frontend
npm run dev
```

- Backend: https://localhost:7136 (Swagger: `/swagger`)
- Frontend: http://localhost:5173

> Lần đầu mở trình duyệt sẽ báo chứng chỉ không hợp lệ (self-signed) — bấm "Advanced → Proceed to localhost".
> Nếu console báo `net::ERR_CONNECTION_REFUSED :7136` nghĩa là **backend chưa chạy** (hoặc chạy sai profile `http`).

## Cấu hình URL API
Mặc định `https://localhost:7136/api` (khai báo 1 chỗ trong `src/api/http.js`).
Đổi bằng biến môi trường: tạo file `.env` với `VITE_API_URL=https://your-host/api`.
