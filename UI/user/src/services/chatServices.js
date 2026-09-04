import axios from "../customize/axios";

export const sendChatMessage = (message, history = []) =>
  axios.post("/api/user/chat", { message, history });
