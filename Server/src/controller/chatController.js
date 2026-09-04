import chatServices from "../services/chatServices";
const ChatAudit = require("../modelsMongo/ChatAudit");
const SupportTicket = require("../modelsMongo/SupportTicket");

const SUPPORT_CATEGORIES = ["RFID", "PLATE_RECOGNITION", "EWALLET", "PARKING_HISTORY", "VEHICLE", "OTHER"];

const getUserCode = (req) => req.user?.userCode || req.user?.userData?.userCode;

const sanitizeAuditMessage = (message) => message
  .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
  .replace(/\b\d{6,}\b/g, "[number]")
  .replace(/Bearer\s+\S+/gi, "Bearer [token]")
  .slice(0, 300);

const writeAudit = async (data) => {
  try {
    await ChatAudit.create(data);
  } catch (error) {
    console.warn("Could not write chatbot audit:", error.message);
  }
};

const createTicketCode = () => {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase();
  return `SP-${date}-${suffix}`;
};

const chat = async (req, res) => {
  const startedAt = Date.now();
  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  if (!message) {
    return res.status(400).json({ EC: 0, EM: "Vui lòng nhập câu hỏi.", DT: null });
  }
  if (message.length > 2000) {
    return res.status(400).json({ EC: 0, EM: "Câu hỏi không được vượt quá 2.000 ký tự.", DT: null });
  }

  const userCode = getUserCode(req);
  if (!userCode) {
    return res.status(401).json({ EC: -1, EM: "Không xác định được tài khoản đăng nhập.", DT: null });
  }

  try {
    const result = await chatServices.reply({
      message,
      history: Array.isArray(req.body?.history) ? req.body.history : [],
      userCode,
    });
    await writeAudit({
      userCode,
      eventType: "CHAT_MESSAGE",
      intent: result.intent,
      provider: result.provider,
      success: true,
      durationMs: Date.now() - startedAt,
      messagePreview: sanitizeAuditMessage(message),
      metadata: { cardCount: result.cards?.length || 0, actionCount: result.actions?.length || 0 },
    });
    return res.status(200).json({ EC: 1, EM: "Chat successfully", DT: result });
  } catch (error) {
    console.error("Chat assistant error:", error);
    await writeAudit({
      userCode,
      eventType: "CHAT_MESSAGE",
      success: false,
      durationMs: Date.now() - startedAt,
      messagePreview: sanitizeAuditMessage(message),
      metadata: { error: error.message },
    });
    return res.status(500).json({
      EC: -1,
      EM: "Trợ lý chưa thể truy xuất dữ liệu. Vui lòng thử lại sau.",
      DT: null,
    });
  }
};

const createSupportTicket = async (req, res) => {
  const userCode = getUserCode(req);
  const description = typeof req.body?.description === "string" ? req.body.description.trim() : "";
  const requestedCategory = String(req.body?.category || "OTHER").toUpperCase();
  const category = SUPPORT_CATEGORIES.includes(requestedCategory) ? requestedCategory : "OTHER";

  if (!userCode) {
    return res.status(401).json({ EC: -1, EM: "Không xác định được tài khoản đăng nhập.", DT: null });
  }

  if (!description || description.length < 5) {
    return res.status(400).json({ EC: 0, EM: "Nội dung sự cố phải có ít nhất 5 ký tự.", DT: null });
  }
  if (description.length > 1000) {
    return res.status(400).json({ EC: 0, EM: "Nội dung sự cố không được vượt quá 1.000 ký tự.", DT: null });
  }

  try {
    const ticket = await SupportTicket.create({
      ticketCode: createTicketCode(),
      userCode,
      category,
      description,
    });
    await writeAudit({
      userCode,
      eventType: "SUPPORT_TICKET_CREATED",
      success: true,
      messagePreview: sanitizeAuditMessage(description),
      metadata: { ticketCode: ticket.ticketCode, category },
    });
    return res.status(201).json({
      EC: 1,
      EM: "Đã tạo phiếu hỗ trợ.",
      DT: {
        ticketCode: ticket.ticketCode,
        category: ticket.category,
        description: ticket.description,
        status: ticket.status,
        createdAt: ticket.createdAt,
      },
    });
  } catch (error) {
    console.error("Create support ticket error:", error);
    return res.status(500).json({ EC: -1, EM: "Không thể tạo phiếu hỗ trợ lúc này.", DT: null });
  }
};

const listSupportTickets = async (req, res) => {
  const userCode = getUserCode(req);
  if (!userCode) {
    return res.status(401).json({ EC: -1, EM: "Không xác định được tài khoản đăng nhập.", DT: [] });
  }
  try {
    const tickets = await SupportTicket.find({ userCode })
      .sort({ createdAt: -1 })
      .limit(20)
      .select("ticketCode category description status createdAt updatedAt")
      .lean();
    return res.status(200).json({ EC: 1, EM: "Lấy danh sách phiếu thành công.", DT: tickets });
  } catch (error) {
    console.error("List support tickets error:", error);
    return res.status(500).json({ EC: -1, EM: "Không thể lấy danh sách phiếu hỗ trợ.", DT: [] });
  }
};

export default { chat, createSupportTicket, listSupportTickets };
