import React, { useState } from "react";
import { Button, Form, Card, Modal } from "react-bootstrap";
import { FaExchangeAlt } from "react-icons/fa";
import { useSelector } from "react-redux";
import { formatNumberBalance } from "../../utils/format";
import {
  transferMoney,
  checkAccountExist,
  checkPassword,
} from "../../services/userServices";
import { toast } from "react-toastify";

const TransferPage = () => {
  const [showModal, setShowModal] = useState(false);
  const [password, setPassword] = useState("");
  const user = useSelector((state) => state.user);
  const [recipientId, setRecipientId] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const handleTransfer = (e) => {
    e.preventDefault();
    console.log("Người gửi:", user?.userData?.userData?.userCode);
    console.log("Chuyển tiền đến:", recipientId);
    console.log("Số tiền:", amount);
    console.log("Mô tả:", description);

    // Kiểm tra xem người nhận có tồn tại không
    if (!recipientId) {
      toast.error("Vui lòng nhập mã tài khoản người nhận.");
      return;
    }
    if (recipientId === user?.userData?.userData?.userCode) {
      toast.error("Không thể chuyển tiền cho chính mình.");
      return;
    }

    const parsedAmount = parseInt(amount);

    // Kiểm tra số tiền hợp lệ
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error("Số tiền phải là số hợp lệ và lớn hơn 0.");
      return;
    }

    // Kiểm tra số dư
    if (parsedAmount > user?.userData?.userData?.balance) {
      toast.error("Số dư tài khoản không đủ để thực hiện giao dịch này.");
      return;
    }

    // Kiểm tra người nhận có tồn tại không
    checkAccountExist(recipientId)
      .then((response) => {
        console.log("Kết quả kiểm tra tài khoản:", response);

        const { EC, EM, DT } = response || {};

        if (EC !== 1 || DT !== true) {
          toast.error(EM || "Tài khoản người nhận không tồn tại.");
          return;
        }

        // Nếu tài khoản tồn tại thì xử lý tiếp
        // processTransfer(parsedAmount);
        setAmount(parsedAmount);
        setShowModal(true);
      })
      .catch((error) => {
        console.error("Lỗi khi kiểm tra tài khoản:", error);
        toast.error("Đã xảy ra lỗi khi kiểm tra tài khoản người nhận.");
      });
  };

  const processTransfer = (parsedAmount, password) => {
    const senderId = user?.userData?.userData?.userCode;
    console.log("account", senderId);
    console.log("password", password);
    checkPassword({ userCode: senderId, password })
      .then((response) => {
        console.log("Kết quả kiểm tra mật khẩu:", response);
        const { EC, EM } = response || {};

        if (EC !== 1) {
          toast.error(EM || "Mật khẩu không đúng.");
          return;
        }

        // Nếu mật khẩu đúng thì tiếp tục chuyển tiền
        const data = {
          senderEwalletId: senderId,
          receiverEwalletId: recipientId,
          amount: parsedAmount,
          description: description,
          password: password,
        };

        transferMoney(data)
          .then((response) => {
            const { EM, EC } = response;

            if (EC === 1) {
              toast.success("Chuyển tiền thành công!");

              const notifications = [
                {
                  userId: recipientId, // Người nhận
                  title: "Bạn đã nhận được tiền!",
                  message: `Bạn vừa nhận được ${parsedAmount} từ người dùng ${senderId}`,
                  type: "transfer",
                },
                {
                  userId: senderId, // Người gửi
                  title: "Chuyển tiền thành công",
                  message: `Bạn đã chuyển ${parsedAmount} đến người dùng ${recipientId}`,
                  type: "transfer",
                },
              ];

              // Gửi tất cả thông báo song song
              Promise.all(
                notifications.map((noti) =>
                  fetch("http://localhost:3001/api/notifications", {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json",
                    },
                    body: JSON.stringify(noti),
                  })
                    .then((res) => {
                      if (!res.ok)
                        throw new Error("Network response was not ok");
                      return res.json();
                    })
                    .then((data) => {
                      console.log("✅ Notification sent:", data);
                    })
                    .catch((error) => {
                      console.error("❌ Error sending notification:", error);
                    })
                )
              ).finally(() => {
                window.location.reload();
              });
            } else {
              toast.error("Chuyển tiền thất bại: " + EM);
            }
          })

          .catch((error) => {
            console.error("Lỗi khi chuyển tiền:", error);
            toast.error("Đã xảy ra lỗi khi chuyển tiền.");
          });
      })
      .catch((error) => {
        console.error("Lỗi khi kiểm tra mật khẩu:", error);
        toast.error("Đã xảy ra lỗi khi kiểm tra mật khẩu.");
      });
  };

  return (
    <main>
      <div className="container my-3">
        <div className="container chucNangQL p-3">
          <div className="row">
            <div className="col-md-8 offset-md-2">
              <Card
                style={{
                  border: "none",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                }}
              >
                <Card.Body>
                  <h4 className="mb-4">Chuyển tiền</h4>
                  <p className="text-muted">
                    Số dư hiện tại:{" "}
                    {formatNumberBalance(user?.userData?.userData?.balance)} VNĐ
                  </p>
                  <Form onSubmit={handleTransfer}>
                    <Form.Group className="mb-3">
                      <Form.Label>Mã tài khoản người nhận</Form.Label>
                      <Form.Control
                        type="text"
                        placeholder="Nhập mã tài khoản"
                        value={recipientId}
                        onChange={(e) => setRecipientId(e.target.value)}
                        required
                      />
                    </Form.Group>

                    <Form.Group className="mb-3">
                      <Form.Label>Số tiền</Form.Label>
                      <Form.Control
                        type="number"
                        placeholder="Nhập số tiền (VNĐ)"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        min="1000"
                        required
                      />
                    </Form.Group>

                    <Form.Group className="mb-3">
                      <Form.Label>Mô tả</Form.Label>
                      <Form.Control
                        as="textarea"
                        rows={2}
                        placeholder="Nội dung chuyển tiền"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                      />
                    </Form.Group>

                    <div className="text-end">
                      <Button variant="dark" type="submit">
                        <FaExchangeAlt className="me-2" />
                        Xác nhận chuyển tiền
                      </Button>
                    </div>
                  </Form>
                </Card.Body>
              </Card>
            </div>
          </div>
        </div>
      </div>

      <Modal show={showModal} onHide={() => setShowModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Xác nhận chuyển tiền</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form.Group>
            <Form.Label>Nhập mật khẩu để xác nhận</Form.Label>
            <Form.Control
              type="password"
              placeholder="Mật khẩu"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>
            Hủy
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              if (!password) {
                toast.error("Vui lòng nhập mật khẩu.");
                return;
              }
              setShowModal(false);
              processTransfer(amount, password);
            }}
          >
            Xác nhận
          </Button>
        </Modal.Footer>
      </Modal>
    </main>
  );
};

export default TransferPage;
