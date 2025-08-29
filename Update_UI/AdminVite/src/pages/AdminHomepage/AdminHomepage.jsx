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
        <div className="login-prompt-container">
            <div className="container">
                <div className="row justify-content-center">
                    <div className="col-lg-8 col-md-10">
                        <div className="login-prompt-card">
                            <div className="text-center mb-5">
                                <div className="login-icon mb-4">
                                    <i className="fas fa-shield-alt"></i>
                                </div>
                                <h1 className="login-title">Hệ thống quản lý bãi giữ xe</h1>
                                <p className="login-subtitle">
                                    Chào mừng đến với hệ thống quản lý bãi giữ xe hiện đại và an toàn
                                </p>
                            </div>

                            <div className="row mb-5">
                                <div className="col-md-4 text-center mb-3">
                                    <div className="feature-item">
                                        <div className="feature-icon bg-primary">
                                            <i className="fas fa-users"></i>
                                        </div>
                                        <h5>Quản lý người dùng</h5>
                                        <p>Theo dõi và quản lý thông tin khách hàng một cách hiệu quả</p>
                                    </div>
                                </div>
                                <div className="col-md-4 text-center mb-3">
                                    <div className="feature-item">
                                        <div className="feature-icon bg-success">
                                            <i className="fas fa-car"></i>
                                        </div>
                                        <h5>Quản lý bãi đỗ</h5>
                                        <p>Theo dõi tình trạng bãi đỗ xe realtime và tối ưu hóa không gian</p>
                                    </div>
                                </div>
                                <div className="col-md-4 text-center mb-3">
                                    <div className="feature-item">
                                        <div className="feature-icon bg-warning">
                                            <i className="fas fa-chart-line"></i>
                                        </div>
                                        <h5>Báo cáo thống kê</h5>
                                        <p>Phân tích doanh thu và hiệu suất hoạt động chi tiết</p>
                                    </div>
                                </div>
                            </div>

                            <div className="login-actions text-center">
                                <button 
                                    className="btn btn-primary btn-lg me-3"
                                    onClick={() => navigate('/admin/login')}
                                >
                                    <i className="fas fa-sign-in-alt me-2"></i>
                                    Đăng nhập ngay
                                </button>
                                <button className="btn btn-outline-secondary btn-lg">
                                    <i className="fas fa-question-circle me-2"></i>
                                    Hướng dẫn sử dụng
                                </button>
                            </div>

                            <div className="system-info mt-5">
                                <div className="row text-center">
                                    <div className="col-md-3">
                                        <div className="info-item">
                                            <h4>24/7</h4>
                                            <p>Hoạt động liên tục</p>
                                        </div>
                                    </div>
                                    <div className="col-md-3">
                                        <div className="info-item">
                                            <h4>99.9%</h4>
                                            <p>Độ tin cậy hệ thống</p>
                                        </div>
                                    </div>
                                    <div className="col-md-3">
                                        <div className="info-item">
                                            <h4>1000+</h4>
                                            <p>Khách hàng tin tưởng</p>
                                        </div>
                                    </div>
                                    <div className="col-md-3">
                                        <div className="info-item">
                                            <h4>5★</h4>
                                            <p>Đánh giá dịch vụ</p>
                                        </div>
                                    </div>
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
