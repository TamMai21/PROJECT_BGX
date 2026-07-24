* LOCAL

I, Chuẩn bị

Yêu cầu: phải chạy docker-compose trước đó để có db
1, Lấy các file trong local_config ghi đè trực tiếp vào thư mục config trong src
2, Vào .env, đổi dòng DBADMIN thành
  DBADMIN =  mongodb://root:password12345@localhost:27018/DatabaseParking2?authSource=admin 


II, chạy

1, npm i 
2, Sửa thông tin két nối nếu cần

II, Tạo db

1, mở git bash tại root project, chạy

            npx sequelize db:migrate --migrations-path src/migrations

ko đổi tên các file migration

2, Chạy xong thì tại thư mục chứa backend, mở cmd Chạy xem có load đc model ko

            node src/models/index.js

nếu log đc ra ntn thì ok:
>>>>>>>>>>>>>> Models Loaded: [
  'Ewallet',
  'Group',
  'Group_Role',
  'ParkingLot',
  'Role',
  'User',
  'UserAccount'
]


