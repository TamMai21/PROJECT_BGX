import axios from "axios";
import db from "../models/index";
import userServices from "./userServices";
import vehicleServices from "./vehicleService";

const OLLAMA_URL = process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen2.5:3b";

const normalizeText = (value = "") => value
  .toString()
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/đ/g, "d")
  .replace(/Đ/g, "D")
  .toLowerCase()
  .trim();

const formatMoney = (value) => `${Number(value || 0).toLocaleString("vi-VN")} đ`;

const formatDateTime = (value) => {
  if (!value) return "chưa có";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "chưa có";
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(date);
};

const detectIntent = (message) => {
  const text = normalizeText(message);

  if (/giao dich|nap tien|chuyen tien|bi tru|tru tien/.test(text)) return "transactions";
  if (/so du|vi dien tu|vi cua toi|tai khoan vi/.test(text)) return "wallet";
  if (/lich su|vao ra|gui xe gan day|luot gui/.test(text)) return "parking_history";
  if (/goi thanh vien|goi gui xe|goi do xe|membership/.test(text)) return "membership";
  if (/bai xe|cho trong|con cho|suc chua|dau xe o dau/.test(text)) return "parking_lots";
  if (/bien so|phuong tien|xe cua toi|xe dang|dang ky xe/.test(text)) return "vehicles";
  if (/mat the|rfid|camera|nhan dien|quet the|scanner/.test(text)) return "incident_help";
  if (/xin chao|chao ban|hello|hi\b/.test(text)) return "greeting";
  return "general_help";
};

const getWallet = async (userCode) => {
  const account = await db.UserAccount.findOne({
    where: { userCode },
    attributes: ["ewalletId"],
    include: [{ model: db.Ewallet }],
  });
  return account?.Ewallet || null;
};

const answerWallet = async (userCode) => {
  const wallet = await getWallet(userCode);
  if (!wallet) return "Mình chưa tìm thấy ví điện tử gắn với tài khoản của bạn.";

  return [
    `Số dư hiện tại: ${formatMoney(wallet.balance)}.`,
    `Trạng thái ví: ${wallet.status || "chưa xác định"}.`,
    `Giao dịch gần nhất: ${formatDateTime(wallet.lastTransactionDate)}.`,
  ].join("\n");
};

const answerTransactions = async (userCode) => {
  const wallet = await getWallet(userCode);
  if (!wallet) return "Mình chưa tìm thấy ví điện tử gắn với tài khoản của bạn.";

  const response = await userServices.getTransactionHistory(wallet.ewalletId);
  const transactions = Array.isArray(response?.DT) ? response.DT.slice(0, 5) : [];
  if (!transactions.length) return "Ví của bạn chưa có lịch sử giao dịch.";

  const lines = transactions.map((item, index) => {
    const type = normalizeText(item.type) === "receive" ? "Nhận" : "Chi";
    const description = item.description || item.parkingLotName || item.packageName || "Giao dịch ví";
    return `${index + 1}. ${type} ${formatMoney(item.amount)} — ${description} (${formatDateTime(item.date)})`;
  });
  return `5 giao dịch gần nhất:\n${lines.join("\n")}`;
};

const answerVehicles = async (userCode) => {
  const vehicles = await vehicleServices.getUserVehicles(userCode);
  if (!vehicles.length) return "Bạn chưa có phương tiện nào được đăng ký trong hệ thống.";

  const lines = vehicles.map((vehicle, index) => {
    const station = vehicle.inStation ? `đang ở bãi ${vehicle.inStation}` : "hiện không ở trong bãi";
    return `${index + 1}. ${vehicle.licensePlate || "Chưa có biển số"} — ${vehicle.brand || vehicle.modelCode || "Phương tiện"}, ${station}, trạng thái ${vehicle.status || "chưa xác định"}.`;
  });
  return `Phương tiện của bạn:\n${lines.join("\n")}`;
};

const answerParkingLots = async () => {
  const response = await userServices.getListParkingLots();
  const lots = Array.isArray(response?.DT) ? response.DT : [];
  if (!lots.length) return "Hiện chưa lấy được thông tin chỗ trống của các bãi xe.";

  const lines = lots.map((lot, index) =>
    `${index + 1}. ${lot.description || lot.parkingLotName}: ${Number(lot.capacity || 0).toLocaleString("vi-VN")} chỗ trống (${lot.status || "chưa rõ trạng thái"}).`
  );
  return `Tình trạng các bãi xe:\n${lines.join("\n")}`;
};

const answerParkingHistory = async (userCode) => {
  const response = await userServices.getAllTicketUser({ userCode });
  const tickets = Array.isArray(response?.DT) ? response.DT.slice(0, 5) : [];
  if (!tickets.length) return "Bạn chưa có lịch sử gửi xe.";

  const lines = tickets.map((ticket, index) => {
    const plate = ticket.licensePlate || ticket.vehicle?.plate || "N/A";
    const timeOut = ticket.timeOut ? `, ra ${formatDateTime(ticket.timeOut)}` : ", chưa ghi nhận giờ ra";
    return `${index + 1}. ${plate} tại ${ticket.parkingLotName || ticket.stationId || "bãi xe"}: vào ${formatDateTime(ticket.timeIn)}${timeOut}, phí ${formatMoney(ticket.cost)}.`;
  });
  return `5 lượt gửi xe gần nhất:\n${lines.join("\n")}`;
};

const answerMembership = async (userCode) => {
  const detail = await userServices.getUserDetail(userCode);
  const membership = detail?.activePackage;
  if (!membership?.packageId || membership.status !== "ACTIVE") {
    return "Bạn chưa có gói gửi xe đang hoạt động. Bạn có thể mở mục “Gói gửi xe” để xem và đăng ký gói phù hợp.";
  }

  return [
    `Gói hiện tại: ${membership.packageName || membership.packageId}.`,
    `Trạng thái: ${membership.status}.`,
    `Ngày hết hạn: ${formatDateTime(membership.expiresAt)}.`,
  ].join("\n");
};

const fallbackAnswers = {
  greeting: "Xin chào! Mình là Trợ lý IUH Parking. Mình có thể giúp bạn xem số dư ví, phương tiện, lịch sử gửi xe, gói thành viên và chỗ trống của các bãi.",
  incident_help: "Nếu RFID hoặc camera không nhận diện được, hãy lau sạch thẻ/biển số, đưa xe vào đúng vùng camera và thử lại. Nếu vẫn lỗi, hãy liên hệ nhân viên tại cổng; không quẹt liên tục vì có thể tạo bản ghi trùng.",
  general_help: "Mình có thể hỗ trợ: xem số dư và giao dịch ví, phương tiện đã đăng ký, 5 lượt gửi xe gần nhất, gói thành viên, chỗ trống từng bãi và hướng dẫn xử lý lỗi RFID/camera.",
};

const askOllama = async (message, history = []) => {
  if (process.env.OLLAMA_ENABLED !== "true") return null;

  const safeHistory = history
    .filter((item) => ["user", "assistant"].includes(item?.role) && typeof item?.content === "string")
    .slice(-6)
    .map((item) => ({ role: item.role, content: item.content.slice(0, 1000) }));

  try {
    const response = await axios.post(`${OLLAMA_URL}/api/chat`, {
      model: OLLAMA_MODEL,
      stream: false,
      messages: [
        {
          role: "system",
          content: "Bạn là Trợ lý IUH Parking. Trả lời tiếng Việt, ngắn gọn và thân thiện. Chỉ hướng dẫn về gửi xe, tài khoản, ví, RFID, camera và sử dụng ứng dụng. Không tự nhận đã chuyển tiền, mở cổng, sửa hoặc xóa dữ liệu. Khi thiếu dữ liệu, nói rõ và hướng dẫn người dùng đến đúng màn hình hoặc nhân viên.",
        },
        ...safeHistory,
        { role: "user", content: message.slice(0, 2000) },
      ],
      options: { temperature: 0.2 },
    }, { timeout: 20000 });

    return response?.data?.message?.content?.trim() || null;
  } catch (error) {
    console.warn("Ollama unavailable, using chatbot fallback:", error.message);
    return null;
  }
};

const reply = async ({ message, history, userCode }) => {
  const intent = detectIntent(message);
  let answer;

  switch (intent) {
    case "wallet": answer = await answerWallet(userCode); break;
    case "transactions": answer = await answerTransactions(userCode); break;
    case "vehicles": answer = await answerVehicles(userCode); break;
    case "parking_lots": answer = await answerParkingLots(); break;
    case "parking_history": answer = await answerParkingHistory(userCode); break;
    case "membership": answer = await answerMembership(userCode); break;
    default:
      answer = await askOllama(message, history) || fallbackAnswers[intent] || fallbackAnswers.general_help;
  }

  return {
    answer,
    intent,
    provider: ["general_help", "greeting", "incident_help"].includes(intent) && process.env.OLLAMA_ENABLED === "true"
      ? "ollama-or-fallback"
      : "parking-system",
    suggestions: ["Số dư ví của tôi", "Xe của tôi đang ở đâu?", "Bãi nào còn chỗ?", "Lịch sử gửi xe gần đây"],
  };
};

export default { reply };
