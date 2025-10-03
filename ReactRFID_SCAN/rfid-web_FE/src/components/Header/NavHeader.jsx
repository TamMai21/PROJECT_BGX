import React, { useEffect, useState, useContext, useRef } from "react";
import "./Nav.scss";
import { NavLink, useLocation, Link, useNavigate } from "react-router-dom";
import { UserContext } from "../../context/UserContext";
import { Container, NavDropdown, Navbar, Nav, Button } from "react-bootstrap";
import logoIUH from "../../resource/img/logo.png";
import { logoutUser } from "../../services/userServices";
import { toast } from "react-toastify";
// import NavUser from "../Navbar/NavUser";
import { logout } from "../../redux/slice/userSlice";
import { useDispatch, useSelector } from "react-redux";
import { io } from "socket.io-client";
import {
  FaFacebookF,
  FaInstagram,
  FaSearch,
  FaShoppingCart,
} from "react-icons/fa";

const NavHeader = (props) => {
  // const { user, logoutContext } = useContext(UserContext)
  const user = useSelector((state) => state.user);
  // const state = useSelector(state => state);
  const dispatch = useDispatch();
  //    const [isShowNav, setIsShowHeader] = useState(true)
  const location = useLocation();
  const [isLogging, setIsLogging] = useState("false");
  const [showNotifications, setShowNotifications] = useState(false);

  const navigate = useNavigate();

  // console.log('user in context: ', user);

  // console.log("🚀 ~ file: UserHompage.jsx:12 ~ UserHompage ~ user:", user);
  const { userCode } = user?.userData;

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const socketRef = useRef(null); // Giữ socket persistent

  useEffect(() => {
    if (!userCode) return;

    if (!socketRef.current) {
      const newSocket = io("http://localhost:3001", {
        transports: ["websocket"],
      });

      socketRef.current = newSocket;

      newSocket.on("connect", () => {
        // console.log("✅ Socket connected");
        newSocket.emit("register", userCode);
      });
      newSocket.off("new_notification"); // Xoá trước khi gắn lại

      newSocket.on("new_notification", (data) => {
        // console.log("📩 Notification received:", data);
        setNotifications((prev) => [data, ...prev]);
        setUnreadCount((prev) => prev + 1);
      });
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        // console.log("❌ Socket disconnected");
      }
    };
  }, []);

  const handleLogout = async () => {
    let data = await logoutUser(); //clear cookie
    localStorage.removeItem("jwt"); //clear localStorage
    // logoutContext()                 //clear user in context (clear navbar)
    dispatch(logout());
    if (data && +data.EC === 1) {
      //check tu server
      toast.success("Đã đăng xuất");
      navigate("/login");
    } else {
      toast.error(data.EM);
    }
  };

  useEffect(() => {
    // console.log('re render. Now user is: ', user);
    if (user.isAuthenticated === false) {
      setIsLogging(false);
    }
  }, [user]);

  if ((user && user.isAuthenticated === true) || location.pathname === "/")
    return (
      <>
        <div className="topbar d-flex justify-content-between align-items-center px-4 py-2 bg-dark text-light">
          {/* Giờ mở cửa */}
          <div className="left">
            <small>
              Mon–Thu: <strong>9:00 AM – 5:30 PM</strong>
            </small>
          </div>

          {/* Địa chỉ showroom */}
          <div className="center text-center d-none d-md-block">
            <small>
              Visit our showroom at 12 Nguyễn Văn Bảo, phường Hạnh Thông, Thành
              phố Hồ Chí Minh —&nbsp;
              <Link
                to="/contact"
                className="text-decoration-underline text-light"
              >
                Contact Us
              </Link>
            </small>
          </div>

          {/* Thông tin liên hệ + social */}
          <div className="right d-flex align-items-center gap-3">
            {/* Phone */}
            <div
              className="d-flex align-items-center"
              style={{ fontSize: "0.85rem" }}
            >
              <i className="fa fa-phone me-2" />
              <span>0283.8940 390 - ext 838</span>
            </div>

            {/* Email */}
            <div
              className="d-flex align-items-center"
              style={{ fontSize: "0.85rem" }}
            >
              <i className="fa fa-envelope me-2" />
              <Link
                to={{ pathname: "mailto:csm@iuh.edu.vn" }}
                className="text-light text-decoration-none"
                title="Gửi phản hồi cho chúng tôi"
              >
                csm@iuh.edu.vn
              </Link>
            </div>

            {/* Social icons */}
            <div className="d-flex gap-2">
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-light"
              >
                <FaFacebookF />
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-light"
              >
                <FaInstagram />
              </a>
            </div>
          </div>
        </div>

        <div className="main-navbar d-flex justify-content-between align-items-center px-4 py-3 bg-white">
          {/* Trái: Logo */}
          <div className="d-flex align-items-center gap-3">
            <img src={logoIUH} alt="Logo" style={{ width: "100px" }} />
          </div>

          {/* Giữa: Menu chính */}

          {/* Phải: Tìm kiếm + Thông báo + Avatar / Đăng nhập */}
          <div className="d-flex align-items-center gap-3">
            <NavLink
              to="/"
              className="nav-item fw-semibold text-dark text-decoration-none"
            >
              Trang chủ
            </NavLink>
            <NavLink
              to="/history"
              className="nav-item fw-semibold text-dark text-decoration-none"
            >
              Lịch sử ra vào
            </NavLink>
            {/* <div className="d-flex align-items-center gap-4">
              <NavLink
                to="/"
                className="nav-item fw-semibold text-dark text-decoration-none"
              >
                Trang chủ
              </NavLink>
              <NavLink
                to="/about"
                className="nav-item fw-semibold text-dark text-decoration-none"
              >
                Giới thiệu
              </NavLink>
              <NavDropdown
                title={
                  <span className="fw-semibold text-dark">
                    <i className="fa fa-language me-1" /> Ngôn ngữ
                  </span>
                }
                id="language-dropdown"
              >
                <NavDropdown.Item href="#vi">Tiếng Việt</NavDropdown.Item>
                <NavDropdown.Item href="#en">English</NavDropdown.Item>
              </NavDropdown>
            </div> */}
            {/* Icon Tìm kiếm
            <FaSearch style={{ cursor: "pointer" }} /> */}

            {/* THÔNG BÁO */}
            {/* <div className="position-relative">
              <button
                type="button"
                className="btn p-0"
                onClick={() => setShowNotifications((prev) => !prev)}
              >
                <i className="fa fa-bell"></i>
                {unreadCount > 0 && (
                  <span
                    className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger"
                    style={{ fontSize: "0.6rem" }}
                  >
                    {unreadCount}
                  </span>
                )}
              </button> */}

            {/* Dropdown thông báo */}
            {/* {showNotifications && (
                <div
                  className="position-absolute"
                  style={{
                    top: "100%",
                    right: 0,
                    width: "300px",
                    background: "#fff",
                    border: "1px solid #ccc",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
                    zIndex: 1000,
                    maxHeight: "400px",
                    overflowY: "auto",
                  }}
                >
                  <div className="d-flex justify-content-between align-items-center p-2 border-bottom">
                    <strong>Thông báo</strong>
                    <Button
                      variant="link"
                      size="sm"
                      style={{ fontSize: "0.8rem" }}
                      onClick={async () => {
                        try {
                          await fetch(
                            `http://localhost:3001/api/notifications/mark-all-read/${userCode}`,
                            {
                              method: "PUT",
                              headers: { "Content-Type": "application/json" },
                            }
                          );
                          setUnreadCount(0);
                        } catch (err) {
                          console.error("Lỗi đánh dấu đã đọc:", err);
                        }
                      }}
                    >
                      Đánh dấu đã đọc
                    </Button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-center m-2">Không có thông báo mới.</p>
                  ) : (
                    notifications.map((noti, index) => (
                      <div
                        key={index}
                        className="p-2 border-bottom"
                        style={{ cursor: "pointer" }}
                      >
                        <strong>{noti.title || "Thông báo mới"}</strong>
                        <p className="mb-0">{noti.message || noti.content}</p>
                        <small>
                          {new Date(noti.timestamp).toLocaleString()}
                        </small>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div> */}

            {/* USER / LOGIN */}
            {user?.isAuthenticated ? (
              <NavDropdown
                title={
                  <img
                    src={user?.avatar || "https://i.pravatar.cc/40"}
                    alt="Avatar"
                    className="rounded-circle"
                    style={{ width: "32px", height: "32px" }}
                  />
                }
                id="user-dropdown"
                align="end"
              >
                <NavDropdown.Item as={Link} to="/user/info">
                  Thông tin cá nhân
                </NavDropdown.Item>
                <NavDropdown.Divider />
                <NavDropdown.Item>
                  <Button
                    variant="danger"
                    className="w-100"
                    onClick={handleLogout}
                  >
                    ĐĂNG XUẤT
                  </Button>
                </NavDropdown.Item>
              </NavDropdown>
            ) : (
              <Button
                as={Link}
                to="/login"
                className="px-4 py-2 rounded-pill fw-bold text-white"
                style={{
                  background: "linear-gradient(90deg, #0066ff, #33ccff)",
                  border: "none",
                }}
              >
                Đăng nhập
              </Button>
            )}
          </div>
        </div>

        <>
          {user && user.isAuthenticated === true ? (
            <>
              {/* {console.log('check whoIsLogging: ', user?.userData?.Group?.name)} */}
              {/* <NavUser whoIsLogging={user?.userData?.userData?.Group?.name} /> */}
            </>
          ) : (
            <>
              {/* {console.log('check user.userData.userData.name in navheader: ', user?.userData)} */}
            </>
          )}
        </>
      </>
    );
  else {
    return <></>;
  }
};

export default NavHeader;
