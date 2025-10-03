const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const http = require("http");
const notificationRoutes = require("./routes/notificationRoutes");
const { setupSocket, userSockets } = require("./socket"); // Import userSockets từ socket.js

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json());

// Kết nối MongoDB
mongoose
  .connect("mongodb://root:password12345@mongo-server:27017/DatabaseParking2?authSource=admin", {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ MongoDB error:", err));

// Socket.IO
const io = require("socket.io")(server, {
  cors: { origin: "*" },
});
app.set("socketio", io); // Đặt io cho toàn bộ ứng dụng

// Truyền `userSockets` vào `req` trong middleware sau khi Socket.IO đã khởi tạo
app.use((req, res, next) => {
  req.io = io;
  req.userSockets = userSockets; // Truyền userSockets vào req
  next();
});

app.use("/api/notifications", notificationRoutes); // Dùng route đã khai báo

setupSocket(io); // Khởi tạo socket

// Start server
const PORT = 3001;
server.listen(PORT, () => {
  console.log(`🚀 Server listening on port ${PORT}`);
});
