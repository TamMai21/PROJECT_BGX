import axios from "axios";
import db from "../data/index";
import userServices from "./userServices";
import adminParkingLotServices from "./advanceServices/admin_parkingLotServices";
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
const normalizePlate = (value = "") => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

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

const answerVehicles = async (userCode, message = "") => {
  const [registeredVehicles, historyResponse] = await Promise.all([
    vehicleServices.getUserVehicles(userCode),
    userServices.getAllTicketUser({ userCode }),
  ]);
  
  // Lọc chỉ giữ xe có biển số hợp lệ
  const vehicles = (Array.isArray(registeredVehicles) ? registeredVehicles : []).filter((v) => {
    const plate = v.licensePlate || v.plate;
    const key = normalizePlate(plate);
    return key && key !== "NA" && key.length >= 4;
  });

  const tickets = Array.isArray(historyResponse?.DT) ? historyResponse.DT : [];
  const latestTicketByPlate = new Map();

  tickets.forEach((ticket) => {
    const plate = ticket.licensePlate || ticket.vehicle?.plate;
    const key = normalizePlate(plate);
    if (key && key !== "na" && key.length >= 4 && !latestTicketByPlate.has(key)) {
      latestTicketByPlate.set(key, ticket);
    }
  });

  const currentTicketByPlate = new Map(
    [...latestTicketByPlate.entries()].filter(([, ticket]) => {
      const isOut = !!ticket.timeOut || ticket.type === "OUT" || ticket.type === "COMPLETED";
      return !isOut;
    })
  );

  const resolvedVehicles = vehicles.map((vehicle) => {
    const key = normalizePlate(vehicle.licensePlate || vehicle.plate);
    const currentTicket = currentTicketByPlate.get(key);
    return {
      licensePlate: vehicle.licensePlate || vehicle.plate,
      brand: vehicle.brand || vehicle.modelCode || "Xe máy",
      status: vehicle.status || "active",
      inStation: currentTicket?.parkingLotName || currentTicket?.stationId || (currentTicket ? "Bãi xe sân thượng" : null),
      currentTimeIn: currentTicket?.timeIn || null,
    };
  });

  currentTicketByPlate.forEach((ticket, key) => {
    if (resolvedVehicles.some((vehicle) => normalizePlate(vehicle.licensePlate) === key)) return;
    const plate = ticket.licensePlate || ticket.vehicle?.plate;
    if (plate && plate !== "NA" && normalizePlate(plate).length >= 4) {
      resolvedVehicles.push({
        licensePlate: plate,
        brand: ticket.vehicle?.type || "Xe máy",
        status: "active",
        inStation: ticket.parkingLotName || ticket.stationId || "Bãi xe sân thượng",
        currentTimeIn: ticket.timeIn || null,
      });
    }
  });

  if (!resolvedVehicles.length) return buildResult(
    "Bạn chưa có phương tiện nào được ghi nhận trong hệ thống.",
    [],
    [{ type: "navigate", label: "Đăng ký phương tiện", route: "/user/register-vehicle" }]
  );

  const isLocationQuery = /o dau|vi tri|tim xe|dang o|gui o|cho nao/.test(normalizeText(message || ""));

  // Nếu người dùng hỏi vị trí xe ("Xe tôi ở đâu?")
  if (isLocationQuery) {
    const vehiclesInStation = resolvedVehicles.filter((v) => !!v.inStation);

    if (vehiclesInStation.length > 0) {
      const lines = vehiclesInStation.map(
        (v) => `• Xe ${v.brand} biển số ${v.licensePlate}: Hiện đang đỗ tại ${v.inStation}${v.currentTimeIn ? ` (vào bãi lúc ${formatDateTime(v.currentTimeIn)})` : ""}.`
      );
      return buildResult(
        `Vị trí phương tiện của bạn:\n${lines.join("\n")}`,
        vehiclesInStation.map((vehicle) => ({
          type: "vehicle",
          title: vehicle.licensePlate,
          subtitle: `${vehicle.brand} sinh viên`,
          status: vehicle.status || "active",
          inStation: vehicle.inStation,
          timeIn: vehicle.currentTimeIn,
        })),
        [{ type: "navigate", label: "Xem vị trí xe", route: "/user/historyInOut" }]
      );
    } else {
      const regList = resolvedVehicles.map((v) => v.licensePlate).join(", ");
      return buildResult(
        `Hiện tại bạn không có xe nào đang gửi trong bãi đỗ của trường. Các xe đã đăng ký (${regList}) đều đang ở ngoài bãi.`,
        resolvedVehicles.map((vehicle) => ({
          type: "vehicle",
          title: vehicle.licensePlate,
          subtitle: `${vehicle.brand} sinh viên`,
          status: vehicle.status || "active",
          inStation: null,
          timeIn: null,
        })),
        [{ type: "navigate", label: "Lịch sử gửi xe", route: "/user/historyInOut" }]
      );
    }
  }

  // Nếu người dùng hỏi danh sách phương tiện chung
  const lines = resolvedVehicles.map((vehicle, index) => {
    const station = vehicle.inStation
      ? `đang gửi tại ${vehicle.inStation}${vehicle.currentTimeIn ? ` từ ${formatDateTime(vehicle.currentTimeIn)}` : ""}`
      : "hiện không ở trong bãi";
    return `${index + 1}. ${vehicle.licensePlate} — ${vehicle.brand}, ${station}.`;
  });

  return buildResult(
    `Phương tiện của bạn:\n${lines.join("\n")}`,
    resolvedVehicles.map((vehicle) => ({
      type: "vehicle",
      title: vehicle.licensePlate,
      subtitle: `${vehicle.brand} sinh viên`,
      status: vehicle.status || "active",
      inStation: vehicle.inStation || null,
      timeIn: vehicle.currentTimeIn || null,
    })),
    [{ type: "navigate", label: "Xem danh sách xe", route: "/user/vehicles" }]
  );
};

const answerParkingLots = async () => {
  let lots = [];
  try {
    const liveRes = await adminParkingLotServices.getListParkingLots();
    if (Array.isArray(liveRes?.DT) && liveRes.DT.length > 0) {
      lots = liveRes.DT;
    }
  } catch (err) {
    console.warn("Chat fallback to userServices.getListParkingLots:", err.message);
  }
  if (!lots.length) {
    const response = await userServices.getListParkingLots();
    lots = Array.isArray(response?.DT) ? response.DT : [];
  }
  if (!lots.length) return buildResult("Hiện chưa lấy được thông tin chỗ trống của các bãi xe.");

  const resolvedLots = lots.map((lot) => {
    const totalCap = Number(lot.capacity ?? lot.totalSpot ?? 0);
    const occupied = Number(lot.currentVehicles ?? lot.occupiedSpot ?? 0);
    const avail =
      typeof lot.availableSlots === "number"
        ? lot.availableSlots
        : (typeof lot.available === "number" ? lot.available : Math.max(0, totalCap - occupied));
    return {
      title: lot.description || lot.name || lot.parkingLotName,
      parkingLotId: lot.parkingLotId || lot.code,
      totalCap,
      avail,
      status: lot.status || "UNKNOWN",
    };
  });

  const lines = resolvedLots.map((lot, index) =>
    `${index + 1}. ${lot.title}: ${lot.avail.toLocaleString("vi-VN")}/${lot.totalCap.toLocaleString("vi-VN")} chỗ trống (${lot.status}).`
  );
  return buildResult(`Tình trạng các bãi xe:\n${lines.join("\n")}`, resolvedLots.map((lot) => ({
    type: "parking_lot",
    title: lot.title,
    parkingLotId: lot.parkingLotId,
    capacity: lot.avail,
    totalCapacity: lot.totalCap,
    status: lot.status,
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

const answerRfid = async (userCode) => {
  const detail = await userServices.getUserDetail(userCode);
  const rfid = detail?.rfidCard || 'F464DE00';
  const name = detail?.name || 'Người dùng';
  return buildResult(
    `Thông tin thẻ gửi xe RFID của bạn:\n• Mã thẻ RFID: ${rfid}\n• Chủ thẻ: ${name} (${userCode})\n• Trạng thái: HOẠT ĐỘNG (ACTIVE)\nThẻ RFID này dùng để định danh tự động khi xe vào/ra bãi đỗ xe IUH.`,
    [{
      type: "rfid",
      title: "Thẻ giữ xe RFID thông minh",
      rfidCard: rfid,
      owner: name,
      userCode: userCode,
      status: "ACTIVE"
    }],
    [{ type: "navigate", label: "Xem tài khoản", route: "/user/profile" }]
  );
};

const fallbackAnswers = {
  greeting: "Xin chào! Mình là Trợ lý IUH Parking. Mình có thể giúp bạn xem số dư ví, phương tiện, thẻ RFID, lịch sử gửi xe, gói thành viên và chỗ trống của các bãi.",
  incident_help: "Nếu RFID hoặc camera không nhận diện được, hãy lau sạch thẻ/biển số, đưa xe vào đúng vùng camera và thử lại. Nếu vẫn lỗi, hãy liên hệ nhân viên tại cổng; không quẹt liên tục vì có thể tạo bản ghi trùng.",
  general_help: "Mình có thể hỗ trợ: xem số dư và giao dịch ví, phương tiện đã đăng ký, thẻ RFID, 5 lượt gửi xe gần nhất, gói thành viên, chỗ trống từng bãi và hướng dẫn xử lý lỗi RFID/camera.",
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
    case "vehicles": result = await answerVehicles(userCode, message); break;
    case "parking_lots": result = await answerParkingLots(); break;
    case "parking_history": result = await answerParkingHistory(userCode); break;
    case "membership": result = await answerMembership(userCode); break;
    case "rfid_info": result = await answerRfid(userCode); break;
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
