*** các command tạo model và tương tác với sequelize cho SQL (ORM) theo thứ tự:
*đọc thêm ở đây: https://sequelize.org/docs/v6/*
- Khởi tạo sequelize sau khi tạo file.sequelizerc sau khi chạy npm i sequelize sequelize-cli: mở git bash nhập: node_modules/.bin/sequelize init
- Tạo model và migration tương ứng bằng sequelize:
npx sequelize-cli model:genereate --name User --attributes firstName:string,lastname:string,email:string (các field khai báo ở sau --attribute)

- Sau khi tạo thành công, sẽ có 1 file ở migrations và 2 file ở models (1 trong 2 sẽ có tên giống với tên ở sau --name trong bước 2, ở đây là User). Mỗi 1 file giống file User là 1 bảng trong db, có thể chỉnh sửa. Sau đó để TẠO bằng map (ánh xạ) model lên database bằng câu lệnh ở git bash:   npx sequelize-cli db:migrate
Đặc biệt chú ý port ở phần "development" ở file config/config.json. Nếu không sử dụng port mặc định thì thêm port

- Khi chạy xong vào database sẽ có table. Trong database sẽ luôn có 1 table tên sequelizemeta có chức năng tương tự github nhưng dành cho db

- Khởi tạo seeder: chạy  npx sequelize-cli seed:generate --name demo-user ở gitbash. Sau khi chạy sẽ có 1 file ở seeders. Seeders dùng để hard cứng data vào db (data mẫu). Đọc thêm trong các file seeders nằm trong folder seeders

- Chèn các data mẫu trong các file seeders bằng câu:  npx sequelize-cli db:seed:all


***Cách hoạt động của token JWT

- Sau khi đăng nhập lần đầu (sử dụng mã và password). Dùng mã người dùng đc lấy từ req khi đăng nhập gửi lên server để xác thực xem họ là ai (User/Employee) - định danh người dùng
- Khi gửi req lên Server thì sẽ dựa vào mã người dùng xem đó là ai trước khi trả res cho server (chứa phần xác thực người dùng - cho biết họ là ai và đc làm gì, không liên quan tới thông tin cá nhân). Lúc này sẽ sinh ra 1 token dùng cho lần đăng nhập sau (đăng nhập lần sau sẽ tự động)
- Khi nhận dc res từ Server, FE sẽ biết đc người dùng đó có quyền gì. 
- Khi đăng nhập lần sau (tự động đăng nhập, miễn là token còn sống) FE sẽ gửi token lên cho server. Ở đây sẽ check xem token đó có đúng là người dùng đó và họ có đúng các quyền hạn đc định nghĩa không (decode) sau đó trả res cho FE như bình thường. Khi token chết thì phải đăng nhập lại từ đầu


*** Nên quan tâm tới 1 số kiểu tấn công thông qua token bên trong cookies / header trên req: CSRF, XSS, XSRF



*** EC:
+   1: thành công
+   0: ko thành công
+   -1: lỗi 