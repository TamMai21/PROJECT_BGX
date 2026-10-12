import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { createSupportTicket, sendChatMessage } from "../../services/chatServices";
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

const formatMoney = (value) => `${Number(value || 0).toLocaleString("vi-VN")} đ`;

const ChatCard = ({ card }) => {
  if (card.type === "wallet") {
    return <div className="ai-chat__card"><strong>{card.title}</strong><b>{formatMoney(card.balance)}</b><span>{card.status}</span></div>;
  }
  if (card.type === "vehicle") {
    return <div className="ai-chat__card"><strong>{card.title}</strong><span>{card.subtitle}</span><span>{card.inStation ? `Đang ở bãi ${card.inStation}` : "Không ở trong bãi"}</span></div>;
  }
  if (card.type === "parking_lot") {
    return <div className="ai-chat__card"><strong>{card.title}</strong><b>{card.capacity} chỗ trống</b><span>{card.status}</span></div>;
  }
  if (card.type === "membership") {
    return <div className="ai-chat__card"><strong>{card.title}</strong><span>{card.status}</span><span>Hết hạn: {new Date(card.expiresAt).toLocaleDateString("vi-VN")}</span></div>;
  }
  if (card.type === "support_ticket") {
    return <div className="ai-chat__card ai-chat__card--success"><strong>{card.ticketCode}</strong><span>{card.category} · {card.status}</span></div>;
  }
  if (card.type === "transactions" || card.type === "parking_history") {
    return <div className="ai-chat__card"><strong>{card.title}</strong><span>{card.items?.length || 0} bản ghi được tìm thấy</span></div>;
  }
  if (card.type === "incident") {
    return <div className="ai-chat__card"><strong>{card.title}</strong><span>Nhóm sự cố: {card.category}</span></div>;
  }
  return null;
};

const AIChatBox = () => {
  const userState = useSelector((state) => state.user);
  const isAuthenticated = userState?.isAuthenticated;
  const userCode = userState?.userData?.userCode || userState?.userData?.userData?.userCode || "";
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([initialMessage]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [historyOwner, setHistoryOwner] = useState(null);
  const [executingAction, setExecutingAction] = useState("");
  const [completedActions, setCompletedActions] = useState([]);
  const endRef = useRef(null);

  useEffect(() => {
    if (!userCode || historyOwner === userCode) return;
    try {
      const stored = JSON.parse(sessionStorage.getItem(`iuh-parking-chat:${userCode}`));
      setMessages(Array.isArray(stored) && stored.length ? stored : [initialMessage]);
    } catch (error) {
      setMessages([initialMessage]);
    }
    setHistoryOwner(userCode);
  }, [userCode, historyOwner]);

  useEffect(() => {
    if (userCode && historyOwner === userCode) {
      sessionStorage.setItem(`iuh-parking-chat:${userCode}`, JSON.stringify(messages.slice(-30)));
    }
  }, [messages, userCode, historyOwner]);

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
      const answer = response?.data?.answer || response?.message || "Mình chưa thể trả lời câu hỏi này.";
      setMessages((current) => [...current, {
        role: "assistant",
        content: answer,
        cards: response?.data?.cards || [],
        actions: response?.data?.actions || [],
      }]);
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

  const handleAction = async (action, messageIndex, actionIndex) => {
    const actionKey = `${messageIndex}-${actionIndex}`;
    if (completedActions.includes(actionKey) || executingAction) return;

    if (action.type === "navigate" && action.route) {
      navigate(action.route);
      setIsOpen(false);
      return;
    }

    if (action.type === "create_support_ticket") {
      const confirmed = window.confirm(`Tạo phiếu hỗ trợ với nội dung:\n\n${action.payload?.description || "Sự cố cần hỗ trợ"}?`);
      if (!confirmed) return;

      setExecutingAction(actionKey);
      try {
        const response = await createSupportTicket(action.payload?.category, action.payload?.description);
        if (!response?.ok) throw new Error(response?.message || "Không thể tạo phiếu");
        setCompletedActions((current) => [...current, actionKey]);
        setMessages((current) => [...current, {
          role: "assistant",
          content: `Đã tạo phiếu hỗ trợ ${response.data.ticketCode}. Nhân viên sẽ kiểm tra yêu cầu của bạn.`,
          cards: [{ type: "support_ticket", ...response.data }],
          actions: [],
        }]);
      } catch (error) {
        setMessages((current) => [...current, {
          role: "assistant",
          content: error?.response?.message || error?.message || "Không thể tạo phiếu hỗ trợ lúc này.",
        }]);
      } finally {
        setExecutingAction("");
      }
    }
  };

  const clearConversation = () => {
    setMessages([initialMessage]);
    setCompletedActions([]);
    if (userCode) sessionStorage.removeItem(`iuh-parking-chat:${userCode}`);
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
            <button type="button" onClick={clearConversation} aria-label="Xóa lịch sử chat" title="Xóa lịch sử chat">
              <i className="bi bi-trash3" />
            </button>
            <button type="button" onClick={() => setIsOpen(false)} aria-label="Đóng trợ lý">
              <i className="bi bi-x-lg" />
            </button>
          </header>

          <div className="ai-chat__messages" aria-live="polite">
            {messages.map((message, index) => (
              <div key={`${message.role}-${index}`} className={`ai-chat__entry ai-chat__entry--${message.role}`}>
                <div className={`ai-chat__message ai-chat__message--${message.role}`}>{message.content}</div>
                {!!message.cards?.length && (
                  <div className="ai-chat__cards">
                    {message.cards.slice(0, 6).map((card, cardIndex) => <ChatCard key={`${card.type}-${cardIndex}`} card={card} />)}
                  </div>
                )}
                {!!message.actions?.length && (
                  <div className="ai-chat__actions">
                    {message.actions.map((action, actionIndex) => {
                      const actionKey = `${index}-${actionIndex}`;
                      return (
                        <button
                          key={actionKey}
                          type="button"
                          onClick={() => handleAction(action, index, actionIndex)}
                          disabled={executingAction === actionKey || completedActions.includes(actionKey)}
                        >
                          {completedActions.includes(actionKey) ? "Đã thực hiện" : executingAction === actionKey ? "Đang xử lý..." : action.label}
                        </button>
                      );
                    })}
                  </div>
                )}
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
