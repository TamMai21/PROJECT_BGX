import React, { useEffect, useState } from 'react';
import { Button, Row, Col, Container, Badge } from 'react-bootstrap';
import ModalEditInfo from '../../components/ModalEditInfo/ModalEditInfo';
import { useSelector } from 'react-redux';
import { Helmet } from 'react-helmet-async';
import './AdminInfo.scss';

const AdminInfo = () => {
    const admin = useSelector(state => state.admin);
    const [data, setData] = useState({});
    const [isShowUpdateModal, setIsShowUpdateModal] = useState(false);

    useEffect(() => {
        if (admin && admin.adminData && Object.keys(admin.adminData).length > 0) {
            setData(admin.adminData);
        } else if (admin && admin.userData && admin.userData.userData) {
            setData(admin.userData.userData);
        } else if (admin && admin.userData) {
            setData(admin.userData);
        }
    }, [admin]);

    const formatGender = (val) => {
        if (val === true || val === 'true' || val === 1 || val === '1' || val === 'Nam') return 'Nam';
        if (val === false || val === 'false' || val === 0 || val === '0' || val === 'Nữ') return 'Nữ';
        return 'Nam';
    };

    const formatDateVN = (dateString) => {
        if (!dateString || dateString === 'Chưa cập nhật') return 'Chưa cập nhật';
        try {
            const date = new Date(dateString);
            if (isNaN(date.getTime())) return dateString;
            return date.toLocaleDateString('vi-VN', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            });
        } catch {
            return dateString;
        }
    };

    const adminName = data?.name || data?.fullName || 'NGUYỄN VĂN A';
    const adminCode = data?.adminCode || data?.userCode || '22222222';
    const adminPhone = data?.phoneNumber || '0123 122 123';
    const adminEmail = data?.email || '1fahfik@gmail.com';
    const adminAddress = data?.address || 'Quận 1, TP. Hồ Chí Minh';
    const adminBirth = data?.dateOfBirth ? formatDateVN(data.dateOfBirth) : '01/01/2002';
    const adminGender = formatGender(data?.gender);
    const adminCccd = data?.cccdId || '079202008899';

    return (
        <div className="admin-info-page py-4">
            <Helmet>
                <title>Hồ Sơ Quản Trị Viên - SmartPark IUH</title>
            </Helmet>

            <Container className="max-width-980">
                {/* 1. Header Profile Hero Banner */}
                <div className="profile-hero-card mb-4">
                    <div className="hero-banner-accent"></div>
                    <div className="hero-content p-4">
                        <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
                            <div className="d-flex align-items-center gap-3">
                                <div className="avatar-circle shadow-sm">
                                    <span>{adminName.charAt(0).toUpperCase()}</span>
                                </div>
                                <div>
                                    <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
                                        <h3 className="fw-bold mb-0 text-dark admin-display-name">{adminName}</h3>
                                        <span className="badge-active-status">
                                            <i className="fa fa-circle text-success me-1"></i> Đang hoạt động
                                        </span>
                                    </div>
                                    <div className="d-flex align-items-center gap-3 text-muted small flex-wrap mt-1">
                                        <span className="admin-id-pill">
                                            <i className="fa fa-id-badge text-primary me-1"></i>
                                            Mã QTV: <strong className="text-primary font-monospace">{adminCode}</strong>
                                        </span>
                                        <span className="role-pill">
                                            <i className="fa fa-shield text-info me-1"></i>
                                            Vai trò: <strong>Super Admin</strong>
                                        </span>
                                        <span className="unit-pill">
                                            <i className="fa fa-university text-secondary me-1"></i>
                                            IUH SmartPark
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <Button
                                variant="primary"
                                className="btn-edit-profile px-4 py-2 fw-semibold d-flex align-items-center gap-2 shadow-sm"
                                onClick={() => setIsShowUpdateModal(true)}
                            >
                                <i className="fa fa-pencil-square-o"></i>
                                <span>Chỉnh sửa hồ sơ</span>
                            </Button>
                        </div>
                    </div>
                </div>

                {/* 2. Structured Information Cards */}
                <Row className="g-4">
                    {/* Column 1: Thông tin cá nhân & Liên hệ */}
                    <Col lg={7}>
                        <div className="profile-section-card h-100">
                            <div className="section-card-header">
                                <div className="header-icon bg-primary-subtle text-primary">
                                    <i className="fa fa-user"></i>
                                </div>
                                <div>
                                    <h5 className="fw-bold text-dark mb-0">Thông Tin Cá Nhân & Liên Hệ</h5>
                                    <p className="text-muted small mb-0">Dữ liệu định danh tài khoản quản trị viên</p>
                                </div>
                            </div>

                            <div className="section-card-body">
                                <div className="detail-item">
                                    <div className="item-label">
                                        <i className="fa fa-user-circle-o text-muted me-2"></i>
                                        Họ và tên
                                    </div>
                                    <div className="item-value text-dark fw-bold">{adminName}</div>
                                </div>

                                <div className="detail-item">
                                    <div className="item-label">
                                        <i className="fa fa-id-card-o text-muted me-2"></i>
                                        Mã số quản trị
                                    </div>
                                    <div className="item-value">
                                        <span className="code-badge">{adminCode}</span>
                                    </div>
                                </div>

                                <div className="detail-item">
                                    <div className="item-label">
                                        <i className="fa fa-address-card-o text-muted me-2"></i>
                                        Số CCCD / CMND
                                    </div>
                                    <div className="item-value font-monospace">{adminCccd}</div>
                                </div>

                                <div className="detail-item">
                                    <div className="item-label">
                                        <i className="fa fa-venus-mars text-muted me-2"></i>
                                        Giới tính
                                    </div>
                                    <div className="item-value">{adminGender}</div>
                                </div>

                                <div className="detail-item">
                                    <div className="item-label">
                                        <i className="fa fa-calendar-o text-muted me-2"></i>
                                        Ngày sinh
                                    </div>
                                    <div className="item-value">{adminBirth}</div>
                                </div>

                                <div className="detail-item">
                                    <div className="item-label">
                                        <i className="fa fa-phone text-muted me-2"></i>
                                        Số điện thoại
                                    </div>
                                    <div className="item-value font-monospace text-primary fw-bold">{adminPhone}</div>
                                </div>

                                <div className="detail-item">
                                    <div className="item-label">
                                        <i className="fa fa-envelope-o text-muted me-2"></i>
                                        Email liên hệ
                                    </div>
                                    <div className="item-value text-primary">{adminEmail}</div>
                                </div>

                                <div className="detail-item">
                                    <div className="item-label">
                                        <i className="fa fa-map-marker text-muted me-2"></i>
                                        Địa chỉ thường trú
                                    </div>
                                    <div className="item-value">{adminAddress}</div>
                                </div>

                                <div className="detail-item border-0">
                                    <div className="item-label">
                                        <i className="fa fa-building-o text-muted me-2"></i>
                                        Đơn vị công tác
                                    </div>
                                    <div className="item-value text-dark">Trường ĐH Công Nghiệp TP.HCM (IUH)</div>
                                </div>
                            </div>
                        </div>
                    </Col>

                    {/* Column 2: Quyền hạn, Bảo mật & Tài khoản */}
                    <Col lg={5}>
                        <div className="profile-section-card h-100">
                            <div className="section-card-header">
                                <div className="header-icon bg-success-subtle text-success">
                                    <i className="fa fa-shield"></i>
                                </div>
                                <div>
                                    <h5 className="fw-bold text-dark mb-0">Phân Quyền & Bảo Mật</h5>
                                    <p className="text-muted small mb-0">Thiết lập bảo mật & quyền truy cập hệ thống</p>
                                </div>
                            </div>

                            <div className="section-card-body">
                                <div className="detail-item">
                                    <div className="item-label">
                                        <i className="fa fa-star text-warning me-2"></i>
                                        Cấp bậc quyền
                                    </div>
                                    <div className="item-value">
                                        <span className="badge-role-admin">Quản Trị Viên Cấp Cao</span>
                                    </div>
                                </div>

                                <div className="detail-item">
                                    <div className="item-label">
                                        <i className="fa fa-sliders text-muted me-2"></i>
                                        Phạm vi quyền
                                    </div>
                                    <div className="item-value text-success fw-semibold">
                                        Toàn quyền hệ thống (Full Access)
                                    </div>
                                </div>

                                <div className="detail-item">
                                    <div className="item-label">
                                        <i className="fa fa-key text-muted me-2"></i>
                                        Xác thực phiên
                                    </div>
                                    <div className="item-value">JSON Web Token (JWT Bearer)</div>
                                </div>

                                <div className="detail-item">
                                    <div className="item-label">
                                        <i className="fa fa-lock text-muted me-2"></i>
                                        Mã hóa mật khẩu
                                    </div>
                                    <div className="item-value">BCrypt Salted Hash</div>
                                </div>

                                <div className="detail-item border-0">
                                    <div className="item-label">
                                        <i className="fa fa-check-circle-o text-success me-2"></i>
                                        Trạng thái tài khoản
                                    </div>
                                    <div className="item-value text-success fw-bold">
                                        <i className="fa fa-check text-success me-1"></i> Bình thường
                                    </div>
                                </div>

                                <div className="security-notice-box mt-3 p-3 rounded-3">
                                    <div className="d-flex align-items-start gap-2">
                                        <i className="fa fa-info-circle text-primary fs-5 mt-1"></i>
                                        <div className="small text-muted">
                                            Tài khoản này có quyền quản lý toàn diện trên SmartPark (bãi xe, tài xế, doanh thu, gói cước). Vui lòng bảo mật mật khẩu và đăng xuất khi rời khỏi máy làm việc.
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </Col>
                </Row>
            </Container>

            {isShowUpdateModal && (
                <ModalEditInfo
                    isShow={isShowUpdateModal}
                    onClose={() => setIsShowUpdateModal(false)}
                    dataModalFromParent={{
                        ...data,
                        name: adminName,
                        adminCode: adminCode,
                        phoneNumber: adminPhone,
                        email: adminEmail,
                        address: adminAddress,
                        dateOfBirth: adminBirth,
                        cccdId: adminCccd
                    }}
                />
            )}
        </div>
    );
};

export default AdminInfo;
