import Footer from "../../components/Footer/Footer";
import "./UserHomepage.scss";
import React, { useContext, useEffect, useState } from "react";
import { UserContext } from "../../context/UserContext";
import { useSelector } from "react-redux";
import bg_parking from "../../resource/img/bg_parking_1.jpeg";

import { FaCheckCircle } from "react-icons/fa";
import iphone_floating from "../../image/mockup-mobile-iphone.avif";

const UserHompage = (props) => {
  /* REDUX */
  // const dispatch = useDispatch()
  // const whoIsLogging = useSelector(state=>state.user.whoIsLogging)
  // const message = useSelector(state=>state.user.message)
  // const isError = useSelector(state=>state.user.isError)
  // const access_token = useSelector(state=>state.user.token)

  // const { user } = useContext(UserContext)
  const user = useSelector((state) => state.user);

  useEffect(() => {
    // console.log('component userhompage run useEffect. check usercontext: ', user);
  }, [user]);

  return (
    <>
      <div style={{ padding: "20px" }}>
        {/* Hero Section */}
        <section
          className="hero"
          style={{
            backgroundImage: `url(${bg_parking})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            color: "white",
            textAlign: "center",
            padding: "100px 20px",
            borderRadius: "30px",
          }}
        >
          <h1
            style={{
              fontSize: "48px",
              fontWeight: "700",
              marginBottom: "20px",
            }}
          >
            Giữ xe dễ dàng hơn bao giờ hết
          </h1>
          <p style={{ fontSize: "18px", marginBottom: "30px", opacity: 0.8 }}>
            Ứng dụng giữ xe thông minh tích hợp GPS giúp bạn tìm kiếm chỗ trống
            nhanh chóng, dễ dàng và tiết kiệm.
          </p>
          <button className="btn-primary">Tải ứng dụng</button>
        </section>

        {/* Info + Stats Section */}
        <section
          style={{
            display: "flex",
            flexWrap: "wrap",
            backgroundColor: "#f4f6fa",
            padding: "40px 20px",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              backgroundColor: "#2d6bff",
              color: "white",
              fontWeight: 600,
              fontSize: "20px",
              borderRadius: "12px",
              padding: "30px",
              flex: "1 1 300px",
              maxWidth: "400px",
              margin: "10px",
            }}
          >
            Tìm chỗ đậu xe gần bạn với mức giá hợp lý trong vài giây
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              textAlign: "center",
              flex: "1 1 300px",
              maxWidth: "400px",
              margin: "10px",
            }}
          >
            <div style={{ marginBottom: "20px" }}>
              <strong style={{ fontSize: "24px" }}>99%</strong>
              <br />
              <span style={{ fontSize: "14px" }}>
                Độ chính xác dữ liệu dựa trên hệ thống định vị thông minh
              </span>
              <br />
              <img
                src="/images/appstore-badges.png"
                alt="Tải ứng dụng"
                style={{ marginTop: "8px", height: "24px" }}
              />
            </div>
            <div>
              <strong style={{ fontSize: "24px" }}>570K+</strong>
              <br />
              <span style={{ fontSize: "14px" }}>
                Người dùng đã và đang sử dụng ứng dụng mỗi ngày
              </span>
              <div style={{ marginTop: "8px" }}>
                <img
                  src="/images/user-avatars.png"
                  alt="Người dùng"
                  style={{ height: "30px" }}
                />
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Solution Section */}
      <section
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "center",
          padding: "60px 20px",
          backgroundColor: "#fff",
        }}
      >
        <div
          style={{
            flex: "1 1 400px",
            maxWidth: "500px",
            padding: "20px",
          }}
        >
          <h2 style={{ fontSize: "36px", fontWeight: 700 }}>
            Giải pháp thông minh cho việc giữ xe
          </h2>
          <p style={{ color: "#555", margin: "20px 0" }}>
            Chúng tôi hiểu rằng việc tìm được chỗ giữ xe an toàn, tiện lợi là
            điều không dễ dàng. Ứng dụng của chúng tôi mang đến:
          </p>
          <ul style={{ listStyle: "none", padding: 0, marginBottom: "30px" }}>
            <li style={{ marginBottom: "10px" }}>
              <img
                src="/img/logo/check-circle.svg"
                alt="check"
                style={{ height: "20px", marginRight: "10px" }}
              />
              Thông tin bãi giữ xe được tổ chức khoa học
            </li>
            <li style={{ marginBottom: "10px" }}>
              <img
                src="/img/logo/check-circle.svg"
                alt="check"
                style={{ height: "20px", marginRight: "10px" }}
              />
              Tích hợp Google Maps để chỉ đường nhanh chóng
            </li>
            <li>
              <img
                src="/img/logo/check-circle.svg"
                alt="check"
                style={{ height: "20px", marginRight: "10px" }}
              />
              Kết nối với cảm biến xe để kiểm tra chỗ trống thời gian thực
            </li>
          </ul>
          <button className="btn-outline">Tìm hiểu thêm</button>
        </div>

        <div
          style={{
            flex: "1 1 300px",
            maxWidth: "400px",
            padding: "20px",
            textAlign: "center",
          }}
        >
          <img
            src="/images/parking-app-preview.png"
            alt="App preview"
            style={{ width: "100%", maxWidth: "300px" }}
          />
        </div>
      </section>

      {/* Testimonials Section */}
      <section
        style={{
          padding: "60px 20px",
          backgroundColor: "#fff",
          textAlign: "center",
        }}
      >
        <h2
          style={{ fontSize: "28px", fontWeight: "600", marginBottom: "40px" }}
        >
          Người dùng nói gì về chúng tôi
        </h2>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: "20px",
          }}
        >
          {[1, 2, 3].map((_, i) => (
            <div
              key={i}
              style={{
                backgroundColor: "#f9f9f9",
                padding: "20px",
                borderRadius: "12px",
                maxWidth: "300px",
                textAlign: "left",
                boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
              }}
            >
              <div
                style={{
                  fontSize: "32px",
                  color: "#2d6bff",
                  marginBottom: "10px",
                }}
              >
                ❝
              </div>
              <p
                style={{
                  fontSize: "14px",
                  color: "#555",
                  marginBottom: "16px",
                }}
              >
                Ứng dụng giúp tôi tiết kiệm thời gian tìm chỗ đậu xe mỗi ngày.
                Giao diện thân thiện và cực kỳ tiện lợi!
              </p>
              <div
                style={{ display: "flex", alignItems: "center", gap: "10px" }}
              >
                <img
                  src="/images/avatar.png"
                  alt="user"
                  style={{ width: "32px", borderRadius: "50%" }}
                />
                <div>
                  <p style={{ margin: 0, fontWeight: "600" }}>Nguyễn Minh</p>
                  <div style={{ color: "#ffc107", fontSize: "14px" }}>
                    ★★★★★
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section
        style={{
          backgroundColor: "#2d6bff",
          color: "white",
          borderRadius: "20px",
          margin: "60px 20px",
          padding: "40px 30px",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ flex: "1 1 300px", marginBottom: "20px" }}>
          <h2 style={{ fontSize: "24px", fontWeight: 600 }}>
            Cùng bước vào kỷ nguyên giữ xe thông minh
          </h2>
          <p style={{ margin: "16px 0" }}>
            Trải nghiệm miễn phí 15 ngày và tận hưởng tiện ích từ công nghệ hiện
            đại.
          </p>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <input
              type="email"
              placeholder="Nhập email của bạn"
              style={{
                padding: "10px 14px",
                borderRadius: "8px",
                border: "none",
                width: "220px",
              }}
            />
            <button
              style={{
                backgroundColor: "white",
                color: "#2d6bff",
                fontWeight: "600",
                border: "none",
                padding: "10px 20px",
                borderRadius: "8px",
                cursor: "pointer",
              }}
            >
              Nhận quyền truy cập
            </button>
          </div>
        </div>

        <div style={{ flex: "1 1 200px", textAlign: "center" }}>
          <img
            src={iphone_floating}
            alt="Giao diện ứng dụng"
            style={{ maxWidth: "220px" , rotate: "10deg"}}
            
          />
        </div>
      </section>

      {/* {access_token ? 
                <NavUser/>
                :
                <></>
            } */}
      {/* {user.isAuthenticated === true ?
                (
                    <>
                        {console.log('check user in userHomepage: ', user.userData.groupWithRoles.name)}
                        <NavUser whoIsLogging = { user.userData.groupWithRoles.name} />
                    </>
                )
                :
                <>

                </>
            } */}
      {/* <Footer /> */}
    </>
  );
};

export default UserHompage;
