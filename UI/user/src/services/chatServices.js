import axios from "../customize/axios";

export const sendChatMessage = (message, history = []) =>
  axios.post("/api/user/chat", { message, history });

export const createSupportTicket = (category, description) =>
  axios.post("/api/user/support-tickets", { category, description });

export const getSupportTickets = () =>
  axios.get("/api/user/support-tickets");
