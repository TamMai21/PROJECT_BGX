1, mở git bash tại thư mục chưa project, chạy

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


