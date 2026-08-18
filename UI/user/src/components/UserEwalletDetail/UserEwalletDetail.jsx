import React, { useEffect, useState } from "react";
import CustomLineChart from "../LineChart/CustomLineChart";
import { Button, Badge, Card, Row, Col, Table, Modal, Form, InputGroup } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { formatDate, formatNumberBalance } from "../../utils/format";
import { toggleSelfEwalletStatus, getTransactionHistory } from "../../services/userServices";
import { fetchUserAccount } from "../../redux/slice/userSlice";
import { toast } from "react-toastify";
import "./UserEwalletDetail.css";

const UserEwalletDetail = () => {
  const [showCCV, setShowCCV] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user);

  const [totalDeposit, setTotalDeposit] = useState(0);
  const [totalPayment, setTotalPayment] = useState(0);

  // Normalize status to lowercase for comparisons, capitalize for display
  const rawUserStatus = user?.userData?.userData?.status || "Active";
  const [walletStatus, setWalletStatus] = useState(rawUserStatus);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modal View All Transactions state
  const [showAllHistoryModal, setShowAllHistoryModal] = useState(false);
  const [modalFilterType, setModalFilterType] = useState("all");
  const [modalSearchTerm, setModalSearchTerm] = useState("");

  const ewalletId =
    user?.userData?.userData?.ewalletId ||
    user?.userData?.ewalletId ||
    user?.userData?.userData?.account?.ewalletId ||
    user?.userData?.account?.ewalletId ||
    user?.userData?.userData?.userCode ||
    user?.userData?.userCode;

  const [historyList, setHistoryList] = useState([]);

  useEffect(() => {
    if (ewalletId) {
      getTransactionHistory(ewalletId).then((res) => {
        if (res && (res.EC === 1 || res.data?.EC === 1)) {
          const list = res.DT || res.data?.DT || [];
          setHistoryList(list);

          let depositSum = 0;
          let paymentSum = 0;
          list.forEach((item) => {
            const amt = Number(item.amount) || 0;
            const typeStr = (item.type || "").toLowerCase();
            const descStr = (item.description || "").toLowerCase();

            const isParking =
              typeStr === "parking" ||
              typeStr === "deduct" ||
              typeStr === "fee" ||
              descStr.includes("deducted") ||
              descStr.includes("parking") ||
              descStr.includes("gửi xe") ||
              descStr.includes("giữ xe");

            const isTransferSend =
              typeStr === "send" ||
              (typeStr === "transfer" && !descStr.includes("nhận")) ||
              (descStr.includes("chuyển tiền") && !descStr.includes("nhận"));

            if (isParking || isTransferSend || typeStr === "withdraw") {
              paymentSum += amt;
            } else {
              depositSum += amt;
            }
          });
          setTotalDeposit(depositSum);
          setTotalPayment(paymentSum);
        }
      }).catch(err => console.log("Err loading transaction history:", err));
    }
  }, [ewalletId]);

  // Compute monthly chart data dynamically from historyList
  const dynamicChartData = Array.from({ length: 7 }, (_, i) => {
    const monthName = `T${i + 1}`;
    let depositAmt = 0;
    let paymentAmt = 0;
    historyList.forEach((item) => {
      if (item.date) {
        const itemMonth = new Date(item.date).getMonth();
        if (itemMonth === i) {
          const amt = Number(item.amount) || 0;
          const typeStr = (item.type || "").toLowerCase();
          const descStr = (item.description || "").toLowerCase();

          const isParking =
            typeStr === "parking" ||
            typeStr === "deduct" ||
            typeStr === "fee" ||
            descStr.includes("deducted") ||
            descStr.includes("parking") ||
            descStr.includes("gửi xe");

          const isTransferSend =
            typeStr === "send" ||
            (typeStr === "transfer" && !descStr.includes("nhận")) ||
            (descStr.includes("chuyển tiền") && !descStr.includes("nhận"));

          if (isParking || isTransferSend || typeStr === "withdraw") {
            paymentAmt += amt;
          } else {
            depositAmt += amt;
          }
        }
      }
    });
    return { name: monthName, "Tiền nạp": depositAmt, "Thanh toán": paymentAmt };
  });

  const filteredModalHistory = historyList.filter((item) => {
    const typeStr = (item.type || "").toLowerCase();
    const descStr = (item.description || "").toLowerCase();
    const searchLower = modalSearchTerm.toLowerCase();

    const matchesSearch =
      !modalSearchTerm ||
      descStr.includes(searchLower) ||
      typeStr.includes(searchLower) ||
      (item.amount && item.amount.toString().includes(searchLower));

    if (!matchesSearch) return false;

    if (modalFilterType === "deposit") {
      return typeStr === "deposit" || (!typeStr.includes("parking") && !typeStr.includes("send") && !typeStr.includes("deduct") && !descStr.includes("chuyển") && !descStr.includes("gửi xe"));
    }
    if (modalFilterType === "transfer") {
      return typeStr === "send" || typeStr === "receive" || descStr.includes("chuyển");
    }
    if (modalFilterType === "parking") {
      return typeStr === "parking" || typeStr === "deduct" || descStr.includes("gửi xe") || descStr.includes("deducted");
    }
    return true;
  });

  useEffect(() => {
    if (user?.userData?.userData?.status) {
      setWalletStatus(user.userData.userData.status);
    }
  }, [user]);

  const userCode = user?.userData?.userData?.userCode || user?.userData?.userCode;

  const handleToggleSelfLock = async () => {
    if (!userCode) {
      toast.warning("Không tìm thấy thông tin người dùng");
      return;
    }

    const isCurrentlyActive = walletStatus.toLowerCase() === "active";
    const targetStatus = isCurrentlyActive ? "Locked" : "Active";
    const confirmText = isCurrentlyActive
      ? "Bạn có chắc chắn muốn TẠM KHÓA VÍ KHẨN CẤP không? Sau khi khóa, bạn không thể nạp/chuyển tiền cho tới khi mở lại."
      : "Xác nhận mở lại ví điện tử khẩn cấp?";

    if (window.confirm(confirmText)) {
      setIsSubmitting(true);
      try {
        const res = await toggleSelfEwalletStatus(userCode, targetStatus);
        if (res && (res.EC === 1 || res.EC === "1" || res.data?.EC === 1 || res.data?.EC === "1")) {
          const returnedData = res.data || res;
          toast.success(returnedData.EM || "Đã thay đổi trạng thái ví thành công!");
          setWalletStatus(targetStatus);
        } else {
          const returnedData = res?.data || res;
          toast.error(returnedData?.EM || "Không thể thay đổi trạng thái ví");
        }
      } catch (error) {
        console.error("Error toggling self lock:", error);
        toast.error("Lỗi kết nối khi thay đổi trạng thái ví");
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const handleShowCCV = () => {
    setShowCCV(!showCCV);
  };

  const userBalance = user?.userData?.userData?.balance || 0;
  const securityCode = user?.userData?.userData?.securityCode || "888";

  const isWalletLocked = walletStatus.toLowerCase() !== "active";

  return (
    <div className="ewallet-detail-page py-4">
      <div className="container">
        {/* Warning Banner if wallet is locked */}
        {isWalletLocked && (
          <div className="alert alert-danger rounded-4 shadow-sm mb-4 d-flex align-items-center gap-3">
            <i className="bi bi-exclamation-triangle-fill fs-2"></i>
            <div>
              <h6 className="fw-bold mb-1">Ví điện tử của bạn đang bị khóa!</h6>
              <span className="small">
                Nếu ví bị khóa bởi Ban Quản Lý (Admin), vui lòng liên hệ Admin để được hỗ trợ mở khóa. Nếu do bạn tự khóa khẩn cấp, bấm nút <strong>"Mở khóa ví khẩn cấp"</strong> để khôi phục giao dịch.
              </span>
            </div>
          </div>
        )}

        {/* Top Header Card */}
        <div className="page-header-card mb-4 p-4 rounded-4 shadow-sm bg-white border d-flex justify-content-between align-items-center flex-wrap gap-3">
          <div className="d-flex align-items-center gap-3">
            <div className="icon-badge bg-primary bg-opacity-10 text-primary p-3 rounded-4 d-flex align-items-center justify-content-center" style={{ width: "54px", height: "54px" }}>
              <i className="bi bi-wallet2 fs-2 text-primary"></i>
            </div>
            <div>
              <h4 className="fw-extrabold text-dark mb-1 d-flex align-items-center gap-2">
                Ví IUH Parking Pay
                <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill small fw-normal" style={{ fontSize: "0.7rem" }}>
                  Chính chủ
                </span>
              </h4>
              <p className="text-secondary mb-0 small">
                Quản lý số dư, nạp tiền trực tuyến và theo dõi biến động tài khoản gửi xe 24/7
              </p>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2 flex-wrap">
            <button
              disabled={isWalletLocked}
              className="btn text-white fw-bold rounded-pill px-4 py-2 d-flex align-items-center gap-2 shadow-sm border-0 transition-all hover-lift"
              style={{
                background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                boxShadow: "0 4px 14px rgba(16, 185, 129, 0.35)",
              }}
              onClick={() => navigate("/user/withdraw")}
            >
              <i className="bi bi-plus-circle-fill fs-6"></i>
              Nạp tiền ví
            </button>

            <button
              disabled={isWalletLocked}
              className="btn text-white fw-bold rounded-pill px-4 py-2 d-flex align-items-center gap-2 shadow-sm border-0 transition-all hover-lift"
              style={{
                background: "linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)",
                boxShadow: "0 4px 14px rgba(59, 130, 246, 0.35)",
              }}
              onClick={() => navigate("/user/transfer")}
            >
              <i className="bi bi-arrow-left-right fs-6"></i>
              Chuyển tiền
            </button>

            <button
              disabled={isSubmitting}
              className="btn fw-bold rounded-pill px-4 py-2 d-flex align-items-center gap-2 shadow-sm border-0 transition-all hover-lift"
              style={{
                background: isWalletLocked
                  ? "linear-gradient(135deg, #10b981 0%, #059669 100%)"
                  : "linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)",
                color: isWalletLocked ? "#ffffff" : "#dc2626",
                boxShadow: isWalletLocked
                  ? "0 4px 14px rgba(16, 185, 129, 0.35)"
                  : "0 4px 12px rgba(220, 38, 38, 0.15)",
              }}
              onClick={handleToggleSelfLock}
            >
              <i className={`bi ${isWalletLocked ? "bi-unlock-fill" : "bi-shield-lock-fill"} fs-6`}></i>
              {isWalletLocked ? "Mở khóa ví khẩn cấp" : "Tạm khóa ví khẩn cấp"}
            </button>
          </div>
        </div>

        <Row className="g-4 mb-4">
          {/* Virtual E-Wallet Card */}
          <Col lg={5}>
            <div className="virtual-wallet-card shadow-lg p-4 rounded-4 text-white position-relative overflow-hidden mb-3">
              <div className="d-flex justify-content-between align-items-center mb-4">
                <span className="fw-bold tracking-wide fs-5">IUH Parking Pay</span>
                <Badge bg={!isWalletLocked ? "light" : "danger"} className={`${!isWalletLocked ? "text-primary" : "text-white"} px-3 py-2 rounded-pill fw-bold`}>
                  {!isWalletLocked ? "ĐANG HOẠT ĐỘNG" : "ĐÃ KHÓA"}
                </Badge>
              </div>

              <div className="mb-4">
                <span className="text-white-50 small d-block mb-1">SỐ DƯ KHẢ DỤNG</span>
                <h2 className="fw-extrabold text-white mb-0 display-6">
                  {formatNumberBalance(userBalance)} <span className="fs-5">VNĐ</span>
                </h2>
              </div>

              <div className="d-flex justify-content-between align-items-end pt-3 border-top border-white border-opacity-25">
                <div>
                  <span className="text-white-50 small d-block">CHỦ TÀI KHOẢN</span>
                  <span className="fw-bold font-monospace">
                    {user?.userData?.userData?.fullName || user?.userData?.userCode || "NGƯỜI DÙNG"}
                  </span>
                </div>
                <div>
                  <span className="text-white-50 small d-block text-end">MÃ CCV</span>
                  <div className="d-flex align-items-center gap-2">
                    <span className="font-monospace fw-bold">
                      {showCCV ? securityCode : "•••"}
                    </span>
                    <button
                      className="btn btn-sm btn-link text-white p-0 text-decoration-none"
                      onClick={handleShowCCV}
                    >
                      <i className={`bi ${showCCV ? "bi-eye-slash-fill" : "bi-eye-fill"}`}></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Stats Widget */}
            <Row className="g-3">
              <Col col={6}>
                <div className="card shadow-sm border-0 rounded-4 p-3 bg-white">
                  <div className="d-flex align-items-center gap-3">
                    <div className="icon-circle bg-success-subtle text-success p-3 rounded-3">
                      <i className="bi bi-arrow-down-left-circle-fill fs-4"></i>
                    </div>
                    <div>
                      <span className="text-muted small d-block">Tổng nạp</span>
                      <span className="fw-bold text-dark fs-5">{formatNumberBalance(totalDeposit)} VNĐ</span>
                    </div>
                  </div>
                </div>
              </Col>
              <Col col={6}>
                <div className="card shadow-sm border-0 rounded-4 p-3 bg-white">
                  <div className="d-flex align-items-center gap-3">
                    <div className="icon-circle bg-danger-subtle text-danger p-3 rounded-3">
                      <i className="bi bi-arrow-up-right-circle-fill fs-4"></i>
                    </div>
                    <div>
                      <span className="text-muted small d-block">Tổng thanh toán</span>
                      <span className="fw-bold text-dark fs-5">{formatNumberBalance(totalPayment)} VNĐ</span>
                    </div>
                  </div>
                </div>
              </Col>
            </Row>
          </Col>

          {/* Chart Section */}
          <Col lg={7}>
            <div className="card shadow-sm border-0 rounded-4 p-4 bg-white h-100">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                  <i className="bi bi-graph-up-arrow text-primary"></i>
                  Biến động số dư & Thanh toán
                </h5>
                <Badge bg="light" className="text-secondary border">Thống kê thực tế</Badge>
              </div>
              <div className="chart-wrapper w-100" style={{ height: "260px" }}>
                <CustomLineChart data={dynamicChartData} value1="Tiền nạp" value2="Thanh toán" />
              </div>
            </div>
          </Col>
        </Row>

        {/* Recent Transactions Table */}
        <div className="card shadow-sm border-0 rounded-4 bg-white w-100 overflow-hidden">
          <div className="card-header bg-white border-bottom px-4 py-3 d-flex justify-content-between align-items-center flex-nowrap gap-3">
            <h5 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2 text-nowrap">
              <i className="bi bi-receipt text-primary"></i>
              Lịch sử giao dịch gần đây
            </h5>
            <div className="d-flex align-items-center gap-3 ms-auto text-nowrap">
              <span className="text-muted small d-none d-md-inline">Cập nhật theo thời gian thực</span>
              <button
                type="button"
                className="btn btn-sm rounded-pill px-3 py-1 fw-bold border border-primary-subtle transition-all"
                style={{
                  fontSize: "0.82rem",
                  backgroundColor: "#eff6ff",
                  color: "#2563eb",
                  lineHeight: "1.3",
                }}
                onClick={() => setShowAllHistoryModal(true)}
              >
                <i className="bi bi-arrows-angle-expand me-1" style={{ fontSize: "0.75rem" }}></i>
                Xem tất cả ({historyList.length})
              </button>
            </div>
          </div>

          <div className="card-body p-0">
            <div className="table-responsive">
              <Table hover className="align-middle mb-0 custom-history-table">
                <thead className="bg-light">
                  <tr>
                    <th className="ps-4 text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>STT</th>
                    <th className="px-4 text-secondary text-uppercase fw-bold text-center" style={{ fontSize: "0.78rem" }}>Loại giao dịch</th>
                    <th className="text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Số tiền</th>
                    <th className="text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Thời gian</th>
                    <th className="text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Mô tả</th>
                    <th className="pe-4 text-end text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {historyList.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center py-4 text-muted">
                        Chưa có lịch sử giao dịch nào
                      </td>
                    </tr>
                  ) : (
                    historyList.slice(0, 10).map((item, idx) => {
                      const typeStr = (item.type || "").toLowerCase();
                      const descStr = (item.description || "").toLowerCase();

                      const isParking =
                        typeStr === "parking" ||
                        typeStr === "deduct" ||
                        typeStr === "fee" ||
                        descStr.includes("deducted") ||
                        descStr.includes("parking") ||
                        descStr.includes("gửi xe") ||
                        descStr.includes("giữ xe");

                      const isTransferSend =
                        typeStr === "send" ||
                        (typeStr === "transfer" && !descStr.includes("nhận")) ||
                        (descStr.includes("chuyển tiền") && !descStr.includes("nhận"));

                      const isReceive =
                        typeStr === "receive" ||
                        descStr.includes("nhận tiền");

                      let typeLabel = "Nạp tiền ví";
                      let typeBadge = "success";
                      let typeIcon = "bi-plus-lg";
                      let amountPrefix = "+";
                      let amountColor = "text-success";
                      let displayDesc = item.description || "Nạp tiền qua VNPAY Gateway";

                      if (isParking) {
                        typeLabel = "Thanh toán gửi xe";
                        typeBadge = "danger";
                        typeIcon = "bi-p-square-fill";
                        amountPrefix = "-";
                        amountColor = "text-danger";
                        if (descStr.includes("deducted for parking fee")) {
                          displayDesc = "Thanh toán phí gửi xe bãi xe IUH";
                        }
                      } else if (isTransferSend) {
                        typeLabel = "Chuyển tiền";
                        typeBadge = "primary";
                        typeIcon = "bi-arrow-left-right";
                        amountPrefix = "-";
                        amountColor = "text-primary";
                        if (descStr === "chuyển tiền") {
                          displayDesc = "Chuyển tiền nội bộ tài khoản";
                        }
                      } else if (isReceive) {
                        typeLabel = "Nhận tiền";
                        typeBadge = "info";
                        typeIcon = "bi-arrow-down-left-circle-fill";
                        amountPrefix = "+";
                        amountColor = "text-info";
                        if (descStr === "chuyển tiền") {
                          displayDesc = "Nhận tiền chuyển khoản nội bộ";
                        }
                      } else if (typeStr === "withdraw") {
                        typeLabel = "Rút tiền";
                        typeBadge = "warning";
                        typeIcon = "bi-arrow-up-right";
                        amountPrefix = "-";
                        amountColor = "text-warning";
                      }

                      const formattedTime = item.date
                        ? new Date(item.date).toLocaleString("vi-VN", {
                            hour: "2-digit",
                            minute: "2-digit",
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                          })
                        : "Gần đây";

                      return (
                        <tr key={idx}>
                          <td className="ps-4 fw-semibold text-muted">{idx + 1}</td>
                          <td className="px-4 text-center">
                            <Badge bg={typeBadge} className={`px-3 py-2 rounded-pill bg-opacity-10 text-${typeBadge} border border-${typeBadge}`}>
                              <i className={`bi ${typeIcon} me-1`}></i> {typeLabel}
                            </Badge>
                          </td>
                          <td>
                            <span className={`fw-bold ${amountColor}`}>
                              {amountPrefix}{formatNumberBalance(item.amount)} VNĐ
                            </span>
                          </td>
                          <td><span className="text-muted small">{formattedTime}</span></td>
                          <td><span className="text-dark fw-medium">{displayDesc}</span></td>
                          <td className="pe-4 text-end">
                            <Badge bg="success" className="rounded-pill px-3 py-1">Thành công</Badge>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </Table>
            </div>
          </div>
        </div>

        {/* Modal View All Transactions */}
        <Modal
          show={showAllHistoryModal}
          onHide={() => setShowAllHistoryModal(false)}
          size="lg"
          centered
          dialogClassName="ewallet-history-modal-dialog"
        >
          <Modal.Header closeButton className="bg-light p-3 p-md-4">
            <Modal.Title className="fw-bold fs-5 text-dark d-flex align-items-center gap-2">
              <i className="bi bi-clock-history text-primary"></i>
              Toàn bộ lịch sử giao dịch Ví IUH Parking Pay
            </Modal.Title>
          </Modal.Header>
          <Modal.Body className="p-3 p-md-4">
            {/* Filter and Search Bar */}
            <div className="row g-3 mb-4 align-items-center">
              <div className="col-md-5">
                <InputGroup>
                  <InputGroup.Text className="bg-light text-muted">
                    <i className="bi bi-search"></i>
                  </InputGroup.Text>
                  <Form.Control
                    type="text"
                    placeholder="Tìm kiếm giao dịch..."
                    value={modalSearchTerm}
                    onChange={(e) => setModalSearchTerm(e.target.value)}
                    className="fw-medium"
                  />
                </InputGroup>
              </div>
              <div className="col-md-7 d-flex justify-content-md-end gap-2 flex-wrap align-items-center">
                <button
                  type="button"
                  className={`btn filter-tab-btn ${modalFilterType === "all" ? "btn-primary text-white shadow-sm" : "btn-light text-secondary border border-light-subtle"}`}
                  onClick={() => setModalFilterType("all")}
                >
                  Tất cả ({historyList.length})
                </button>
                <button
                  type="button"
                  className={`btn filter-tab-btn ${modalFilterType === "deposit" ? "btn-success text-white shadow-sm" : "btn-light text-secondary border border-light-subtle"}`}
                  onClick={() => setModalFilterType("deposit")}
                >
                  Nạp tiền
                </button>
                <button
                  type="button"
                  className={`btn filter-tab-btn ${modalFilterType === "transfer" ? "btn-primary text-white shadow-sm" : "btn-light text-secondary border border-light-subtle"}`}
                  onClick={() => setModalFilterType("transfer")}
                >
                  Chuyển / Nhận
                </button>
                <button
                  type="button"
                  className={`btn filter-tab-btn ${modalFilterType === "parking" ? "btn-danger text-white shadow-sm" : "btn-light text-secondary border border-light-subtle"}`}
                  onClick={() => setModalFilterType("parking")}
                >
                  Gửi xe
                </button>
              </div>
            </div>

            {/* Modal Table */}
            <div className="table-responsive rounded-3 border" style={{ maxHeight: "420px", overflowY: "auto" }}>
              <Table hover className="align-middle mb-0 custom-history-table">
                <thead className="bg-light sticky-top">
                  <tr>
                    <th className="ps-3 text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>STT</th>
                    <th className="px-3 text-secondary text-uppercase fw-bold text-center" style={{ fontSize: "0.78rem" }}>Loại giao dịch</th>
                    <th className="text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Số tiền</th>
                    <th className="text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Thời gian</th>
                    <th className="text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Mô tả</th>
                    <th className="pe-3 text-end text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredModalHistory.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center py-4 text-muted">
                        Không tìm thấy giao dịch phù hợp
                      </td>
                    </tr>
                  ) : (
                    filteredModalHistory.map((item, idx) => {
                      const typeStr = (item.type || "").toLowerCase();
                      const descStr = (item.description || "").toLowerCase();

                      const isParking =
                        typeStr === "parking" ||
                        typeStr === "deduct" ||
                        typeStr === "fee" ||
                        descStr.includes("deducted") ||
                        descStr.includes("parking") ||
                        descStr.includes("gửi xe") ||
                        descStr.includes("giữ xe");

                      const isTransferSend =
                        typeStr === "send" ||
                        (typeStr === "transfer" && !descStr.includes("nhận")) ||
                        (descStr.includes("chuyển tiền") && !descStr.includes("nhận"));

                      const isReceive =
                        typeStr === "receive" ||
                        descStr.includes("nhận tiền");

                      let typeLabel = "Nạp tiền ví";
                      let typeBadge = "success";
                      let typeIcon = "bi-plus-lg";
                      let amountPrefix = "+";
                      let amountColor = "text-success";
                      let displayDesc = item.description || "Nạp tiền qua VNPAY Gateway";

                      if (isParking) {
                        typeLabel = "Thanh toán gửi xe";
                        typeBadge = "danger";
                        typeIcon = "bi-p-square-fill";
                        amountPrefix = "-";
                        amountColor = "text-danger";
                        if (descStr.includes("deducted for parking fee")) {
                          displayDesc = "Thanh toán phí gửi xe bãi xe IUH";
                        }
                      } else if (isTransferSend) {
                        typeLabel = "Chuyển tiền";
                        typeBadge = "primary";
                        typeIcon = "bi-arrow-left-right";
                        amountPrefix = "-";
                        amountColor = "text-primary";
                        if (descStr === "chuyển tiền") {
                          displayDesc = "Chuyển tiền nội bộ tài khoản";
                        }
                      } else if (isReceive) {
                        typeLabel = "Nhận tiền";
                        typeBadge = "info";
                        typeIcon = "bi-arrow-down-left-circle-fill";
                        amountPrefix = "+";
                        amountColor = "text-info";
                        if (descStr === "chuyển tiền") {
                          displayDesc = "Nhận tiền chuyển khoản nội bộ";
                        }
                      } else if (typeStr === "withdraw") {
                        typeLabel = "Rút tiền";
                        typeBadge = "warning";
                        typeIcon = "bi-arrow-up-right";
                        amountPrefix = "-";
                        amountColor = "text-warning";
                      }

                      const formattedTime = item.date
                        ? new Date(item.date).toLocaleString("vi-VN", {
                            hour: "2-digit",
                            minute: "2-digit",
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                          })
                        : "Gần đây";

                      return (
                        <tr key={idx}>
                          <td className="ps-3 fw-semibold text-muted">{idx + 1}</td>
                          <td className="px-3 text-center">
                            <Badge bg={typeBadge} className={`px-3 py-2 rounded-pill bg-opacity-10 text-${typeBadge} border border-${typeBadge}`}>
                              <i className={`bi ${typeIcon} me-1`}></i> {typeLabel}
                            </Badge>
                          </td>
                          <td>
                            <span className={`fw-bold ${amountColor}`}>
                              {amountPrefix}{formatNumberBalance(item.amount)} VNĐ
                            </span>
                          </td>
                          <td><span className="text-muted small">{formattedTime}</span></td>
                          <td><span className="text-dark fw-medium">{displayDesc}</span></td>
                          <td className="pe-3 text-end">
                            <Badge bg="success" className="rounded-pill px-3 py-1">Thành công</Badge>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </Table>
            </div>
          </Modal.Body>
          <Modal.Footer className="bg-light p-3 border-top d-flex justify-content-between align-items-center">
            <span className="text-secondary small fw-medium">Hiển thị <strong>{filteredModalHistory.length}</strong> / {historyList.length} giao dịch</span>
            <button
              type="button"
              className="btn btn-secondary btn-close-modal shadow-sm"
              onClick={() => setShowAllHistoryModal(false)}
            >
              Đóng
            </button>
          </Modal.Footer>
        </Modal>
      </div>
    </div>
  );
};

export default UserEwalletDetail;
