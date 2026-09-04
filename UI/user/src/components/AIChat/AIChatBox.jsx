import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { sendChatMessage } from "../../services/chatServices";
import "./AIChatBox.scss";

const initialMessage = {
  role: "assistant",
  content: "Xin chào! Mình có thể giúp bạn tra cứu ví, phương tiện, lịch sử gửi xe, gói thành viên và chỗ trống tại các bãi.",
};

const quickQuestions = [
  "Số dư ví của tôi",
  "Xe của tôi đang ở đâu?",
  "Bãi nào còn chỗ?",
  "Lịch sử gửi xe gần đây",
];

const AIChatBox = () => {
  const isAuthenticated = useSelector((state) => state.user?.isAuthenticated);
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([initialMessage]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    if (isOpen) endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending, isOpen]);

  if (!isAuthenticated) return null;

  const sendMessage = async (value) => {
    const content = value.trim();
    if (!content || isSending) return;

    const userMessage = { role: "user", content };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    setIsSending(true);

    try {
      const history = nextMessages.slice(-8).map(({ role, content: text }) => ({ role, content: text }));
      const response = await sendChatMessage(content, history);
      const answer = response?.DT?.answer || response?.EM || "Mình chưa thể trả lời câu hỏi này.";
      setMessages((current) => [...current, { role: "assistant", content: answer }]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        { role: "assistant", content: "Không thể kết nối với trợ lý lúc này. Bạn vui lòng thử lại sau." },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="ai-chat">
      {isOpen && (
        <section className="ai-chat__panel" aria-label="Trợ lý IUH Parking">
          <header className="ai-chat__header">
            <div>
              <strong>Trợ lý IUH Parking</strong>
              <span><i className="bi bi-circle-fill" /> Đang hoạt động</span>
            </div>
            <button type="button" onClick={() => setIsOpen(false)} aria-label="Đóng trợ lý">
              <i className="bi bi-x-lg" />
            </button>
          </header>

          <div className="ai-chat__messages" aria-live="polite">
            {messages.map((message, index) => (
              <div key={`${message.role}-${index}`} className={`ai-chat__message ai-chat__message--${message.role}`}>
                {message.content}
              </div>
            ))}
            {isSending && <div className="ai-chat__message ai-chat__message--assistant ai-chat__typing">Đang kiểm tra...</div>}
            <div ref={endRef} />
          </div>

          {messages.length <= 2 && (
            <div className="ai-chat__suggestions">
              {quickQuestions.map((question) => (
                <button key={question} type="button" onClick={() => sendMessage(question)}>{question}</button>
              ))}
            </div>
          )}

          <form className="ai-chat__form" onSubmit={handleSubmit}>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Nhập câu hỏi..."
              maxLength={2000}
              disabled={isSending}
              aria-label="Câu hỏi cho trợ lý"
            />
            <button type="submit" disabled={!input.trim() || isSending} aria-label="Gửi câu hỏi">
              <i className="bi bi-send-fill" />
            </button>
          </form>
          <small>Trợ lý chỉ tra cứu và hướng dẫn, không tự thực hiện giao dịch.</small>
        </section>
      )}

      <button
        type="button"
        className="ai-chat__launcher"
        onClick={() => setIsOpen((current) => !current)}
        aria-label={isOpen ? "Đóng trợ lý" : "Mở trợ lý IUH Parking"}
      >
        <i className={`bi ${isOpen ? "bi-x-lg" : "bi-chat-dots-fill"}`} />
      </button>
    </div>
  );
};

export default AIChatBox;
