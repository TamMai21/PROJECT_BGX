import React, { useState } from "react";
import { Button, Form, Card, Modal, InputGroup, Badge, Container, Row, Col } from "react-bootstrap";
import { useSelector } from "react-redux";
import { formatNumberBalance } from "../../utils/format";
import {
  transferMoney,
  checkAccountExist,
  checkPassword,
} from "../../services/userServices";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import "./TransferPage.css";

const TransferPage = () => {
  const [showModal, setShowModal] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const user = useSelector((state) => state.user);
  const navigate = useNavigate();

  const [recipientId, setRecipientId] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  const handleTransfer = (e) => {
    e.preventDefault();

    if (!recipientId.trim()) {
      toast.error("Vui lòng nhập mã tài khoản người nhận.");
      return;
    }

    const currentSenderCode = user?.userData?.userCode 
      || user?.userData?.userData?.userCode 
      || user?.account?.userCode;

    if (recipientId.trim() === currentSenderCode) {
      toast.error("Không thể tự chuyển tiền cho chính mình.");
      return;
    }

    const parsedAmount = parseInt(amount, 10);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error("Số tiền chuyển phải là số hợp lệ lớn hơn 0.");
      return;
    }

    const currentBalance = user?.userData?.userData?.balance || user?.userData?.balance || 0;
    if (parsedAmount > currentBalance) {
      toast.error("Số dư tài khoản không đủ để thực hiện giao dịch này.");
      return;
    }

    setLoading(true);
    checkAccountExist(recipientId.trim())
      .then((response) => {
        const { EC, EM, DT } = response || {};
        if (EC !== 1 || DT !== true) {
          toast.error(EM || "Tài khoản người nhận không tồn tại.");
          return;
        }
        setAmount(parsedAmount);
        setShowModal(true);
      })
      .catch((error) => {
        console.error("Lỗi khi kiểm tra tài khoản:", error);
        toast.error("Đã xảy ra lỗi khi kiểm tra tài khoản người nhận.");
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const processTransfer = (parsedAmount, password) => {
    const senderId = user?.userData?.userCode 
      || user?.userData?.userData?.userCode 
      || user?.account?.userCode;

    setLoading(true);
    checkPassword({ userCode: senderId, password })
      .then((response) => {
        const { EC, EM } = response || {};
        if (EC !== 1) {
          toast.error(EM || "Mật khẩu không đúng.");
          return;
        }

        const data = {
          senderEwalletId: senderId,
          receiverEwalletId: recipientId.trim(),
          amount: parsedAmount,
          description: description || "Chuyển tiền ví SmartPark Pay",
          password: password,
        };

        transferMoney(data)
          .then((res) => {
            const { EM: resEM, EC: resEC } = res;
            if (resEC === 1) {
              toast.success("Chuyển tiền thành công!");

              const notifications = [
                {
                  userId: recipientId.trim(),
                  title: "Bạn đã nhận được tiền!",
                  message: `Bạn vừa nhận được ${parsedAmount.toLocaleString('vi-VN')} VNĐ từ tài khoản ${senderId}`,
                  type: "transfer",
                },
                {
                  userId: senderId,
                  title: "Chuyển tiền thành công",
                  message: `Bạn đã chuyển thành công ${parsedAmount.toLocaleString('vi-VN')} VNĐ đến tài khoản ${recipientId.trim()}`,
                  type: "transfer",
                },
              ];

              Promise.all(
                notifications.map((noti) =>
                  fetch("http://localhost:3001/api/notifications", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(noti),
                  })
                )
              ).finally(() => {
                setTimeout(() => {
                  navigate("/user/ewalletInfo");
                }, 1000);
              });
            } else {
              toast.error("Chuyển tiền thất bại: " + resEM);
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
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const handleQuickAmount = (val) => {
    setAmount(val);
  };

  const userBalance = user?.userData?.userData?.balance || user?.userData?.balance || 0;

  return (
    <div className="transfer-page py-4">
      <Helmet>
        <title>SmartPark - Chuyển Tiền Ví</title>
      </Helmet>

      <Container>
        {/* Page Header */}
        <div className="mb-4">
          <button
            className="btn btn-link text-decoration-none text-secondary p-0 mb-2 small fw-medium"
            onClick={() => navigate("/user/ewalletInfo")}
          >
            &larr; Quay lại Ví điện tử
          </button>
          <h4 className="fw-bold text-dark mb-1">Chuyển tiền nội bộ SmartPark Pay</h4>
          <p className="text-secondary small mb-0">
            Chuyển tiền tức thì 24/7 giữa các tài khoản người dùng trong hệ thống
          </p>
        </div>

        <Row className="justify-content-center">
          <Col lg={7} md={9}>
            <Card className="border-0 shadow-sm rounded-3">
              <Card.Body className="p-4">
                {/* Balance Info */}
                <div className="d-flex justify-content-between align-items-center bg-light p-3 rounded-3 mb-4 border">
                  <span className="text-secondary small fw-medium">Số dư ví khả dụng:</span>
                  <span className="fw-bold text-primary fs-5">
                    {formatNumberBalance(userBalance)} VNĐ
                  </span>
                </div>

                <Form onSubmit={handleTransfer}>
                  {/* Recipient Account Code */}
                  <Form.Group className="mb-3">
                    <Form.Label className="small text-secondary fw-semibold">Mã tài khoản người nhận *</Form.Label>
                    <InputGroup>
                      <InputGroup.Text className="bg-light text-secondary">
                        <i className="bi bi-person-badge"></i>
                      </InputGroup.Text>
                      <Form.Control
                        type="text"
                        placeholder="Nhập mã tài khoản (VD: SV123456)..."
                        value={recipientId}
                        onChange={(e) => setRecipientId(e.target.value)}
                        required
                        className="fw-medium"
                      />
                    </InputGroup>
                  </Form.Group>

                  {/* Transfer Amount */}
                  <Form.Group className="mb-3">
                    <Form.Label className="small text-secondary fw-semibold">Số tiền chuyển (VNĐ) *</Form.Label>
                    <InputGroup>
                      <Form.Control
                        type="number"
                        placeholder="Nhập số tiền..."
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        min="1000"
                        required
                        className="fw-bold"
                      />
                      <InputGroup.Text className="bg-light text-secondary fw-semibold">VNĐ</InputGroup.Text>
                    </InputGroup>
                  </Form.Group>

                  {/* Quick Preset Buttons */}
                  <div className="d-flex flex-wrap gap-2 mb-3">
                    {["20000", "50000", "100000", "200000"].map((val) => (
                      <Button
                        key={val}
                        variant={amount === val ? "primary" : "outline-secondary"}
                        size="sm"
                        className="rounded-2 px-3 fw-medium"
                        onClick={() => handleQuickAmount(val)}
                      >
                        {parseInt(val, 10).toLocaleString("vi-VN")} đ
                      </Button>
                    ))}
                  </div>

                  {/* Description */}
                  <Form.Group className="mb-4">
                    <Form.Label className="small text-secondary fw-semibold">Nội dung chuyển tiền</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={2}
                      placeholder="Nhập lời nhắn chuyển tiền (Không bắt buộc)..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </Form.Group>

                  {/* Submit Button */}
                  <Button
                    variant="primary"
                    type="submit"
                    disabled={loading}
                    className="w-100 py-2.5 fw-bold rounded-2 shadow-sm d-flex align-items-center justify-content-center gap-2"
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status"></span>
                        Đang xử lý...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-send-fill"></i>
                        Xác nhận thông tin chuyển tiền
                      </>
                    )}
                  </Button>
                </Form>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>

      {/* Password Confirmation Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered className="modal-edit">
        <Modal.Header closeButton className="bg-light">
          <Modal.Title className="fw-bold fs-6 text-dark">
            Xác nhận mật khẩu giao dịch
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-4">
          <div className="alert alert-info border-0 rounded-3 small mb-3">
            Giao dịch chuyển <b>{parseInt(amount || "0", 10).toLocaleString("vi-VN")} VNĐ</b> đến tài khoản <b>{recipientId}</b>.
          </div>
          <Form.Group>
            <Form.Label className="small text-secondary fw-semibold">Nhập mật khẩu tài khoản của bạn</Form.Label>
            <InputGroup>
              <Form.Control
                type={showPassword ? "text" : "password"}
                placeholder="Mật khẩu của bạn..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <Button
                variant="outline-secondary"
                onClick={() => setShowPassword(!showPassword)}
              >
                <i className={`bi ${showPassword ? "bi-eye-slash-fill" : "bi-eye-fill"}`}></i>
              </Button>
            </InputGroup>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" className="rounded-2 px-3" onClick={() => setShowModal(false)}>
            Hủy
          </Button>
          <Button
            variant="primary"
            className="rounded-2 px-4 fw-bold"
            disabled={loading}
            onClick={() => {
              if (!password) {
                toast.error("Vui lòng nhập mật khẩu.");
                return;
              }
              setShowModal(false);
              processTransfer(amount, password);
            }}
          >
            {loading ? "Đang xử lý..." : "Xác nhận chuyển"}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default TransferPage;
