import React, { useContext, useEffect, useState } from 'react';
import Footer from '../../components/Footer/Footer'
import { AdminContext } from '../../context/AdminContext';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import RevenueChart from '../../components/Charts/RevenueChart';
import LiveStats from '../../components/LiveStats/LiveStats';
import './AdminHomepage.scss';

const AdminHomepage = (props) => {
    const admin = useSelector(state => state.admin)
    const dispatch = useDispatch()
    const navigate = useNavigate();
    
    const [dashboardData, setDashboardData] = useState({
        totalUsers: 1250,
        totalEmployees: 45,
        totalParkingSpots: 200,
        occupiedSpots: 180,
        todayRevenue: 5250000,
        monthlyRevenue: 150000000
    });

    useEffect(() => {
        // Fetch dashboard data here
        // fetchDashboardData();
    }, [admin])

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(amount);
    };

    const getOccupancyPercentage = () => {
        return Math.round((dashboardData.occupiedSpots / dashboardData.totalParkingSpots) * 100);
    };

    // Kiểm tra trạng thái đăng nhập
    const isLoggedIn = admin?.isAuthenticated || admin?.adminData?.adminCode;

    // Giao diện khi chưa đăng nhập
    const renderLoginPrompt = () => (
        <div style={{
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    background: "linear-gradient(135deg, #f8f9fa, #e9ecef)",
    padding: "40px 0"
  }}>
    <div style={{ width: "100%" }}>
      <div style={{ display: "flex", justifyContent: "center" }}>
        <div style={{ maxWidth: "900px", width: "100%" }}>
          <div style={{
            background: "#fff",
            borderRadius: "20px",
            padding: "40px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.1)"
          }}>

            {/* Hero Section */}
            <div style={{ textAlign: "center", marginBottom: "40px" }}>
              <div style={{ fontSize: "60px", color: "#0d6efd", marginBottom: "20px" }}>
                <i className="fas fa-shield-alt"></i>
              </div>
              <h1 style={{ fontWeight: "700", marginBottom: "10px" }}>
                Hệ thống quản lý bãi giữ xe
              </h1>
              <p style={{ color: "#6c757d" }}>
                Giải pháp quản lý bãi giữ xe hiện đại – an toàn – hiệu quả
              </p>
            </div>

            {/* Features */}
            <div style={{ display: "flex", flexWrap: "wrap", marginBottom: "40px" }}>
              {[
                { icon: "fas fa-users", title: "Quản lý người dùng", text: "Theo dõi và quản lý thông tin khách hàng hiệu quả", color: "#0d6efd" },
                { icon: "fas fa-car", title: "Quản lý bãi đỗ", text: "Giám sát tình trạng bãi đỗ realtime, tối ưu hóa không gian", color: "#198754" },
                { icon: "fas fa-chart-line", title: "Báo cáo thống kê", text: "Phân tích doanh thu và hiệu suất chi tiết", color: "#ffc107" }
              ].map((f, idx) => (
                <div key={idx} style={{
                  flex: "1 1 33%",
                  textAlign: "center",
                  marginBottom: "20px",
                  padding: "10px"
                }}>
                  <div style={{
                    width: "70px",
                    height: "70px",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "28px",
                    margin: "0 auto 15px",
                    color: "#fff",
                    background: f.color
                  }}>
                    <i className={f.icon}></i>
                  </div>
                  <h5 style={{ fontWeight: "600", marginBottom: "8px" }}>{f.title}</h5>
                  <p style={{ fontSize: "14px", color: "#6c757d" }}>{f.text}</p>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div style={{ textAlign: "center", marginBottom: "30px" }}>
              <button
                onClick={() => navigate('/admin/login')}
                style={{
                  backgroundColor: "#0d6efd",
                  color: "#fff",
                  fontSize: "16px",
                  fontWeight: "500",
                  padding: "12px 24px",
                  border: "none",
                  borderRadius: "10px",
                  marginRight: "15px",
                  cursor: "pointer"
                }}
              >
                <i className="fas fa-sign-in-alt" style={{ marginRight: "8px" }}></i>
                Đăng nhập ngay
              </button>
              <button
                style={{
                  backgroundColor: "transparent",
                  color: "#6c757d",
                  border: "2px solid #6c757d",
                  fontSize: "16px",
                  fontWeight: "500",
                  padding: "12px 24px",
                  borderRadius: "10px",
                  cursor: "pointer"
                }}
              >
                <i className="fas fa-question-circle" style={{ marginRight: "8px" }}></i>
                Hướng dẫn sử dụng
              </button>
            </div>

            {/* System Info */}
            <div>
              <div style={{ display: "flex", flexWrap: "wrap", textAlign: "center" }}>
                {[
                  { value: "24/7", label: "Hoạt động liên tục" },
                  { value: "99.9%", label: "Độ tin cậy hệ thống" },
                  { value: "1000+", label: "Khách hàng tin tưởng" },
                  { value: "5★", label: "Đánh giá dịch vụ" }
                ].map((info, idx) => (
                  <div key={idx} style={{
                    flex: "1 1 25%",
                    padding: "10px"
                  }}>
                    <div style={{
                      background: "#f8f9fa",
                      borderRadius: "12px",
                      padding: "15px"
                    }}>
                      <h4 style={{ fontWeight: "700", color: "#0d6efd" }}>{info.value}</h4>
                      <p style={{ margin: 0, fontSize: "14px", color: "#6c757d" }}>{info.label}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  </div>
    );

    // Giao diện dashboard chính
    const renderDashboard = () => (
        <div className="container-fluid">
            {/* Header Section */}
            <div className="dashboard-header">
                <div className="row align-items-center mb-4">
                    <div className="col-md-6">
                        <h1 className="dashboard-title">Dashboard Quản Trị</h1>
                        <p className="dashboard-subtitle">Chào mừng trở lại! Đây là tổng quan hệ thống của bạn.</p>
                    </div>
                    <div className="col-md-6 text-end">
                        <div className="date-info">
                            <i className="fas fa-calendar-alt me-2"></i>
                            {new Date().toLocaleDateString('vi-VN', { 
                                weekday: 'long', 
                                year: 'numeric', 
                                month: 'long', 
                                day: 'numeric' 
                            })}
                        </div>
                    </div>
                </div>
            </div>

            {/* Statistics Cards */}
            <div className="row mb-4">
                <div className="col-xl-3 col-lg-6 col-md-6 mb-4">
                    <div className="stats-card card-blue">
                        <div className="card-body">
                            <div className="d-flex justify-content-between">
                                <div>
                                    <h3 className="card-title">Người dùng</h3>
                                    <h2 className="stats-number">{dashboardData.totalUsers.toLocaleString()}</h2>
                                    <p className="stats-change positive">
                                        <i className="fas fa-arrow-up"></i> +5.2% từ tháng trước
                                    </p>
                                </div>
                                <div className="stats-icon">
                                    <i className="fas fa-users"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="col-xl-3 col-lg-6 col-md-6 mb-4">
                    <div className="stats-card card-green">
                        <div className="card-body">
                            <div className="d-flex justify-content-between">
                                <div>
                                    <h3 className="card-title">Nhân viên</h3>
                                    <h2 className="stats-number">{dashboardData.totalEmployees}</h2>
                                    <p className="stats-change positive">
                                        <i className="fas fa-arrow-up"></i> +2 nhân viên mới
                                    </p>
                                </div>
                                <div className="stats-icon">
                                    <i className="fas fa-user-tie"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="col-xl-3 col-lg-6 col-md-6 mb-4">
                    <div className="stats-card card-orange">
                        <div className="card-body">
                            <div className="d-flex justify-content-between">
                                <div>
                                    <h3 className="card-title">Chỗ đậu xe</h3>
                                    <h2 className="stats-number">{dashboardData.occupiedSpots}/{dashboardData.totalParkingSpots}</h2>
                                    <p className="stats-change">
                                        <i className="fas fa-chart-line"></i> {getOccupancyPercentage()}% lấp đầy
                                    </p>
                                </div>
                                <div className="stats-icon">
                                    <i className="fas fa-car"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="col-xl-3 col-lg-6 col-md-6 mb-4">
                    <div className="stats-card card-purple">
                        <div className="card-body">
                            <div className="d-flex justify-content-between">
                                <div>
                                    <h3 className="card-title">Doanh thu hôm nay</h3>
                                    <h2 className="stats-number">{formatCurrency(dashboardData.todayRevenue)}</h2>
                                    <p className="stats-change positive">
                                        <i className="fas fa-arrow-up"></i> +12.5% so với hôm qua
                                    </p>
                                </div>
                                <div className="stats-icon">
                                    <i className="fas fa-dollar-sign"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Charts and Recent Activity */}
            <div className="row mb-4">
                <div className="col-lg-8 mb-4">
                    <div className="chart-card">
                        <div className="card-header">
                            <h4>Biểu đồ doanh thu</h4>
                            <div className="chart-controls">
                                <button className="btn btn-sm btn-outline-primary me-2">7 ngày</button>
                                <button className="btn btn-sm btn-primary me-2">30 ngày</button>
                                <button className="btn btn-sm btn-outline-primary">12 tháng</button>
                            </div>
                        </div>
                        <div className="card-body">
                            <RevenueChart />
                        </div>
                    </div>
                </div>

                <div className="col-lg-4 mb-4">
                    <div className="activity-card">
                        <div className="card-header">
                            <h4>Hoạt động gần đây</h4>
                        </div>
                        <div className="card-body">
                            <div className="activity-list">
                                <div className="activity-item">
                                    <div className="activity-icon bg-primary">
                                        <i className="fas fa-user-plus"></i>
                                    </div>
                                    <div className="activity-content">
                                        <p>Người dùng mới đăng ký</p>
                                        <small>2 phút trước</small>
                                    </div>
                                </div>
                                <div className="activity-item">
                                    <div className="activity-icon bg-success">
                                        <i className="fas fa-car"></i>
                                    </div>
                                    <div className="activity-content">
                                        <p>Xe vào bãi đỗ A-12</p>
                                        <small>5 phút trước</small>
                                    </div>
                                </div>
                                <div className="activity-item">
                                    <div className="activity-icon bg-warning">
                                        <i className="fas fa-money-bill"></i>
                                    </div>
                                    <div className="activity-content">
                                        <p>Thanh toán hoàn tất</p>
                                        <small>10 phút trước</small>
                                    </div>
                                </div>
                                <div className="activity-item">
                                    <div className="activity-icon bg-info">
                                        <i className="fas fa-cog"></i>
                                    </div>
                                    <div className="activity-content">
                                        <p>Cập nhật cài đặt hệ thống</p>
                                        <small>1 giờ trước</small>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Quick Actions */}
            <div className="row mb-4">
                <div className="col-lg-8">
                    <div className="quick-actions-card">
                        <div className="card-header">
                            <h4>Thao tác nhanh</h4>
                        </div>
                        <div className="card-body">
                            <div className="row">
                                <div className="col-lg-6 col-md-6 mb-3">
                                    <a href="/admin/listUser" className="quick-action-item">
                                        <div className="quick-action-icon bg-primary">
                                            <i className="fas fa-users"></i>
                                        </div>
                                        <div className="quick-action-content">
                                            <h5>Quản lý người dùng</h5>
                                            <p>Xem và chỉnh sửa thông tin người dùng</p>
                                        </div>
                                    </a>
                                </div>
                                <div className="col-lg-6 col-md-6 mb-3">
                                    <a href="/admin/listEmployee" className="quick-action-item">
                                        <div className="quick-action-icon bg-success">
                                            <i className="fas fa-user-tie"></i>
                                        </div>
                                        <div className="quick-action-content">
                                            <h5>Quản lý nhân viên</h5>
                                            <p>Thêm, sửa, xóa nhân viên</p>
                                        </div>
                                    </a>
                                </div>
                                <div className="col-lg-6 col-md-6 mb-3">
                                    <a href="/admin/parking-management" className="quick-action-item">
                                        <div className="quick-action-icon bg-warning">
                                            <i className="fas fa-car"></i>
                                        </div>
                                        <div className="quick-action-content">
                                            <h5>Quản lý bãi đỗ</h5>
                                            <p>Theo dõi tình trạng bãi đỗ xe</p>
                                        </div>
                                    </a>
                                </div>
                                <div className="col-lg-6 col-md-6 mb-3">
                                    <a href="/admin/reports" className="quick-action-item">
                                        <div className="quick-action-icon bg-info">
                                            <i className="fas fa-chart-bar"></i>
                                        </div>
                                        <div className="quick-action-content">
                                            <h5>Báo cáo</h5>
                                            <p>Xem báo cáo doanh thu và thống kê</p>
                                        </div>
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div className="col-lg-4">
                    <LiveStats />
                </div>
            </div>
        </div>
    );

    return (
        <div className="admin-homepage">
            {!isLoggedIn ? renderLoginPrompt() : renderDashboard()}
            {/* <Footer/> */}
        </div>
    );
}

export default AdminHomepage;
