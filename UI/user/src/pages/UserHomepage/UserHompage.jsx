import React, { useEffect } from "react";
import "./UserHomepage.scss";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";

const UserHompage = () => {
  const user = useSelector((state) => state.user);
  const groupName = user?.account?.groupWithRoles?.name || user?.userData?.groupWithRoles?.name || '';
  const userCode = user?.userData?.userCode || user?.userData?.userData?.userCode || '';
  const isEmployee = ['Employee', 'Admin', 'NhanVien'].includes(groupName) || userCode.toUpperCase().startsWith('NV');

  useEffect(() => {
    // Component mounted
  }, [user]);

  return (
    <div className="home-page-container">
      {/* Hero Section */}
      <div className="container">
        <section className="hero-section">
          <div className="hero-content">
            <div className="hero-tag">
              <i className="bi bi-shield-check"></i>
              Hệ Thống Quản Lý Bãi Đỗ Xe IUH Parking
            </div>
            <h1>Giữ Xe Thông Minh, Nhanh Chóng & An Toàn 24/7</h1>
            <p>
              Giải pháp gửi xe tự động hiện đại ứng dụng nhận diện biển số AI, thẻ từ RFID và thanh toán ví điện tử không dùng tiền mặt.
            </p>
            <div className="hero-actions">
              {isEmployee ? (
                <Link to="/employee/parking-lots" className="btn-hero-primary">
                  <i className="bi bi-p-square me-2"></i>
                  Xem các bãi phụ trách
                </Link>
              ) : user?.isAuthenticated ? (
                <Link to="/user/vehicles" className="btn-hero-primary">
                  <i className="bi bi-card-heading me-2"></i>
                  Quản lý xe của tôi
                </Link>
              ) : (
                <Link to="/login" className="btn-hero-primary">
                  <i className="bi bi-box-arrow-in-right me-2"></i>
                  Đăng nhập ngay
                </Link>
              )}
              {!isEmployee && <Link to="/user/historyInOut" className="btn-hero-secondary">
                <i className="bi bi-clock-history me-2"></i>
                Lịch sử ra vào
              </Link>}
            </div>
          </div>
        </section>
      </div>

      {/* Stats Counter Section */}
      <div className="container">
        <section className="stats-section">
          <div className="row g-4">
            <div className="col-lg-3 col-md-6">
              <div className="stat-card">
                <div className="stat-icon-wrapper blue">
                  <i className="bi bi-p-square-fill"></i>
                </div>
                <div className="stat-content">
                  <h3>500+</h3>
                  <p>Sức chứa vị trí đỗ xe</p>
                </div>
              </div>
            </div>

            <div className="col-lg-3 col-md-6">
              <div className="stat-card">
                <div className="stat-icon-wrapper green">
                  <i className="bi bi-camera-fill"></i>
                </div>
                <div className="stat-content">
                  <h3>99.9%</h3>
                  <p>Độ chính xác AI Biển số</p>
                </div>
              </div>
            </div>

            <div className="col-lg-3 col-md-6">
              <div className="stat-card">
                <div className="stat-icon-wrapper purple">
                  <i className="bi bi-lightning-charge-fill"></i>
                </div>
                <div className="stat-content">
                  <h3>&lt; 1 giây</h3>
                  <p>Tốc độ xử lý qua cổng</p>
                </div>
              </div>
            </div>

            <div className="col-lg-3 col-md-6">
              <div className="stat-card">
                <div className="stat-icon-wrapper orange">
                  <i className="bi bi-wallet2"></i>
                </div>
                <div className="stat-content">
                  <h3>100%</h3>
                  <p>Thanh toán tự động online</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Features Section */}
      <div className="container">
        <section className="features-section">
          <div className="section-header">
            <h2>Tính Năng Nổi Bật Hệ Thống</h2>
            <p>Trải nghiệm dịch vụ gửi xe thông minh và tiện lợi nhất tại Đại học Công nghiệp TP.HCM</p>
          </div>

          <div className="row g-4">
            <div className="col-lg-4 col-md-6">
              <div className="feature-card">
                <div className="feature-icon-box">
                  <i className="bi bi-broadcast"></i>
                </div>
                <h4>Đọc thẻ RFID Tự Động</h4>
                <p>Chỉ cần quẹt nhẹ thẻ từ RFID tại đầu đọc, cổng Barie tự động mở ra trong vòng 1 giây.</p>
              </div>
            </div>

            <div className="col-lg-4 col-md-6">
              <div className="feature-card">
                <div className="feature-icon-box">
                  <i className="bi bi-eye"></i>
                </div>
                <h4>Nhận Diện Biển Số AI</h4>
                <p>Mô hình AI nhận diện biển số xe máy và ô tô tự động, đảm bảo an toàn tuyệt đối chống trộm xe.</p>
              </div>
            </div>

            <div className="col-lg-4 col-md-6">
              <div className="feature-card">
                <div className="feature-icon-box">
                  <i className="bi bi-wallet2"></i>
                </div>
                <h4>Thanh Toán Ví Điện Tử</h4>
                <p>Tích hợp ví điện tử trả trước, tự động trừ tiền vé xe chính xác khi xe ra khỏi bãi.</p>
              </div>
            </div>

            <div className="col-lg-4 col-md-6">
              <div className="feature-card">
                <div className="feature-icon-box">
                  <i className="bi bi-clock-history"></i>
                </div>
                <h4>Tra Cứu Lịch Sử Lượt Xe</h4>
                <p>Xem lại chính xác lịch sử các lần xe vào/ra, hình ảnh đỗ xe và thời gian gửi trực tiếp trên Web.</p>
              </div>
            </div>

            <div className="col-lg-4 col-md-6">
              <div className="feature-card">
                <div className="feature-icon-box">
                  <i className="bi bi-shield-lock"></i>
                </div>
                <h4>An Ninh Giám Sát 24/7</h4>
                <p>Hệ thống Camera độ phân giải cao ghi hình liên tục 24/24 bảo vệ tài sản sinh viên & cán bộ.</p>
              </div>
            </div>

            <div className="col-lg-4 col-md-6">
              <div className="feature-card">
                <div className="feature-icon-box">
                  <i className="bi bi-phone"></i>
                </div>
                <h4>Giao Diện Thân Thiện</h4>
                <p>Thiết kế tối ưu cho mọi thiết bị Di động & Máy tính, thao tác quản lý đơn giản và tiện lợi.</p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* How it works */}
      <section className="steps-section my-5">
        <div className="container">
          <div className="section-header text-center mb-5">
            <h2 className="fw-bold">Quy Trình Gửi Xe 3 Bước</h2>
            <p className="text-muted">Đơn giản, nhanh chóng và an toàn</p>
          </div>

          <div className="row g-4">
            <div className="col-md-4">
              <div className="p-4 bg-white rounded-4 h-100 border shadow-sm">
                <div className="step-number">1</div>
                <h5 className="fw-bold mb-2">Quẹt thẻ & Chụp ảnh</h5>
                <p className="text-muted small mb-0">
                  Dừng xe tại cổng vào, quẹt thẻ RFID và để Camera AI tự động ghi lại biển số xe & khuôn mặt.
                </p>
              </div>
            </div>

            <div className="col-md-4">
              <div className="p-4 bg-white rounded-4 h-100 border shadow-sm">
                <div className="step-number">2</div>
                <h5 className="fw-bold mb-2">Đỗ xe vào vị trí</h5>
                <p className="text-muted small mb-0">
                  Di chuyển phương tiện vào bãi theo chỉ dẫn khu vực đỗ xe của bãi xe IUH.
                </p>
              </div>
            </div>

            <div className="col-md-4">
              <div className="p-4 bg-white rounded-4 h-100 border shadow-sm">
                <div className="step-number">3</div>
                <h5 className="fw-bold mb-2">Đối chiếu & Xe ra</h5>
                <p className="text-muted small mb-0">
                  Khi ra cổng, quẹt lại thẻ RFID. Hệ thống tự động đối chiếu biển số và trừ phí qua ví điện tử.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default UserHompage;
