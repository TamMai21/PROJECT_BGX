// routes/notificationRoutes.js
const express = require("express");
const router = express.Router();
const Notification = require("../modelsMongo/Notification");
const { userSockets } = require("../socket/notificationSocket");


// Gửi thông báo mới
// router.post('/', async (req, res) => {
//   const { userId, title, message, type } = req.body;
//   try {
//     const newNoti = new Notification({ userId, title, message, type });
//     await newNoti.save();

//     const io = req.app.get('socketio');
//     const socketId = userSockets.get(userId);
//     if (socketId) {
//       io.to(socketId).emit('new_notification', newNoti);
//     }

//     res.status(201).json(newNoti);
//   } catch (error) {
//     console.error('❌ Error creating notification:', error);
//     res.status(500).json({ error: 'Lỗi tạo thông báo' });
//   }
// });
// routes/notificationRoutes.js
const recentPosts = new Map();

const stripEmoji = (str) => {
  if (!str) return "";
  return str.replace(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|🌟|⏰|🎉|❌/gu, "").trim();
};

router.post("/", async (req, res) => {
  const {
    userId,
    title,
    message,
    type,
    mirrorUserId,
    mirrorTitle,
    mirrorMessage,
  } = req.body;

  try {
    const cleanTitle = stripEmoji(title);
    const cleanMessage = stripEmoji(message);

    // Synchronous in-memory deduping (blocks concurrent race conditions instantly)
    const dedupKey = `${userId}_${type || cleanTitle}_${cleanMessage}`;
    const now = Date.now();
    const lastTime = recentPosts.get(dedupKey) || 0;

    if (now - lastTime < 5000) {
      console.log('⚠️ In-memory blocked duplicate notification within 5s window:', cleanTitle);
      return res.status(200).json({ message: "Duplicate blocked" });
    }
    recentPosts.set(dedupKey, now);

    // Cleanup old keys periodically
    if (recentPosts.size > 1000) {
      for (const [k, t] of recentPosts.entries()) {
        if (now - t > 10000) recentPosts.delete(k);
      }
    }

    const newNoti = new Notification({ userId, title: cleanTitle, message: cleanMessage, type });
    await newNoti.save();

    // Gửi thêm thông báo cho mirrorUserId nếu có
    if (mirrorUserId) {
      const mirrorNoti = new Notification({
        userId: mirrorUserId,
        title: stripEmoji(mirrorTitle || title),
        message: stripEmoji(mirrorMessage || message),
        type,
      });
      await mirrorNoti.save();

      const io = req.app.get("socketio");
      const mirrorSocketId = userSockets.get(mirrorUserId);
      if (mirrorSocketId) {
        io.to(mirrorSocketId).emit("new_notification", mirrorNoti);
      }
    }

    const io = req.app.get("socketio");
    const socketId = userSockets.get(userId);
    if (socketId) {
      io.to(socketId).emit("new_notification", newNoti);
    }

    res.status(201).json(newNoti);
  } catch (error) {
    console.error("❌ Error creating notification:", error);
    res.status(500).json({ error: "Lỗi tạo thông báo" });
  }
});

router.post("/create", async (req, res) => {
  const { userId, message } = req.body;

  try {
    // Lưu thông báo vào cơ sở dữ liệu
    const newNotification = new Notification({ userId, message });
    await newNotification.save();

    // Truyền userSockets từ req.userSockets
    const { userSockets } = req;

    // Kiểm tra nếu userSockets có tồn tại
    if (userSockets.has(userId)) {
      const socketId = userSockets.get(userId);
      const socket = req.io.sockets.sockets.get(socketId);

      if (socket) {
        // Gửi thông báo tới socket của người dùng
        socket.emit("new_notification", newNotification);
        console.log("✅ Notification sent to user:", userId);
      }
    }

    res.status(200).json({ success: true, notification: newNotification });
  } catch (error) {
    console.error("❌ Error creating notification:", error);
    res.status(500).json({ error: "Error creating notification" });
  }
});

// Lấy tất cả thông báo theo userId
router.get("/:userId", async (req, res) => {
  const { userId } = req.params;
  try {
    const notifications = await Notification.find({ userId }).sort({
      createdAt: -1,
    });
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

// Đánh dấu đã đọc
router.put("/:id/read", async (req, res) => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    );
    res.json(notification);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
});

// Đánh dấu tất cả thông báo của user là đã đọc
router.put("/mark-all-read/:userId", async (req, res) => {
  const { userId } = req.params;
  try {
    await Notification.updateMany({ userId, isRead: false }, { isRead: true });
    res.json({ message: "Tất cả thông báo đã được đánh dấu là đã đọc" });
  } catch (error) {
    res.status(500).json({ error: "Lỗi đánh dấu thông báo đã đọc" });
  }
});

module.exports = router;
