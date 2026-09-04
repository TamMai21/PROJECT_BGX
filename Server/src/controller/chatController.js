import chatServices from "../services/chatServices";

const chat = async (req, res) => {
  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  if (!message) {
    return res.status(400).json({ EC: 0, EM: "Vui lòng nhập câu hỏi.", DT: null });
  }
  if (message.length > 2000) {
    return res.status(400).json({ EC: 0, EM: "Câu hỏi không được vượt quá 2.000 ký tự.", DT: null });
  }

  const userCode = req.user?.userCode || req.user?.userData?.userCode;
  if (!userCode) {
    return res.status(401).json({ EC: -1, EM: "Không xác định được tài khoản đăng nhập.", DT: null });
  }

  try {
    const result = await chatServices.reply({
      message,
      history: Array.isArray(req.body?.history) ? req.body.history : [],
      userCode,
    });
    return res.status(200).json({ EC: 1, EM: "Chat successfully", DT: result });
  } catch (error) {
    console.error("Chat assistant error:", error);
    return res.status(500).json({
      EC: -1,
      EM: "Trợ lý chưa thể truy xuất dữ liệu. Vui lòng thử lại sau.",
      DT: null,
    });
  }
};

export default { chat };
