import React, { useEffect, useState } from "react";
import { NavLink, useLocation, Link, useNavigate } from "react-router-dom";
import { Container, NavDropdown, Navbar, Nav, Button } from "react-bootstrap";
import { FaFacebookF, FaInstagram, FaSearch } from "react-icons/fa";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";

import logoIUH from "../../resource/img/logo.png";
import { logoutUser } from "../../services/userServices";
import { logout } from "../../redux/slice/userSlice";
import NavAdmin from "../NavBar/NavAdmin";

const NavHeader = () => {
  const admin = useSelector((state) => state.admin);
  const user = useSelector((state) => state.user);
  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();

  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);

  const notifications = []; // Placeholder: fetch from API
  const userCode = user?.userData?.code || "default";

  const handleLogout = async () => {
    const data = await logoutUser();
    localStorage.removeItem("jwt");
    dispatch(logout());
    if (data?.EC === 1) {
      toast.success(data.EM);
      navigate("/admin/login");
    } else {
      toast.error(data.EM || "Đăng xuất thất bại");
    }
  };

  // Nếu đang ở / hoặc admin đã đăng nhập, hiển thị navbar
  if (admin?.isAuthenticated === true || location.pathname === "/") {
    return (
      <>
        {/* TOPBAR */}
        <div className="topbar d-flex justify-content-between align-items-center px-4 py-2 bg-dark text-light">
          <small>Mon–Thu: <strong>9:00 AM – 5:30 PM</strong></small>
          <div className="text-center d-none d-md-block">
            <small>
              Visit our showroom at 12 Nguyễn Văn Bảo —&nbsp;
              <Link to="/contact" className="text-light text-decoration-underline">
                Contact Us
              </Link>
            </small>
          </div>
          <div className="d-flex gap-3 align-items-center">
            <span style={{ fontSize: '0.85rem' }}>
              <i className="fa fa-phone me-2" /> 0283.8940 390 - ext 838
            </span>
            <span style={{ fontSize: '0.85rem' }}>
              <i className="fa fa-envelope me-2" />
              <a href="mailto:csm@iuh.edu.vn" className="text-light">csm@iuh.edu.vn</a>
            </span>
            <a href="https://facebook.com" target="_blank" rel="noreferrer" className="text-light"><FaFacebookF /></a>
            <a href="https://instagram.com" target="_blank" rel="noreferrer" className="text-light"><FaInstagram /></a>
          </div>
        </div>

        {/* MAIN NAVBAR */}
        <div className="main-navbar d-flex justify-content-between align-items-center px-4 py-3 bg-white">
          <img src={logoIUH} alt="Logo" style={{ width: "100px" }} />

          <div className="d-flex gap-4 align-items-center">
            <NavLink to="/" className="text-dark fw-semibold text-decoration-none">Trang chủ</NavLink>
            <NavLink to="/about" className="text-dark fw-semibold text-decoration-none">Giới thiệu</NavLink>
            <NavDropdown title={<span className="fw-semibold text-dark"><i className="fa fa-language me-1" />Ngôn ngữ</span>} id="lang-dropdown">
              <NavDropdown.Item>Tiếng Việt</NavDropdown.Item>
              <NavDropdown.Item>English</NavDropdown.Item>
            </NavDropdown>
            <FaSearch style={{ cursor: "pointer" }} />

            {/* Thông báo */}
            <div className="position-relative">
              <button className="btn p-0" onClick={() => setShowNotifications(!showNotifications)}>
                <i className="fa fa-bell" />
                {unreadCount > 0 && (
                  <span className="badge bg-danger rounded-pill position-absolute top-0 start-100 translate-middle" style={{ fontSize: "0.6rem" }}>
                    {unreadCount}
                  </span>
                )}
              </button>
              {showNotifications && (
                <div className="position-absolute bg-white border p-2" style={{ right: 0, width: 300, zIndex: 1000, boxShadow: "0 2px 8px rgba(0,0,0,0.15)" }}>
                  <div className="d-flex justify-content-between mb-2">
                    <strong>Thông báo</strong>
                    <Button variant="link" size="sm" onClick={async () => {
                      try {
                        await fetch(`http://localhost:3001/api/notifications/mark-all-read/${userCode}`, { method: "PUT" });
                        setUnreadCount(0);
                      } catch (e) { console.error(e); }
                    }}>Đánh dấu đã đọc</Button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-center text-muted">Không có thông báo mới.</p>
                  ) : (
                    notifications.map((noti, idx) => (
                      <div key={idx} className="border-bottom pb-2 mb-2">
                        <strong>{noti.title || "Thông báo mới"}</strong>
                        <p className="mb-0">{noti.message || noti.content}</p>
                        <small>{new Date(noti.timestamp).toLocaleString()}</small>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Người dùng */}
            {admin?.isAuthenticated ? (
              <NavDropdown title={<span style={{ fontSize: '18px' }}>Xin chào <strong className="text-primary">Quản trị viên</strong></span>} id="user-dropdown">
                <NavDropdown.Item as={NavLink} to="/admin/infomation">Thông tin cá nhân</NavDropdown.Item>
                <NavDropdown.Divider />
                <NavDropdown.Item onClick={handleLogout}>
                  <Button variant="danger" className="w-100">ĐĂNG XUẤT</Button>
                </NavDropdown.Item>
              </NavDropdown>
            ) : (
              <Button as={Link} to="/admin/login" variant="primary">Đăng nhập</Button>
            )}
          </div>
        </div>

        {/* NAV CHO ADMIN */}
        {admin?.isAuthenticated && <NavAdmin />}
      </>
    );
  }

  return null; // Ẩn nếu không ở trang chủ hoặc chưa đăng nhập
};

export default NavHeader;
