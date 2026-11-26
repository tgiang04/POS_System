# Hệ thống Quản lý Bán hàng POS (POSSystem)

Hệ thống quản lý bán hàng (Point of Sale) dành cho chuỗi cửa hàng F&B (quán ăn, quán cà phê) vận hành trên nhiều chi nhánh, cung cấp một nền tảng thống nhất cho toàn bộ quy trình: đặt món, thanh toán, quản lý kho nguyên liệu, khuyến mãi và báo cáo doanh thu.

Hệ thống gồm hai phần tách biệt, giao tiếp với nhau qua REST API:

- **Backend**: ASP.NET Core Web API (.NET 8), tổ chức theo kiến trúc Clean Architecture, sử dụng Entity Framework Core với cơ sở dữ liệu SQL Server.
- **Frontend**: Ứng dụng web dạng SPA (Single Page Application) xây dựng bằng React, phục vụ cả giao diện quản trị (CMS) lẫn giao diện bán hàng tại quầy (POS).

---

## 1. Kiến trúc hệ thống

Phần backend được chia thành 4 project độc lập theo nguyên tắc Clean Architecture, đảm bảo tách biệt trách nhiệm và giảm phụ thuộc chéo giữa các tầng:

| Project | Vai trò |
|---|---|
| `POSSystem.Domain` | Tầng lõi: chứa các thực thể nghiệp vụ (Entity), hằng số dùng chung. Không phụ thuộc vào bất kỳ project nào khác. |
| `POSSystem.Application` | Chứa DTO, interface dịch vụ, và các thuật toán nghiệp vụ thuần (tính khuyến mãi, sinh mã QR thanh toán, xử lý múi giờ...). Không phụ thuộc framework hay hạ tầng cụ thể. |
| `POSSystem.Infrastructure` | Cài đặt cụ thể của các interface ở tầng Application: truy cập cơ sở dữ liệu qua Entity Framework Core, dịch vụ kho, dịch vụ sinh ảnh QR, các bản ghi Migration. |
| `POSSystem.API` | Tầng trình diễn: các Controller expose REST API, cấu hình xác thực/phân quyền, dependency injection, Swagger. |

Chiều phụ thuộc đi từ ngoài vào trong (`API` → `Infrastructure`/`Application` → `Domain`), giúp phần lõi nghiệp vụ không bị ràng buộc vào công nghệ hạ tầng và có thể kiểm thử độc lập.

Phần frontend (`pos-frontend`) là một ứng dụng React duy nhất, dùng React Router để phân luồng giữa hai khu vực giao diện: khu vực quản trị (CMS) và khu vực bán hàng (POS), theo đúng phạm vi truy cập được cấp cho từng tài khoản.

---

## 2. Tính năng chính

### Xác thực & Phân quyền
- Đăng nhập bằng email/mật khẩu, phát hành JSON Web Token (JWT) chứa thông tin vai trò và phạm vi truy cập.
- Phân quyền theo hai lớp: phạm vi đăng nhập (`WEB_ADMIN`, `POS`, hoặc `BOTH`) quyết định khu vực giao diện được vào, và vai trò (Employee Role) quyết định các thao tác cụ thể được phép thực hiện.
- Chốt chặn phía frontend (điều hướng đúng khu vực theo phạm vi tài khoản) kết hợp với kiểm tra quyền ở từng endpoint API.

### Quản lý Chi nhánh, Khu vực & Bàn
- Quản lý danh sách chi nhánh, khu vực phục vụ và sơ đồ bàn trong từng chi nhánh.

### Quản lý Thực đơn
- Quản lý danh mục, sản phẩm/món ăn, đơn vị tính, loại sản phẩm và các tùy chọn tùy biến món (customization).
- Lịch giảm giá theo thời gian cho từng sản phẩm (Menu Schedule), áp dụng tự động trong khung giờ được cấu hình.

### Quản lý Kho nguyên liệu (Inventory)
- Khai báo định lượng (công thức chế biến) cho từng sản phẩm: một sản phẩm gồm nhiều nguyên liệu với số lượng tương ứng.
- Tồn kho được theo dõi riêng cho nguyên liệu và cho sản phẩm bán trực tiếp có quản lý tồn kho, theo từng chi nhánh.
- Tự động trừ kho theo định lượng khi bán hàng, tự động hoàn kho khi hủy hoặc sửa đơn.
- Phiếu nhập/xuất kho thủ công (nhập hàng, kiểm kê, điều chỉnh, xuất hủy) với lịch sử giao dịch đầy đủ, có thể tra cứu theo chi nhánh, loại phiếu và khoảng thời gian.

### Bán hàng tại quầy (POS) & Quản lý Đơn hàng
- Giao diện bán hàng: chọn khu vực/bàn, chọn món, ghi chú, áp dụng giảm giá theo từng dòng món hoặc theo tổng hóa đơn.
- Tạo, xem chi tiết, chỉnh sửa, hủy và xóa đơn hàng; mọi thay đổi được đồng bộ với dữ liệu kho và doanh thu ca làm việc.

### Ca làm việc
- Mở/đóng ca làm việc, ghi nhận tiền quỹ đầu ca, đối soát doanh thu theo ca.

### Khuyến mãi
- Chương trình khuyến mãi theo mã (áp dụng theo phần trăm, có ràng buộc đơn tối thiểu và mức giảm tối đa).
- Combo nhiều món và ưu đãi theo hạng thành viên (quản lý danh mục).
- Giảm giá thủ công theo dòng món hoặc theo tổng hóa đơn ngay trên màn hình bán hàng.

### Thanh toán bằng mã QR
- Cấu hình thông tin nhận tiền (tài khoản ngân hàng, ví MoMo) theo từng chi nhánh.
- Quản lý danh mục ngân hàng (mã BIN) tập trung tại khu vực quản trị.
- Tự động sinh mã QR thanh toán đã gắn sẵn số tiền và nội dung, theo chuẩn VietQR (EMVCo) cho chuyển khoản ngân hàng và theo định dạng P2P cho ví MoMo.

### Cấu hình mẫu hóa đơn
- Tùy biến bố cục hóa đơn in cho từng chi nhánh: nội dung đầu/cuối trang, khổ giấy, cỡ chữ, các trường thông tin hiển thị.

### Báo cáo & Thống kê
- Báo cáo doanh thu theo thời gian, so sánh giữa các chi nhánh, thống kê sản phẩm bán chạy và cơ cấu doanh thu theo phương thức thanh toán.

---

## 3. Công nghệ sử dụng

### Backend

| Thành phần | Công nghệ |
|---|---|
| Nền tảng | .NET 8 (ASP.NET Core Web API) |
| Truy cập dữ liệu | Entity Framework Core 8 (`Microsoft.EntityFrameworkCore.SqlServer`) |
| Cơ sở dữ liệu | Microsoft SQL Server |
| Xác thực | JWT Bearer (`Microsoft.AspNetCore.Authentication.JwtBearer`) |
| Mapping đối tượng | AutoMapper |
| Sinh ảnh mã QR | QRCoder |
| Tài liệu API | Swagger / Swashbuckle |

### Frontend

| Thành phần | Công nghệ |
|---|---|
| Thư viện giao diện | React 19 |
| Công cụ build | Vite |
| Bộ component UI | Ant Design (AntD) |
| Định tuyến | React Router |
| Gọi API | Axios |
| Xử lý thời gian | Day.js |
| Biểu đồ báo cáo | Recharts |
| Giải mã JWT phía client | jwt-decode |

---

## 4. Cấu trúc thư mục

```
POSSystem/
├── POSSystem.API/              # Web API, Controllers, cấu hình khởi động
├── POSSystem.Application/      # DTO, interface, thuật toán nghiệp vụ thuần
├── POSSystem.Domain/           # Entity, hằng số miền nghiệp vụ
├── POSSystem.Infrastructure/   # EF Core, Migrations, cài đặt dịch vụ
├── pos-frontend/               # Ứng dụng React (CMS + màn hình POS)
├── POSSystem.sln                # Solution file (.NET)
└── start-dev.bat                # Script khởi động nhanh backend + frontend (Windows)
```

---

## 5. Yêu cầu hệ thống

Trước khi cài đặt, môi trường cần có:

- **.NET SDK 8.0** trở lên.
- **Node.js** bản LTS hiện hành và **npm** (đi kèm Node.js).
- **Microsoft SQL Server** (bản đầy đủ hoặc SQL Server Express/LocalDB) và công cụ quản trị (SQL Server Management Studio hoặc tương đương) để tạo/kiểm tra cơ sở dữ liệu.
- **EF Core CLI Tools** (`dotnet-ef`) để chạy migration:
  ```
  dotnet tool install --global dotnet-ef
  ```
- IDE khuyến nghị: Visual Studio 2022 hoặc Visual Studio Code (kèm extension C# và ESLint).

---

## 6. Hướng dẫn cài đặt

### Bước 1 — Lấy mã nguồn

```
git clone <đường-dẫn-repository>
cd POSSystem
```

### Bước 2 — Cấu hình backend

Mở `POSSystem.API/appsettings.json` (hoặc tạo `appsettings.Development.json` để không ảnh hưởng cấu hình gốc) và cập nhật:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=<TÊN_SERVER_SQL>;Database=POSSystemDb;Trusted_Connection=True;TrustServerCertificate=True;"
  },
  "Jwt": {
    "Key": "<CHUỖI_BÍ_MẬT_ÍT_NHẤT_32_KÝ_TỰ>",
    "Issuer": "POSSystemAPI",
    "Audience": "POSSystemUsers",
    "ExpireDays": 1
  }
}
```

> `ConnectionStrings.DefaultConnection` cần trỏ đúng tên instance SQL Server đang chạy trên máy triển khai. `Jwt.Key` phải là một chuỗi bí mật đủ dài và **không nên dùng chung giá trị mặc định trong mã nguồn khi triển khai thật**.

### Bước 3 — Khởi tạo cơ sở dữ liệu

Chạy migration để tạo toàn bộ schema từ project `POSSystem.Infrastructure`:

```
dotnet ef database update --project POSSystem.Infrastructure --startup-project POSSystem.API
```

### Bước 4 — Chạy backend

```
cd POSSystem.API
dotnet restore
dotnet run --launch-profile https
```

Mặc định API chạy tại `https://localhost:7136`, tài liệu Swagger tại `https://localhost:7136/swagger`.

### Bước 5 — Cấu hình & chạy frontend

```
cd pos-frontend
npm install
```

Mặc định frontend gọi API tại `https://localhost:7136/api`. Nếu backend chạy ở địa chỉ khác, tạo file `.env` trong thư mục `pos-frontend` với nội dung:

```
VITE_API_URL=https://<địa-chỉ-backend>/api
```

Sau đó khởi động:

```
npm run dev
```

Frontend mặc định chạy tại `http://localhost:5173`.

### Cách khác — khởi động nhanh trên Windows

Trên Windows, có thể chạy đồng thời backend và frontend bằng:

```
start-dev.bat
```

Script này mở hai cửa sổ dòng lệnh riêng biệt cho backend (`dotnet run --launch-profile https`) và frontend (`npm run dev`).

---

## 7. Khởi tạo dữ liệu ban đầu

Hệ thống hiện chưa có cơ chế tạo tài khoản quản trị mẫu tự động khi khởi tạo cơ sở dữ liệu. Sau khi chạy migration lần đầu, cần khởi tạo thủ công tối thiểu:

1. Một bản ghi **chức vụ (Employee Role)** với `LoginScope = "WEB_ADMIN"` (để truy cập khu vực quản trị mà không bắt buộc gán chi nhánh).
2. Một bản ghi **nhân viên (Employee)** với `Status = "ACTIVE"`, gắn với chức vụ vừa tạo, dùng làm tài khoản quản trị đầu tiên để đăng nhập.

Việc khởi tạo có thể thực hiện bằng cách chèn dữ liệu trực tiếp vào cơ sở dữ liệu (SQL) hoặc bổ sung dữ liệu mẫu (seed data) vào Migration trước khi triển khai. Sau khi có tài khoản quản trị đầu tiên, các tài khoản/chi nhánh/chức vụ còn lại có thể được tạo qua giao diện quản trị.

> **Lưu ý về xác thực hiện tại**: cơ chế kiểm tra mật khẩu đăng nhập trong phiên bản hiện tại đang ở dạng đơn giản hóa cho mục đích phát triển (chưa áp dụng băm/lưu trữ mật khẩu theo từng tài khoản). Đây là hạng mục **bắt buộc phải hoàn thiện** (băm mật khẩu, ví dụ bằng BCrypt/PBKDF2, và cơ chế đổi mật khẩu) trước khi đưa hệ thống vào môi trường sử dụng thật.

---

## 8. Triển khai (Deployment)

### Backend

Build bản phát hành (release) của Web API:

```
dotnet publish POSSystem.API -c Release -o ./publish
```

Thư mục `./publish` chứa toàn bộ file cần thiết để chạy trên môi trường đích, có thể lưu trữ bằng IIS, một dịch vụ hệ điều hành (Windows Service/systemd đứng sau reverse proxy), hoặc container hóa bằng Docker.

### Frontend

Build bản tĩnh để triển khai:

```
cd pos-frontend
npm run build
```

Kết quả nằm trong thư mục `dist/`, có thể phục vụ bằng bất kỳ máy chủ web tĩnh nào (Nginx, IIS, hoặc CDN) hoặc tích hợp cùng backend. Trước khi build, cần đặt biến môi trường `VITE_API_URL` trỏ đúng địa chỉ API của môi trường triển khai (qua file `.env.production` hoặc biến môi trường của hệ thống CI/CD).

### Các điểm cần rà soát trước khi triển khai production

- **CORS**: cấu hình hiện tại (`AllowAll`) cho phép mọi nguồn gọi API, phù hợp cho môi trường phát triển nhưng cần giới hạn lại theo đúng domain của frontend khi triển khai thật.
- **Khóa JWT**: thay giá trị `Jwt:Key` mặc định bằng một chuỗi bí mật riêng, quản lý qua biến môi trường hoặc dịch vụ quản lý secret thay vì lưu trong file cấu hình đi kèm mã nguồn.
- **HTTPS**: đảm bảo chứng chỉ TLS hợp lệ cho cả backend và frontend ở môi trường thật.
- **Sao lưu cơ sở dữ liệu**: thiết lập lịch sao lưu (backup) định kỳ cho SQL Server và kiểm thử quy trình khôi phục — hệ thống hiện chưa tích hợp cơ chế sao lưu tự động.
- **Giám sát & ghi log**: bổ sung giải pháp giám sát/logging tập trung phù hợp với hạ tầng triển khai thực tế.

---

## 9. Giới hạn hiện tại

Để việc sử dụng và phát triển tiếp được minh bạch, một số giới hạn kỹ thuật của phiên bản hiện tại:

- Chưa có bộ kiểm thử tự động (unit test/integration test); việc kiểm thử hiện thực hiện thủ công qua giao diện và Swagger.
- Kiến trúc là client-server thuần, chưa hỗ trợ chế độ hoạt động ngoại tuyến (offline) khi mất kết nối mạng giữa máy bán hàng và máy chủ.
- Chưa tích hợp xác nhận thanh toán tự động qua webhook ngân hàng/ví điện tử; việc xác nhận đã nhận tiền vẫn do nhân viên thao tác thủ công sau khi khách quét mã QR.
- Chưa tích hợp trực tiếp với máy in hóa đơn nhiệt qua giao thức chuyên dụng (ESC/POS); việc in hóa đơn hiện dựa trên chức năng in của trình duyệt.
- Cơ chế đăng nhập cần được hoàn thiện thêm về bảo mật (xem mục 7) trước khi triển khai môi trường sử dụng thật.
