import React, { useEffect, useState, useContext, useRef } from "react";
import "./Nav.scss";
import { NavLink, useLocation, Link } from "react-router-dom";
import { UserContext } from "../../context/UserContext";
import { Container, NavDropdown, Navbar, Nav, Button } from "react-bootstrap";
import logoIUH from "../../resource/img/logo.png";
import { logoutUser } from "../../services/userServices";
import { toast } from "react-toastify";
import NavUser from "../Navbar/NavUser";
import { useNavigate } from "react-router-dom/dist";
import { logout } from "../../redux/slice/userSlice";
import { useDispatch, useSelector } from "react-redux";
import { io } from "socket.io-client";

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

  console.log("🚀 ~ file: UserHompage.jsx:12 ~ UserHompage ~ user:", user);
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
        console.log("✅ Socket connected");
        newSocket.emit("register", userCode);
      });
      newSocket.off("new_notification"); // Xoá trước khi gắn lại

      newSocket.on("new_notification", (data) => {
        console.log("📩 Notification received:", data);
        setNotifications((prev) => [data, ...prev]);
        setUnreadCount((prev) => prev + 1);
      });
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        console.log("❌ Socket disconnected");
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
      navigage("/login");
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
        <Navbar expand="lg" className="bg-body-tertiary header fixed-header">
          <Container>
            <Navbar.Brand href="">
              <div className="logo">
                {/* <a href="https://iuh.edu.vn/" className="logo-link"> */}
                <img
                  className="logo-icon"
                  src={logoIUH}
                  alt="LOGO"
                  data-bs-placement="bottom"
                  data-bs-toggle="tooltip"
                  title="Trang chủ nhà trường."
                />
                {/* </a> */}
              </div>
            </Navbar.Brand>
            <Navbar.Toggle aria-controls="basic-navbar-nav" />
            <Navbar.Collapse
              id="basic-navbar-nav"
              className="justify-content-center"
            >
              <div className=" flex-column flex-lg-row align-items-center w-100 justify-content-center">
                <div
                  className="phone d-flex align-items-center me-lg-4"
                  style={{ fontSize: "16px", marginTop: "2%" }}
                >
                  <i className="fa fa-phone" style={{ paddingRight: "8px" }} />
                  <p className="mb-0">Call us: 0283.8940 390 - ext 838</p>
                </div>
                <div
                  className="email d-flex align-items-center"
                  style={{ fontSize: "16px" }}
                >
                  <i
                    className="fa fa-envelope"
                    style={{ paddingRight: "8px" }}
                  />
                  <p className="mb-0">
                    E-mail:{" "}
                    {/* <a
                                            href="mailto:csm@iuh.edu.vn"
                                            className="non-activated"
                                            style={{ textDecoration: 'none' }}
                                            data-bs-placement="bottom"
                                            data-bs-toggle="tooltip"
                                            title="Gửi phản hồi cho chúng tôi."
                                        >
                                            csm@iuh.edu.vn
                                        </a> */}
                    <Link
                      to={{ pathname: "mailto:csm@iuh.edu.vn" }}
                      className="non-activated"
                      style={{ textDecoration: "none" }}
                      data-bs-placement="bottom"
                      data-bs-toggle="tooltip"
                      title="Gửi phản hồi cho chúng tôi."
                    >
                      csm@iuh.edu.vn
                    </Link>
                  </p>
                </div>
              </div>
              {user.isAuthenticated == true ? (
                <>
                  <Nav className="ms-auto">
                    <NavDropdown
                      title={
                        <>
                          <i className="fa fa-language"></i> Ngôn ngữ
                        </>
                      }
                      id="basic-nav-dropdown"
                    >
                      <NavDropdown.Item href="">Tiếng Việt</NavDropdown.Item>
                      <NavDropdown.Item href="">English</NavDropdown.Item>
                    </NavDropdown>
                    <NavDropdown
                      title={
                        <span style={{ fontSize: "20px" }}>
                          Xin chào
                          <NavLink
                            to={"/user/info"}
                            style={{ color: "blue", textDecoration: "none" }}
                          >
                            {/* {console.log('check user context data in navheader: ', user)} */}
                            {user.userData.name
                              ? user.userData.name
                              : user.userData.userData.name}
                          </NavLink>{" "}
                        </span>
                      }
                      id="basic-nav-dropdown"
                    >
                      <NavDropdown.Item>
                        <NavLink to="/user/info" exact className="nav-link">
                          Thông tin cá nhân
                        </NavLink>
                      </NavDropdown.Item>
                      {/* <NavDropdown.Item href="#action/3.2">
                                                Đổi mật khẩu
                                            </NavDropdown.Item> */}
                      <NavDropdown.Divider />
                      <NavDropdown.Item onClick={() => handleLogout()}>
                        <Button className="btn btn-danger w-100">
                          ĐĂNG XUẤT
                        </Button>
                      </NavDropdown.Item>
                    </NavDropdown>
                    <Nav.Link>
                      <div
                        className="notification-container"
                        style={{ position: "relative" }}
                      >
                        <button
                          type="button"
                          className="btn position-relative"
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
                        </button>

                        {showNotifications && (
                          <div
                            className="notification-dropdown"
                            style={{
                              position: "absolute",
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
                                onClick={async () => {
                                  try {
                                    await fetch(
                                      `http://localhost:3001/api/notifications/mark-all-read/${userCode}`,
                                      {
                                        method: "PUT",
                                        headers: {
                                          "Content-Type": "application/json",
                                        },
                                      }
                                    );
                                    setUnreadCount(0); // Hoặc cập nhật danh sách thông báo để phản ánh trạng thái
                                    // Cập nhật lại danh sách nếu cần:
                                    // const updatedNotis = notifications.map(noti => ({ ...noti, isRead: true }));
                                    // setNotifications(updatedNotis);
                                  } catch (err) {
                                    console.error(
                                      "❌ Lỗi khi đánh dấu đã đọc:",
                                      err
                                    );
                                  }
                                }}
                                style={{
                                  fontSize: "0.8rem",
                                  textDecoration: "none",
                                }}
                              >
                                Đánh dấu đã đọc
                              </Button>
                            </div>

                            {notifications.length === 0 ? (
                              <p className="text-center m-2">
                                Không có thông báo mới.
                              </p>
                            ) : (
                              notifications.map((noti, index) => (
                                <div
                                  key={index}
                                  className="notification-item p-2 border-bottom"
                                  style={{ cursor: "pointer" }}
                                >
                                  <strong>
                                    {noti.title || "Thông báo mới"}
                                  </strong>
                                  <p className="mb-0">
                                    {noti.message || noti.content}
                                  </p>
                                  <small>
                                    {new Date(noti.timestamp).toLocaleString()}
                                  </small>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    </Nav.Link>
                  </Nav>
                </>
              ) : (
                <>
                  {isLogging === true ? (
                    <></>
                  ) : (
                    <>
                      <Nav
                        className="ms-lg-auto"
                        style={{ marginRight: "10%" }}
                      >
                        <Nav.Link
                          href=""
                          className="text-decoration-none text-dark"
                        >
                          <p className="mb-0">Trang chủ</p>
                        </Nav.Link>
                        <Nav.Link
                          href="#gioi-thieu"
                          className="text-decoration-none text-dark"
                        >
                          <p className="mb-0">Giới thiệu</p>
                        </Nav.Link>
                        <NavDropdown
                          title={
                            <>
                              <i className="fa fa-language"></i> Ngôn ngữ
                            </>
                          }
                          id="basic-nav-dropdown"
                        >
                          <NavDropdown.Item href="#tieng-viet">
                            Tiếng Việt
                          </NavDropdown.Item>
                          <NavDropdown.Item href="#english">
                            English
                          </NavDropdown.Item>
                        </NavDropdown>
                        <Button
                          as={Link}
                          to="/login"
                          variant="primary"
                          onClick={() => setIsLogging(true)}
                        >
                          Đăng nhập
                        </Button>
                      </Nav>
                    </>
                  )}
                  {/* <Nav className="ms-lg-auto" style={{marginRight:'10%'}}>
                                            <Nav.Link href="" className="text-decoration-none text-dark">
                                                <p className="mb-0">Trang chủ</p>
                                            </Nav.Link>
                                            <Nav.Link href="#gioi-thieu" className="text-decoration-none text-dark">
                                                <p className="mb-0">Giới thiệu</p>
                                            </Nav.Link>
                                            <NavDropdown title={<><i className="fa fa-language"></i> Ngôn ngữ</>} id="basic-nav-dropdown">
                                                <NavDropdown.Item href="#tieng-viet">Tiếng Việt</NavDropdown.Item>
                                                <NavDropdown.Item href="#english">English</NavDropdown.Item>
                                            </NavDropdown>
                                            <Nav.Link href="">
                                                <button className="btn btn-primary" onClick={loadLoginScreen}>Đăng nhập</button>
                                            </Nav.Link>
                                        </Nav> */}
                </>
              )}
            </Navbar.Collapse>
          </Container>
        </Navbar>
        <>
          {user && user.isAuthenticated === true ? (
            <>
              {/* {console.log('check whoIsLogging: ', user?.userData?.Group?.name)} */}
              <NavUser whoIsLogging={user?.userData?.userData?.Group?.name} />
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
