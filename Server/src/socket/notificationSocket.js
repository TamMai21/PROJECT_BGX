// socket.js
const Notification = require("../modelsMongo/Notification");

const userSockets = new Map(); // userId -> socket.id

function setupSocket(io) {
  io.on("connection", (socket) => {
    console.log("🔌 New socket connected");

    socket.on("register", async (userId) => {
      userSockets.set(userId, socket.id);
      console.log(`✅ User ${userId} registered with socket ${socket.id}`);

      // 🔄 Gửi các thông báo chưa đọc từ MongoDB cho user khi đăng nhập
      const unread = await Notification.find({ userId, isRead: false }).sort({
        createdAt: -1,
      });

      unread.forEach((notification) => {
        socket.emit("new_notification", notification);
      });
    });

    socket.on("disconnect", () => {
      // Xóa user đã ngắt kết nối
      for (const [uid, sid] of userSockets.entries()) {
        if (sid === socket.id) {
          userSockets.delete(uid);
          break;
        }
      }
      console.log(`❌ Socket disconnected: ${socket.id}`);
    });
  });

  
}

module.exports = { setupSocket, userSockets };
