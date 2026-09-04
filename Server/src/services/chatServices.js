import axios from "axios";
import db from "../models/index";
import userServices from "./userServices";
import vehicleServices from "./vehicleService";
const {
  normalizeText,
  contextualIntent,
  detectSupportCategory,
  sanitizeModelAnswer,
} = require("./chatIntent");

const OLLAMA_URL = process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen2.5:3b";
const OLLAMA_TIMEOUT_MS = Number(process.env.OLLAMA_TIMEOUT_MS) || 120000;

const formatMoney = (value) => `${Number(value || 0).toLocaleString("vi-VN")} đ`;
const normalizePlate = (value = "") => String(value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

const buildResult = (answer, cards = [], actions = []) => ({ answer, cards, actions });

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
  if (!wallet) return buildResult("Mình chưa tìm thấy ví điện tử gắn với tài khoản của bạn.");

  const answer = [
    `Số dư hiện tại: ${formatMoney(wallet.balance)}.`,
    `Trạng thái ví: ${wallet.status || "chưa xác định"}.`,
    `Giao dịch gần nhất: ${formatDateTime(wallet.lastTransactionDate)}.`,
  ].join("\n");
  return buildResult(answer, [{
    type: "wallet",
    title: "Ví IUH Parking",
    balance: Number(wallet.balance || 0),
    status: wallet.status || "UNKNOWN",
    lastTransactionDate: wallet.lastTransactionDate,
  }], [{ type: "navigate", label: "Xem ví", route: "/user/ewalletInfo" }]);
};

const answerTransactions = async (userCode) => {
  const wallet = await getWallet(userCode);
  if (!wallet) return buildResult("Mình chưa tìm thấy ví điện tử gắn với tài khoản của bạn.");

  const response = await userServices.getTransactionHistory(wallet.ewalletId);
  const transactions = Array.isArray(response?.DT) ? response.DT.slice(0, 5) : [];
  if (!transactions.length) return buildResult("Ví của bạn chưa có lịch sử giao dịch.");

  const lines = transactions.map((item, index) => {
    const type = normalizeText(item.type) === "receive" ? "Nhận" : "Chi";
    const description = item.description || item.parkingLotName || item.packageName || "Giao dịch ví";
    return `${index + 1}. ${type} ${formatMoney(item.amount)} — ${description} (${formatDateTime(item.date)})`;
  });
  return buildResult(
    `5 giao dịch gần nhất:\n${lines.join("\n")}`,
    [{ type: "transactions", title: "Giao dịch gần nhất", items: transactions }],
    [{ type: "navigate", label: "Mở ví", route: "/user/ewalletInfo" }]
  );
};

const answerVehicles = async (userCode) => {
  const [registeredVehicles, historyResponse] = await Promise.all([
    vehicleServices.getUserVehicles(userCode),
    userServices.getAllTicketUser({ userCode }),
  ]);
  const vehicles = Array.isArray(registeredVehicles) ? registeredVehicles : [];
  const tickets = Array.isArray(historyResponse?.DT) ? historyResponse.DT : [];
  const latestTicketByPlate = new Map();

  tickets.forEach((ticket) => {
    const plate = ticket.licensePlate || ticket.vehicle?.plate;
    const key = normalizePlate(plate);
    if (key && key !== "NA" && !latestTicketByPlate.has(key)) latestTicketByPlate.set(key, ticket);
  });

  const currentTicketByPlate = new Map(
    [...latestTicketByPlate.entries()].filter(([, ticket]) => ticket.type === "IN" && !ticket.timeOut)
  );
  const resolvedVehicles = vehicles.map((vehicle) => {
    const currentTicket = currentTicketByPlate.get(normalizePlate(vehicle.licensePlate));
    return {
      ...vehicle,
      inStation: currentTicket?.parkingLotName || currentTicket?.stationId || vehicle.inStation || null,
      currentTimeIn: currentTicket?.timeIn || null,
    };
  });

  currentTicketByPlate.forEach((ticket, key) => {
    if (resolvedVehicles.some((vehicle) => normalizePlate(vehicle.licensePlate) === key)) return;
    resolvedVehicles.push({
      licensePlate: ticket.licensePlate || ticket.vehicle?.plate,
      brand: ticket.vehicle?.type || "Phương tiện",
      status: "active",
      inStation: ticket.parkingLotName || ticket.stationId || null,
      currentTimeIn: ticket.timeIn || null,
    });
  });

  if (!resolvedVehicles.length) return buildResult(
    "Bạn chưa có phương tiện nào được đăng ký trong hệ thống.",
    [],
    [{ type: "navigate", label: "Đăng ký phương tiện", route: "/user/register-vehicle" }]
  );

  const lines = resolvedVehicles.map((vehicle, index) => {
    const station = vehicle.inStation
      ? `đang ở ${vehicle.inStation}${vehicle.currentTimeIn ? ` từ ${formatDateTime(vehicle.currentTimeIn)}` : ""}`
      : "hiện không ở trong bãi";
    return `${index + 1}. ${vehicle.licensePlate || "Chưa có biển số"} — ${vehicle.brand || vehicle.modelCode || "Phương tiện"}, ${station}, trạng thái ${vehicle.status || "chưa xác định"}.`;
  });
  return buildResult(
    `Phương tiện của bạn:\n${lines.join("\n")}`,
    resolvedVehicles.map((vehicle) => ({
      type: "vehicle",
      title: vehicle.licensePlate || "Phương tiện",
      subtitle: vehicle.brand || vehicle.modelCode || "Chưa có thông tin loại xe",
      status: vehicle.status || "UNKNOWN",
      inStation: vehicle.inStation || null,
      timeIn: vehicle.currentTimeIn || null,
    })),
    [{ type: "navigate", label: "Xem phương tiện", route: "/user/vehicles" }]
  );
};

const answerParkingLots = async () => {
  const response = await userServices.getListParkingLots();
  const lots = Array.isArray(response?.DT) ? response.DT : [];
  if (!lots.length) return buildResult("Hiện chưa lấy được thông tin chỗ trống của các bãi xe.");

  const lines = lots.map((lot, index) =>
    `${index + 1}. ${lot.description || lot.parkingLotName}: ${Number(lot.capacity || 0).toLocaleString("vi-VN")} chỗ trống (${lot.status || "chưa rõ trạng thái"}).`
  );
  return buildResult(`Tình trạng các bãi xe:\n${lines.join("\n")}`, lots.map((lot) => ({
    type: "parking_lot",
    title: lot.description || lot.parkingLotName,
    parkingLotId: lot.parkingLotId,
    capacity: Number(lot.capacity || 0),
    status: lot.status || "UNKNOWN",
  })));
};

const answerParkingHistory = async (userCode) => {
  const response = await userServices.getAllTicketUser({ userCode });
  const tickets = Array.isArray(response?.DT) ? response.DT.slice(0, 5) : [];
  if (!tickets.length) return buildResult("Bạn chưa có lịch sử gửi xe.");

  const lines = tickets.map((ticket, index) => {
    const plate = ticket.licensePlate || ticket.vehicle?.plate || "N/A";
    const timeOut = ticket.timeOut ? `, ra ${formatDateTime(ticket.timeOut)}` : ", chưa ghi nhận giờ ra";
    return `${index + 1}. ${plate} tại ${ticket.parkingLotName || ticket.stationId || "bãi xe"}: vào ${formatDateTime(ticket.timeIn)}${timeOut}, phí ${formatMoney(ticket.cost)}.`;
  });
  return buildResult(
    `5 lượt gửi xe gần nhất:\n${lines.join("\n")}`,
    [{ type: "parking_history", title: "Lịch sử gần nhất", items: tickets }],
    [{ type: "navigate", label: "Xem toàn bộ lịch sử", route: "/user/historyInOut" }]
  );
};

const answerMembership = async (userCode) => {
  const detail = await userServices.getUserDetail(userCode);
  const membership = detail?.activePackage;
  if (!membership?.packageId || membership.status !== "ACTIVE") {
    return buildResult(
      "Bạn chưa có gói gửi xe đang hoạt động. Bạn có thể mở mục “Gói gửi xe” để xem và đăng ký gói phù hợp.",
      [],
      [{ type: "navigate", label: "Xem gói gửi xe", route: "/user/parking-packages" }]
    );
  }

  const answer = [
    `Gói hiện tại: ${membership.packageName || membership.packageId}.`,
    `Trạng thái: ${membership.status}.`,
    `Ngày hết hạn: ${formatDateTime(membership.expiresAt)}.`,
  ].join("\n");
  return buildResult(answer, [{
    type: "membership",
    title: membership.packageName || membership.packageId,
    status: membership.status,
    expiresAt: membership.expiresAt,
  }], [{ type: "navigate", label: "Xem gói thành viên", route: "/user/parking-packages" }]);
};

const fallbackAnswers = {
  greeting: "Xin chào! Mình là Trợ lý IUH Parking. Mình có thể giúp bạn xem số dư ví, phương tiện, lịch sử gửi xe, gói thành viên và chỗ trống của các bãi.",
  incident_help: "Nếu RFID hoặc camera không nhận diện được, hãy lau sạch thẻ/biển số, đưa xe vào đúng vùng camera và thử lại. Nếu vẫn lỗi, hãy liên hệ nhân viên tại cổng; không quẹt liên tục vì có thể tạo bản ghi trùng.",
  general_help: "Mình có thể hỗ trợ: xem số dư và giao dịch ví, phương tiện đã đăng ký, 5 lượt gửi xe gần nhất, gói thành viên, chỗ trống từng bãi và hướng dẫn xử lý lỗi RFID/camera.",
};

const answerIncident = (message) => {
  const category = detectSupportCategory(message);
  return buildResult(
    fallbackAnswers.incident_help,
    [{ type: "incident", title: "Sự cố cần hỗ trợ", category }],
    [{
      type: "create_support_ticket",
      label: "Tạo phiếu hỗ trợ",
      payload: { category, description: message.slice(0, 1000) },
    }]
  );
};

const answerSupportRequest = (message) => {
  const category = detectSupportCategory(message);
  return buildResult(
    "Mình đã chuẩn bị nội dung phiếu hỗ trợ. Bạn hãy kiểm tra và xác nhận trước khi gửi cho nhân viên.",
    [{ type: "incident", title: "Phiếu hỗ trợ mới", category }],
    [{
      type: "create_support_ticket",
      label: "Xác nhận tạo phiếu",
      payload: { category, description: message.slice(0, 1000) },
    }]
  );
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
      think: false,
      keep_alive: "10m",
      messages: [
        {
          role: "system",
          content: "Bạn là Trợ lý IUH Parking. Trả lời tiếng Việt, ngắn gọn và thân thiện. Chỉ hướng dẫn về gửi xe, tài khoản, ví, RFID, camera và sử dụng ứng dụng. Không tự nhận đã chuyển tiền, mở cổng, sửa hoặc xóa dữ liệu. Khi thiếu dữ liệu, nói rõ và hướng dẫn người dùng đến đúng màn hình hoặc nhân viên. Không hiển thị quá trình suy luận nội bộ. /no_think",
        },
        ...safeHistory,
        { role: "user", content: `${message.slice(0, 2000)}\n/no_think` },
      ],
      options: {
        temperature: 0.1,
        num_ctx: 4096,
        num_predict: 256,
      },
    }, { timeout: OLLAMA_TIMEOUT_MS });

    return sanitizeModelAnswer(response?.data?.message?.content) || null;
  } catch (error) {
    console.warn("Ollama unavailable, using chatbot fallback:", error.message);
    return null;
  }
};

const reply = async ({ message, history, userCode }) => {
  const intent = contextualIntent(message, history);
  let result;
  let provider = "parking-system";

  switch (intent) {
    case "wallet": result = await answerWallet(userCode); break;
    case "transactions": result = await answerTransactions(userCode); break;
    case "vehicles": result = await answerVehicles(userCode); break;
    case "parking_lots": result = await answerParkingLots(); break;
    case "parking_history": result = await answerParkingHistory(userCode); break;
    case "membership": result = await answerMembership(userCode); break;
    case "incident_help": result = answerIncident(message); break;
    case "support_request": result = answerSupportRequest(message); break;
    default: {
      const ollamaAnswer = await askOllama(message, history);
      provider = ollamaAnswer ? "ollama" : "fallback";
      result = buildResult(ollamaAnswer || fallbackAnswers[intent] || fallbackAnswers.general_help);
    }
  }

  return {
    ...result,
    intent,
    provider,
    suggestions: ["Số dư ví của tôi", "Xe của tôi đang ở đâu?", "Bãi nào còn chỗ?", "Lịch sử gửi xe gần đây"],
  };
};

export default { reply };
