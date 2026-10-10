import { Row, Col, Container, Card, Form, InputGroup, Button, Badge } from "react-bootstrap";
import { useState, useEffect, useRef } from "react";
import { toast } from "react-toastify";
import { useDispatch, useSelector } from "react-redux";
import { Helmet } from "react-helmet-async";
import { useNavigate } from "react-router-dom";
import { updateBalance, fetchUserAccount } from "../../redux/slice/userSlice";
import "./UserEwalletFund.css";

const UserEwalletFund2 = () => {
  const user = useSelector((state) => state.user);
  const [price, setPrice] = useState("100.000");
  const [selectedCard, setSelectedCard] = useState("VNPAY");
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const processedRef = useRef(false);

  const formatNumber = (num) => {
    return num.replace(/\D/g, "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  const handleCardSelect = (cardType) => {
    if (cardType === "VNPAY") {
      setSelectedCard("VNPAY");
    } else {
      toast.info(`Cổng ${cardType} đang bảo trì, vui lòng chọn VNPAY!`);
      setSelectedCard("VNPAY");
    }
  };

  const handlePriceSelect = (amount) => {
    setPrice(amount);
  };

  const handleConfirmDeposit = () => {
    const rawPrice = parseInt(price.replace(/\./g, ""), 10);
    if (!rawPrice || rawPrice <= 0) {
      toast.error("Vui lòng nhập số tiền nạp hợp lệ");
      return;
    }

    if (rawPrice < 10000) {
      toast.error("Số tiền nạp tối thiểu là 10.000 VNĐ");
      return;
    }

    const targetEwalletId =
      user?.userData?.ewalletId ||
      user?.userData?.userData?.ewalletId ||
      user?.userData?.account?.ewalletId ||
      user?.userData?.userData?.account?.ewalletId ||
      user?.userData?.userCode ||
      user?.userData?.userData?.userCode;

    const currentUserCode = user?.userData?.userCode || user?.userData?.userData?.userCode;

    const baseURL = "/order/create_payment_url";
    const queryParams = new URLSearchParams({
      amount: rawPrice,
      ewalletId: targetEwalletId || "",
      userCode: currentUserCode || "",
      bankCode: "NCB",
      language: "vn",
    });

    window.location.href = `${baseURL}?${queryParams.toString()}`;
  };

  useEffect(() => {
    if (processedRef.current) return;

    const params = new URLSearchParams(window.location.search);
    const resultCode = params.get("code") || params.get("vnp_ResponseCode");
    const amount = params.get("amount") || params.get("vnp_Amount");
    const txnRef = params.get("vnp_TxnRef") || `${amount}_${resultCode}`;

    if (!resultCode || !amount) return;

    // Do NOT proceed if Redux user is loading or not authenticated yet
    if (user?.isLoading) return;
    if (!user?.isAuthenticated) return;

    const targetEwalletId =
      user?.userData?.ewalletId ||
      user?.userData?.userData?.ewalletId ||
      user?.userData?.account?.ewalletId ||
      user?.userData?.userData?.account?.ewalletId ||
      user?.userData?.userCode ||
      user?.userData?.userData?.userCode;

    if (!targetEwalletId) return;

    const sessionKey = `vnp_processed_${txnRef}`;
    if (sessionStorage.getItem(sessionKey)) {
      window.history.replaceState({}, document.title, window.location.pathname);
      return;
    }

    processedRef.current = true;
    sessionStorage.setItem(sessionKey, "true");
    window.history.replaceState({}, document.title, window.location.pathname);

    if (resultCode === "00") {
      const money = parseInt(amount, 10) / 100;
      const currentUserCode = user?.userData?.userCode || user?.userData?.userData?.userCode;

      dispatch(
        updateBalance({
          ewalletId: targetEwalletId,
          userCode: currentUserCode,
          amount: money,
        })
      ).then(() => {
        dispatch(fetchUserAccount());
      });
      toast.success(`Nạp thành công ${money.toLocaleString("vi-VN")} VNĐ!`);

      setTimeout(() => {
        navigate("/user/ewalletInfo", { replace: true });
      }, 1200);
    } else {
      toast.error("Giao dịch nạp tiền thất bại hoặc đã bị hủy.");
    }
  }, [dispatch, navigate, user]);

  const paymentMethods = [
    { id: "VNPAY", name: "VNPAY QR", active: true, tag: "Khuyên dùng" },
    { id: "Visa", name: "Thẻ Visa", active: false, tag: "Bảo trì" },
    { id: "MasterCard", name: "MasterCard", active: false, tag: "Bảo trì" },
    { id: "ZaloPay", name: "Ví ZaloPay", active: false, tag: "Bảo trì" },
    { id: "JCB", name: "Thẻ JCB", active: false, tag: "Bảo trì" },
    { id: "Bank", name: "Chuyển khoản", active: false, tag: "Bảo trì" },
  ];

  return (
    <div className="ewallet-fund-clean-page py-4">
      <Helmet>
        <title>SmartPark - Nạp Tiền Ví</title>
      </Helmet>

      <Container>
        {/* Back Link & Header */}
        <div className="mb-4">
          <button
            className="btn btn-link text-decoration-none text-secondary p-0 mb-2 small fw-medium"
            onClick={() => navigate("/user/ewalletInfo")}
          >
            &larr; Quay lại Ví điện tử
          </button>
          <h4 className="fw-bold text-dark mb-1">Nạp tiền vào ví SmartPark Pay</h4>
          <p className="text-secondary small mb-0">
            Nạp tiền trực tuyến an toàn qua cổng thanh toán chính thức VNPAY
          </p>
        </div>

        <Row className="g-4">
          {/* Main Deposit Content */}
          <Col lg={8}>
            <Card className="border-0 shadow-sm rounded-3 mb-4">
              <Card.Body className="p-4">
                {/* 1. Payment Gateway Selection */}
                <h6 className="fw-bold text-dark mb-3">1. Chọn phương thức thanh toán</h6>
                <Row className="g-3 mb-4">
                  {paymentMethods.map((method) => (
                    <Col md={4} sm={6} key={method.id}>
                      <div
                        className={`payment-option-box p-3 rounded-3 border d-flex justify-content-between align-items-center cursor-pointer ${
                          selectedCard === method.id ? "border-primary bg-primary-subtle" : "bg-white"
                        } ${!method.active ? "opacity-60" : ""}`}
                        onClick={() => handleCardSelect(method.id)}
                      >
                        <div className="d-flex align-items-center gap-2">
                          <i className={`bi ${method.id === "VNPAY" ? "bi-qr-code-scan text-primary" : "bi-credit-card text-secondary"} fs-5`}></i>
                          <span className={`fw-semibold small ${method.active ? "text-dark" : "text-muted"}`}>
                            {method.name}
                          </span>
                        </div>
                        <Badge
                          bg={method.active ? "primary" : "secondary"}
                          className="fw-normal"
                          style={{ fontSize: "0.7rem" }}
                        >
                          {method.tag}
                        </Badge>
                      </div>
                    </Col>
                  ))}
                </Row>

                {/* 2. Amount Selection */}
                <h6 className="fw-bold text-dark mb-3 pt-3 border-top">2. Nhập số tiền muốn nạp</h6>
                <Form.Group className="mb-3">
                  <Form.Label className="small text-secondary fw-medium">Số tiền nạp (VNĐ)</Form.Label>
                  <InputGroup>
                    <Form.Control
                      type="text"
                      className="form-control-lg fw-bold"
                      value={price}
                      onChange={(e) => setPrice(formatNumber(e.target.value))}
                      placeholder="100.000"
                    />
                    <InputGroup.Text className="bg-light text-secondary fw-semibold">VNĐ</InputGroup.Text>
                  </InputGroup>
                </Form.Group>

                <div className="d-flex flex-wrap gap-2">
                  {["50.000", "100.000", "200.000", "500.000", "1.000.000"].map((amt) => (
                    <Button
                      key={amt}
                      variant={price === amt ? "primary" : "outline-secondary"}
                      size="sm"
                      className="rounded-2 px-3 fw-medium"
                      onClick={() => handlePriceSelect(amt)}
                    >
                      {amt} đ
                    </Button>
                  ))}
                </div>
              </Card.Body>
            </Card>
          </Col>

          {/* Transaction Summary Card */}
          <Col lg={4}>
            <Card className="border-0 shadow-sm rounded-3">
              <Card.Header className="bg-white border-bottom py-3">
                <h6 className="fw-bold text-dark mb-0">Tóm tắt giao dịch</h6>
              </Card.Header>
              <Card.Body className="p-4">
                <div className="d-flex justify-content-between mb-3 pb-2 border-bottom">
                  <span className="text-secondary small">Số dư ví hiện tại:</span>
                  <span className="fw-semibold text-dark small">
                    {(user?.userData?.balance ?? user?.userData?.userData?.balance ?? 0).toLocaleString("vi-VN")} VNĐ
                  </span>
                </div>

                <div className="d-flex justify-content-between mb-3 pb-2 border-bottom">
                  <span className="text-secondary small">Cổng thanh toán:</span>
                  <span className="fw-semibold text-primary small">VNPAY QR</span>
                </div>

                <div className="d-flex justify-content-between mb-3 pb-2 border-bottom">
                  <span className="text-secondary small">Phí giao dịch:</span>
                  <span className="fw-semibold text-success small">Miễn phí</span>
                </div>

                <div className="d-flex justify-content-between mb-4 pt-1">
                  <span className="fw-bold text-dark">Tổng cần nạp:</span>
                  <span className="fw-bold text-primary fs-5">{price || "0"} VNĐ</span>
                </div>

                <Button
                  variant="primary"
                  className="w-100 py-2.5 fw-bold rounded-2 shadow-sm"
                  onClick={handleConfirmDeposit}
                >
                  Xác nhận nạp tiền qua VNPAY
                </Button>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default UserEwalletFund2;
