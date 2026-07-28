import React, { useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { NavDropdown, Button } from "react-bootstrap";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";

import logoIUH from "../../resource/img/Logo_IUH.png";
import { logoutUser } from "../../services/userServices";
import { logout } from "../../redux/slice/userSlice";
import NavAdmin from "../NavBar/NavAdmin";
import "./Nav.scss";

const NavHeader = () => {
  const admin = useSelector((state) => state.admin || state.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);

  const notifications = [];

  const handleLogout = async () => {
    try {
      const data = await logoutUser();
      localStorage.removeItem("jwt");
      dispatch(logout());
      toast.success(data?.EM || "Đã đăng xuất tài khoản quản trị");
      navigate("/admin/login");
    } catch (err) {
      localStorage.removeItem("jwt");
      dispatch(logout());
      navigate("/admin/login");
    }
  };

  const adminName = admin?.adminData?.fullName || admin?.userData?.fullName || "Quản trị viên";
  const initialLetter = adminName ? adminName.charAt(0).toUpperCase() : "A";

  return (
    <>
      {/* TOPBAR */}
      <div className="topbar px-3 px-md-4 py-2 d-flex justify-content-between align-items-center text-white small">
        <div className="d-flex align-items-center gap-2">
          <i className="bi bi-building"></i>
          <span className="fw-medium">Trường Đại học Công nghiệp TP.HCM - Bãi Đỗ Xe Thông Minh IUH Parking</span>
        </div>
        <div className="d-none d-md-flex align-items-center gap-4">
          <span><i className="bi bi-telephone me-1"></i> 0283.8940 390 - ext 838</span>
          <span><i className="bi bi-envelope me-1"></i> csm@iuh.edu.vn</span>
        </div>
      </div>

      {/* MAIN NAVBAR */}
      <div className="main-header-navbar px-3 px-md-4 py-2 bg-white border-bottom shadow-sm d-flex justify-content-between align-items-center">
        <Link to="/" className="d-flex align-items-center gap-3 text-decoration-none">
          <img src={logoIUH} alt="IUH Logo" style={{ height: "48px", objectFit: "contain" }} />
          <div className="brand-text">
            <h5 className="fw-bold mb-0 text-primary tracking-wide">IUH Parking</h5>
            <span className="text-secondary small fw-semibold">ĐẠI HỌC CÔNG NGHIỆP TP.HCM</span>
          </div>
        </Link>

        <div className="d-flex align-items-center gap-3">
          {/* Notification Bell */}
          <div className="position-relative">
            <button
              className="btn btn-light rounded-circle p-2 d-flex align-items-center justify-content-center border"
              style={{ width: "40px", height: "40px" }}
              onClick={() => setShowNotifications(!showNotifications)}
            >
              <i className="bi bi-bell fs-5 text-secondary"></i>
              {unreadCount > 0 && (
                <span className="badge bg-danger rounded-circle position-absolute top-0 start-100 translate-middle">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div
                className="position-absolute bg-white border rounded-3 p-3 shadow-lg"
                style={{ right: 0, top: "50px", width: "320px", zIndex: 1050 }}
              >
                <div className="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                  <span className="fw-bold text-dark">Thông báo hệ thống</span>
                  <Button variant="link" size="sm" className="p-0 text-decoration-none" onClick={() => setUnreadCount(0)}>
                    Đã đọc
                  </Button>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-center text-muted small my-3">Không có thông báo mới.</p>
                ) : (
                  notifications.map((noti, idx) => (
                    <div key={idx} className="border-bottom pb-2 mb-2 small">
                      <strong className="d-block">{noti.title || "Thông báo"}</strong>
                      <p className="mb-0 text-muted">{noti.message}</p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* User Account / Login */}
          {admin?.isAuthenticated ? (
            <div className="d-flex align-items-center gap-2">
              <div className="user-avatar-badge rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold shadow-sm">
                <span>{initialLetter}</span>
              </div>

              <NavDropdown
                title={
                  <span className="fw-bold text-dark small ms-1">
                    {adminName}
                  </span>
                }
                id="admin-user-dropdown"
                align="end"
              >
                <NavDropdown.Item as={NavLink} to="/admin/infomation" className="py-2">
                  <i className="bi bi-person me-2"></i> Thông tin quản trị
                </NavDropdown.Item>
                <NavDropdown.Divider />
                <NavDropdown.Item onClick={handleLogout} className="text-danger py-2">
                  <i className="bi bi-box-arrow-right me-2"></i> Đăng xuất
                </NavDropdown.Item>
              </NavDropdown>
            </div>
          ) : (
            <Link to="/admin/login" className="btn btn-primary rounded-3 px-4 fw-bold">
              Đăng nhập
            </Link>
          )}
        </div>
      </div>

      {/* Sub-Navbar for Admin pages when authenticated */}
      {admin?.isAuthenticated && <NavAdmin />}
    </>
  );
};

export default NavHeader;
