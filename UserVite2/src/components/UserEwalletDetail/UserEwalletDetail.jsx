import React, { useEffect, useState } from "react";
import CustomLineChart from "../LineChart/CustomLineChart";
import { Button, Badge, Card, Row, Col, Table } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { formatDate, formatNumberBalance } from "../../utils/format";
import { toggleSelfEwalletStatus } from "../../services/userServices";
import { toast } from "react-toastify";
import "./UserEwalletDetail.css";

const UserEwalletDetail = () => {
  const [showCCV, setShowCCV] = useState(false);
  const navigate = useNavigate();
  const user = useSelector((state) => state.user);

  // Normalize status to lowercase for comparisons, capitalize for display
  const rawUserStatus = user?.userData?.userData?.status || "Active";
  const [walletStatus, setWalletStatus] = useState(rawUserStatus);
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  // Mock data formatted for monthly transactions chart
  const chartData = [
    { name: "T1", "Tiền nạp": 150000, "Thanh toán": 40000 },
    { name: "T2", "Tiền nạp": 200000, "Thanh toán": 75000 },
    { name: "T3", "Tiền nạp": 100000, "Thanh toán": 30000 },
    { name: "T4", "Tiền nạp": 300000, "Thanh toán": 120000 },
    { name: "T5", "Tiền nạp": 250000, "Thanh toán": 90000 },
    { name: "T6", "Tiền nạp": 400000, "Thanh toán": 150000 },
    { name: "T7", "Tiền nạp": 600000, "Thanh toán": 100000 },
  ];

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
          <div>
            <h3 className="fw-bold text-dark mb-1 d-flex align-items-center gap-2">
              <i className="bi bi-wallet2 text-primary"></i>
              Ví Điện Tử SmartPark
            </h3>
            <p className="text-muted mb-0 small">
              Quản lý số dư, nạp tiền trực tuyến và theo dõi biến động tài khoản gửi xe
            </p>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <Button
              variant="success"
              disabled={isWalletLocked}
              className="rounded-3 px-3 py-2 fw-semibold d-flex align-items-center gap-2 shadow-sm"
              onClick={() => navigate("/user/withdraw")}
            >
              <i className="bi bi-plus-circle-fill"></i>
              Nạp tiền ví
            </Button>
            <Button
              variant="primary"
              disabled={isWalletLocked}
              className="rounded-3 px-3 py-2 fw-semibold d-flex align-items-center gap-2 shadow-sm"
              onClick={() => navigate("/user/transfer")}
            >
              <i className="bi bi-arrow-left-right"></i>
              Chuyển tiền
            </Button>
            <Button
              variant={isWalletLocked ? "outline-success" : "outline-danger"}
              disabled={isSubmitting}
              className="rounded-3 px-3 py-2 fw-semibold d-flex align-items-center gap-2 shadow-sm"
              onClick={handleToggleSelfLock}
            >
              <i className={`bi ${isWalletLocked ? "bi-unlock-fill" : "bi-shield-lock-fill"}`}></i>
              {isWalletLocked ? "Mở khóa ví khẩn cấp" : "Tạm khóa ví khẩn cấp"}
            </Button>
          </div>
        </div>

        <Row className="g-4 mb-4">
          {/* Virtual E-Wallet Card */}
          <Col lg={5}>
            <div className="virtual-wallet-card shadow-lg p-4 rounded-4 text-white position-relative overflow-hidden mb-3">
              <div className="d-flex justify-content-between align-items-center mb-4">
                <span className="fw-bold tracking-wide fs-5">SmartPark Pay</span>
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
                      <span className="fw-bold text-dark fs-5">600.000 VNĐ</span>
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
                      <span className="fw-bold text-dark fs-5">100.000 VNĐ</span>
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
                <Badge bg="light" className="text-secondary border">Thống kê 2026</Badge>
              </div>
              <div className="chart-wrapper w-100" style={{ height: "260px" }}>
                <CustomLineChart data={chartData} value1="Tiền nạp" value2="Thanh toán" />
              </div>
            </div>
          </Col>
        </Row>

        {/* Recent Transactions Table */}
        <div className="card shadow-sm border-0 rounded-4 overflow-hidden bg-white">
          <div className="card-header bg-white border-bottom p-3 p-md-4 d-flex justify-content-between align-items-center">
            <h5 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
              <i className="bi bi-receipt text-primary"></i>
              Lịch sử giao dịch gần đây
            </h5>
            <span className="text-muted small">Cập nhật theo thời gian thực</span>
          </div>

          <div className="card-body p-0">
            <div className="table-responsive">
              <Table hover className="align-middle mb-0 custom-history-table">
                <thead className="bg-light">
                  <tr>
                    <th className="ps-4 text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>STT</th>
                    <th className="text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Loại giao dịch</th>
                    <th className="text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Số tiền</th>
                    <th className="text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Thời gian</th>
                    <th className="text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Mô tả</th>
                    <th className="pe-4 text-end text-secondary text-uppercase fw-bold" style={{ fontSize: "0.78rem" }}>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="ps-4 fw-semibold text-muted">1</td>
                    <td>
                      <Badge bg="success" className="px-3 py-2 rounded-pill bg-opacity-10 text-success border border-success">
                        <i className="bi bi-plus-lg me-1"></i> Nạp tiền ví
                      </Badge>
                    </td>
                    <td><span className="fw-bold text-success">+100.000 VNĐ</span></td>
                    <td><span className="text-muted small">12:00 - 15/09/2024</span></td>
                    <td><span className="text-dark fw-medium">Nạp tiền qua MoMo / VNPay</span></td>
                    <td className="pe-4 text-end">
                      <Badge bg="success" className="rounded-pill px-3 py-1">Thành công</Badge>
                    </td>
                  </tr>
                  <tr>
                    <td className="ps-4 fw-semibold text-muted">2</td>
                    <td>
                      <Badge bg="primary" className="px-3 py-2 rounded-pill bg-opacity-10 text-primary border border-primary">
                        <i className="bi bi-arrow-left-right me-1"></i> Chuyển tiền
                      </Badge>
                    </td>
                    <td><span className="fw-bold text-primary">-50.000 VNĐ</span></td>
                    <td><span className="text-muted small">14:30 - 16/09/2024</span></td>
                    <td><span className="text-dark fw-medium">Chuyển tiền nội bộ cho tài khoản</span></td>
                    <td className="pe-4 text-end">
                      <Badge bg="success" className="rounded-pill px-3 py-1">Thành công</Badge>
                    </td>
                  </tr>
                  <tr>
                    <td className="ps-4 fw-semibold text-muted">3</td>
                    <td>
                      <Badge bg="danger" className="px-3 py-2 rounded-pill bg-opacity-10 text-danger border border-danger">
                        <i className="bi bi-p-square-fill me-1"></i> Thanh toán gửi xe
                      </Badge>
                    </td>
                    <td><span className="fw-bold text-danger">-5.000 VNĐ</span></td>
                    <td><span className="text-muted small">17:45 - 18/09/2024</span></td>
                    <td><span className="text-dark fw-medium">Phí gửi xe bãi Nhà V</span></td>
                    <td className="pe-4 text-end">
                      <Badge bg="success" className="rounded-pill px-3 py-1">Thành công</Badge>
                    </td>
                  </tr>
                </tbody>
              </Table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserEwalletDetail;
