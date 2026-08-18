import React from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import "font-awesome/css/font-awesome.min.css";

import logo1 from "../../assets/logo/logo_paypal_footer.svg";
import logo2 from "../../assets/logo/logo_visa_footer.svg";
import logo3 from "../../assets/logo/logo_maestro_footer.svg";
import logo4 from "../../assets/logo/logo_discover_footer.svg";
import logo5 from "../../assets/logo/logo_american-express_footer.svg";

import logo_facebook from "../../assets/logo/logo_facebook_footer.svg";
import logo_instagram from "../../assets/logo/logo_insta_footer.svg";
import "./Footer.scss";

const Footer = (props) => {
  return (
    <>
      <footer className="footer">
        <div className="container">
          {/* Newsletter Section */}
          <div className="newsletter">
            <div className="newsletter-left">
              <h3>Đăng ký nhận thông tin mới</h3>
              <p>
                Nhận thông báo về khuyến mãi và dịch vụ mới nhất từ chúng tôi.
              </p>
            </div>
            <div className="newsletter-right">
              <input type="email" placeholder="Email của bạn" />
              <button>Đăng ký</button>
            </div>
          </div>

          {/* Main Footer Content */}
          <div className="footer-main">
            {/* Column 1 */}
            <div className="footer-column">
              <h4>Thông tin</h4>
              <ul>
                <li>
                  <a href="#">Giới thiệu về bãi xe</a>
                </li>
                <li>
                  <a href="#">Hướng dẫn gửi xe</a>
                </li>
                <li>
                  <a href="#">Chính sách bảo mật</a>
                </li>
                <li>
                  <a href="#">Câu hỏi thường gặp</a>
                </li>
                <li>
                  <a href="#">Điều khoản & Điều kiện</a>
                </li>
                <li>
                  <a href="#">Liên hệ hỗ trợ</a>
                </li>
                <li>
                  <a href="#">Phản hồi & góp ý</a>
                </li>
              </ul>
            </div>

            {/* Column 2 */}
            <div className="footer-column">
              <h4>Bảng giá & dịch vụ</h4>
              <ul>
                <li>
                  <a href="#">Giá gửi xe máy</a>
                </li>
                <li>
                  <a href="#">Giá gửi ô tô</a>
                </li>
                <li>
                  <a href="#">Gửi theo giờ / ngày / tháng</a>
                </li>
                <li>
                  <a href="#">Đặt chỗ trước</a>
                </li>
                <li>
                  <a href="#">Dịch vụ rửa xe</a>
                </li>
                <li>
                  <a href="#">Sạc xe điện</a>
                </li>
                <li>
                  <a href="#">Giữ xe qua đêm</a>
                </li>
              </ul>
            </div>

            {/* Column 3 */}
            <div className="footer-column">
              <h4>Loại phương tiện</h4>
              <ul>
                <li>
                  <a href="#">Xe máy</a>
                </li>
                <li>
                  <a href="#">Ô tô con</a>
                </li>
                <li>
                  <a href="#">Ô tô tải</a>
                </li>
                <li>
                  <a href="#">Xe buýt</a>
                </li>
                <li>
                  <a href="#">Xe đạp</a>
                </li>
                <li>
                  <a href="#">Xe điện</a>
                </li>
              </ul>
            </div>

            {/* Column 4 */}
            <div className="footer-column">
              <h4>Tiện ích</h4>
              <ul>
                <li>
                  <a href="#">Ứng dụng đặt chỗ</a>
                </li>
                <li>
                  <a href="#">Camera giám sát 24/7</a>
                </li>
                <li>
                  <a href="#">Cổng tự động</a>
                </li>
                <li>
                  <a href="#">Bãi đỗ có mái che</a>
                </li>
                <li>
                  <a href="#">Nhận diện biển số</a>
                </li>
                <li>
                  <a href="#">Trạm sạc xe điện</a>
                </li>
              </ul>
            </div>

            {/* Column 5 - giữ nguyên địa chỉ */}
            <div className="footer-column">
              <h4>Địa chỉ</h4>
              <address>
                <p>Địa chỉ: 12 Nguyễn Văn Bảo, phường Hạnh Thông, Thành phố Hồ Chí Minh</p>
                <p>
                  Điện thoại: <span className="highlight">0283.8940 390 - ext 838</span>
                </p>
                <p>Giờ hoạt động:</p>
                <ul>
                  <li>Thứ 2 - Thứ 5: 6:00 - 22:00</li>
                  <li>Thứ 6: 6:00 - 23:00</li>
                  <li>Thứ 7 & CN: 7:00 - 21:00</li>
                </ul>
                <p>
                  Email: <span className="highlight">hotro@baidoxe.com</span>
                </p>
              </address>
            </div>
          </div>

          {/* Footer Bottom */}
          <div className="footer-bottom">
            <div className="social-icons">
              <img src={logo_facebook} alt="Facebook" />
              <img src={logo_instagram} alt="Instagram" />
            </div>
            <div className="payment-icons">
              <img src={logo1} alt="Momo" />
              <img src={logo2} alt="Visa" />
              <img src={logo3} alt="ZaloPay" />
              <img src={logo4} alt="VNPay" />
              <img src={logo5} alt="Mastercard" />
            </div>
            <div className="copyright">
              <p>© 2025 Bãi Đỗ Xe IUH Parking. All rights reserved.</p>
            </div>
          </div>
        </div>
      </footer>

      {/* <footer
        className="footer bg-light"
        style={{ boxShadow: "5px -10px 8px lightgray", marginBottom: "8px" }}
      >
        <div className="container-fluid">
          <div className="row flex-wrap-wrap justify-content-evenly">
            <div
              className="col-xxl-6 col-xl-6 col-md-6 col-sm-12"
              style={{ paddingLeft: "10%", paddingTop: "2.5%" }}
            >
              <div className="footer-info lienhe">
                <p className="h4 display-5" style={{ textAlign: "start" }}>
                  Liên kết
                </p>
                <div className="text">
                  <p
                    style={{
                      marginTop: "16px",
                      marginBottom: "0",
                      textAlign: "start",
                    }}
                  >
                    <a
                      className="non-activated"
                      style={{ textDecoration: "none" }}
                      href="https://iuh.edu.vn/"
                      data-bs-placement="bottom"
                      title="Website Nhà Trường"
                    >
                      Website Nhà Trường
                    </a>
                  </p>
                  <br />
                  <p style={{ marginBottom: "0", textAlign: "start" }}>
                    <a
                      className="non-activated"
                      style={{ textDecoration: "none" }}
                      href="https://csm.iuh.edu.vn/"
                      data-bs-placement="bottom"
                      title="Website Trung Tâm QTHT"
                    >
                      Website Trung Tâm QTHT
                    </a>
                  </p>
                  <br />
                  <p style={{ marginBottom: "0", textAlign: "start" }}>
                    <a
                      className="non-activated"
                      style={{ textDecoration: "none" }}
                      href="https://sv.iuh.edu.vn/dashboard.html"
                      data-bs-placement="bottom"
                      title="Cổng thông tin sinh viên"
                    >
                      Cổng thông tin sinh viên
                    </a>
                  </p>
                </div>
              </div>
            </div>
            <div
              className="col-xxl-6 col-xl-6 col-md-6 col-sm-12"
              style={{ paddingLeft: "10%", paddingTop: "2.5%" }}
            >
              <p className="h4 display-5" style={{ textAlign: "start" }}>
                Liên hệ
              </p>
              <div className="text">
                <p
                  style={{ margin: "0", marginTop: "16px", textAlign: "start" }}
                >
                  Trung tâm Quản trị Hệ thống - Trường Đại học Công nghiệp
                  TP.HCM
                </p>
                <br />
                <p style={{ margin: "0", textAlign: "start" }}>
                  <i className="fa fa-phone" />
                  Phone: 0283.8940 390 - ext 838
                </p>
                <br />
                <p style={{ margin: "0", textAlign: "start" }}>
                  <i className="fa fa-envelope" />
                  E-mail:{" "}
                  <a
                    href="mailto:csm@iuh.edu.vn"
                    className="non-activated"
                    style={{ textDecoration: "none" }}
                    data-bs-placement="bottom"
                    title="Gửi phản hồi cho chúng tôi."
                  >
                    csm@iuh.edu.vn
                  </a>
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="container-fluid" style={{ marginTop: "5%" }}>
          <div className="d-flex bank"></div>
          <p
            className="text-center"
            style={{ margin: "0", paddingBottom: "2.5%" }}
          >
            Copyright © 2024 - Phát triển bởi Trung tâm Quản trị Hệ thống - ĐHCN
            TP.HCM
          </p>
        </div>
      </footer> */}
    </>
  );
};

export default Footer;
