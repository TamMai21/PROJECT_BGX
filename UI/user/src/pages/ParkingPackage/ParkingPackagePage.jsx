import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { useSelector, useDispatch } from 'react-redux';
import { toast } from 'react-toastify';
import { updateBalance, fetchUserAccount } from '../../redux/slice/userSlice';
import { registerPackage, cancelPackage } from '../../services/userServices';
import './ParkingPackagePage.scss';

// Synchronized Membership Data (identical to Mobile_BGX)
const MEMBERSHIP_DATA = {
    membershipTypes: [
        {
            id: 'student',
            name: 'GÓI CHO SINH VIÊN',
            badgeIcon: 'bi-mortarboard-fill',
            packages: [
                {
                    id: 'student-basic',
                    name: 'GÓI TIẾT KIỆM',
                    duration: 30,
                    durationUnit: 'ngày',
                    price: 350000,
                    savedAmount: 50000,
                    badge: null,
                    description: 'Gói tiết kiệm dành cho sinh viên',
                    benefits: [
                        'Tiết kiệm đến 15% phí gửi xe',
                        'Nhận được ưu đãi đặc biệt từ căn tin trường',
                        'Nhận thêm 20 điểm tích lũy SV-Points',
                    ],
                    terms: [
                        'Gói tiết kiệm có giá trị trong thời gian 30 ngày kể từ ngày thanh toán',
                        'Chỉ áp dụng cho sinh viên có thẻ sinh viên hợp lệ',
                        'Không áp dụng cùng lúc với các gói thành viên khác',
                        'Chỉ áp dụng tại các bãi đỗ trong khuôn viên trường',
                    ],
                    color: '#2563EB',
                    gradient: 'linear-gradient(135deg, #1e40af 0%, #2563eb 100%)',
                },
                {
                    id: 'student-premium',
                    name: 'GÓI NÂNG CẤP',
                    duration: 90,
                    durationUnit: 'ngày',
                    price: 900000,
                    savedAmount: 150000,
                    badge: 'PHỔ BIẾN',
                    description: 'Gói nâng cấp dành cho sinh viên',
                    benefits: [
                        'Tiết kiệm đến 20% phí gửi xe',
                        'Vị trí đỗ xe ưu tiên tại các khu vực đông đúc',
                        'Nhận được ưu đãi đặc biệt từ căn tin và thư viện trường',
                        'Nhận thêm 60 điểm tích lũy SV-Points',
                    ],
                    terms: [
                        'Gói nâng cấp có giá trị trong thời gian 90 ngày kể từ ngày thanh toán',
                        'Chỉ áp dụng cho sinh viên có thẻ sinh viên hợp lệ',
                        'Không áp dụng cùng lúc với các gói thành viên khác',
                        'Chỉ áp dụng tại các bãi đỗ trong khuôn viên trường',
                        'Có quyền ưu tiên đỗ xe tại các khu vực đông đúc vào giờ cao điểm',
                    ],
                    color: '#16A34A',
                    gradient: 'linear-gradient(135deg, #14532d 0%, #16a34a 100%)',
                },
                {
                    id: 'student-vip',
                    name: 'GÓI SIÊU CẤP',
                    duration: 180,
                    durationUnit: 'ngày',
                    price: 1500000,
                    savedAmount: 350000,
                    badge: 'VIP',
                    description: 'Gói siêu cấp dành cho sinh viên',
                    benefits: [
                        'Tiết kiệm đến 25% phí gửi xe',
                        'Vị trí đỗ xe VIP dành riêng tại tất cả khu vực',
                        'Nhận được ưu đãi đặc biệt từ tất cả các dịch vụ trong trường',
                        'Hỗ trợ tìm chỗ đỗ xe ưu tiên qua ứng dụng',
                        'Nhận thêm 150 điểm tích lũy SV-Points',
                        'Miễn phí đỗ xe ngoài giờ (sau 22:00)',
                    ],
                    terms: [
                        'Gói siêu cấp có giá trị trong thời gian 180 ngày kể từ ngày thanh toán',
                        'Chỉ áp dụng cho sinh viên có thẻ sinh viên hợp lệ',
                        'Không áp dụng cùng lúc với các gói thành viên khác',
                        'Áp dụng tại tất cả các bãi đỗ xe trong và khu vực lân cận trường',
                        'Có quyền đỗ xe tại khu vực VIP được chỉ định',
                    ],
                    color: '#7B1FA2',
                    gradient: 'linear-gradient(135deg, #4a044e 0%, #7b1fa2 100%)',
                },
            ],
        },
        {
            id: 'teacher',
            name: 'GÓI CHO GIẢNG VIÊN',
            badgeIcon: 'bi-person-workspace',
            packages: [
                {
                    id: 'teacher-basic',
                    name: 'GÓI TIẾT KIỆM',
                    duration: 30,
                    durationUnit: 'ngày',
                    price: 500000,
                    savedAmount: 100000,
                    badge: null,
                    description: 'Gói tiết kiệm dành cho giảng viên',
                    benefits: [
                        'Tiết kiệm đến 20% phí gửi xe',
                        'Vị trí đỗ xe dành riêng tại khu vực giảng viên',
                        'Nhận được ưu đãi đặc biệt từ căn tin và thư viện trường',
                        'Nhận thêm 30 điểm tích lũy GV-Points',
                    ],
                    terms: [
                        'Gói tiết kiệm có giá trị trong thời gian 30 ngày kể từ ngày thanh toán',
                        'Chỉ áp dụng cho giảng viên có thẻ giảng viên hợp lệ',
                        'Không áp dụng cùng lúc với các gói thành viên khác',
                        'Chỉ áp dụng tại các bãi đỗ xe khu vực giảng viên',
                    ],
                    color: '#0284C7',
                    gradient: 'linear-gradient(135deg, #0369a1 0%, #0284c7 100%)',
                },
                {
                    id: 'teacher-premium',
                    name: 'GÓI NÂNG CẤP',
                    duration: 90,
                    durationUnit: 'ngày',
                    price: 1200000,
                    savedAmount: 300000,
                    badge: 'ƯU TIÊN',
                    description: 'Gói nâng cấp dành cho giảng viên',
                    benefits: [
                        'Tiết kiệm đến 25% phí gửi xe',
                        'Vị trí đỗ xe ưu tiên gần phòng làm việc',
                        'Nhận được ưu đãi đặc biệt từ tất cả dịch vụ trong trường',
                        'Hỗ trợ tìm chỗ đỗ xe ưu tiên qua ứng dụng',
                        'Nhận thêm 90 điểm tích lũy GV-Points',
                    ],
                    terms: [
                        'Gói nâng cấp có giá trị trong thời gian 90 ngày kể từ ngày thanh toán',
                        'Chỉ áp dụng cho giảng viên có thẻ giảng viên hợp lệ',
                        'Không áp dụng cùng lúc với các gói thành viên khác',
                        'Áp dụng tại tất cả các bãi đỗ xe trong trường',
                        'Có quyền ưu tiên đỗ xe tại khu vực gần phòng làm việc',
                    ],
                    color: '#0D9488',
                    gradient: 'linear-gradient(135deg, #115e59 0%, #0d9488 100%)',
                },
                {
                    id: 'teacher-vip',
                    name: 'GÓI SIÊU CẤP',
                    duration: 365,
                    durationUnit: 'ngày',
                    price: 3500000,
                    savedAmount: 1000000,
                    badge: 'ĐẶC QUYỀN VIP',
                    description: 'Gói siêu cấp dành cho giảng viên',
                    benefits: [
                        'Tiết kiệm đến 30% phí gửi xe',
                        'Vị trí đỗ xe VIP dành riêng có tên giảng viên',
                        'Nhận được ưu đãi đặc biệt từ tất cả dịch vụ trong và ngoài trường',
                        'Hỗ trợ giữ chỗ đỗ xe qua ứng dụng với thời gian linh hoạt',
                        'Nhận thêm 365 điểm tích lũy GV-Points',
                        'Miễn phí đỗ xe ngoài giờ và cuối tuần',
                    ],
                    terms: [
                        'Gói siêu cấp có giá trị trong thời gian 365 ngày kể từ ngày thanh toán',
                        'Chỉ áp dụng cho giảng viên có thẻ giảng viên hợp lệ',
                        'Không áp dụng cùng lúc với các gói thành viên khác',
                        'Áp dụng tại tất cả các bãi đỗ xe trong và khu vực lân cận trường',
                        'Có quyền đỗ xe tại khu vực VIP có biển tên riêng',
                        'Được hỗ trợ đặt chỗ trước qua ứng dụng',
                    ],
                    color: '#D97706',
                    gradient: 'linear-gradient(135deg, #78350f 0%, #d97706 100%)',
                },
            ],
        },
    ],
};

const formatCurrency = (value) =>
    value?.toLocaleString('vi-VN', { style: 'currency', currency: 'VND' }) || '0 ₫';

const ParkingPackagePage = () => {
    const user = useSelector((state) => state.user);
    const dispatch = useDispatch();
    const balance = user?.userData?.userData?.balance || user?.userData?.balance || 0;

    const [activeTab, setActiveTab] = useState('student');
    const [selectedPackage, setSelectedPackage] = useState(null);
    const [confirming, setConfirming] = useState(false);
    const [cancellingModal, setCancellingModal] = useState(false);

    // Active package ID loaded from DB / Redux or localStorage fallback
    const dbPackage = user?.userData?.userData?.activePackage || user?.userData?.activePackage;
    const [activePackageId, setActivePackageId] = useState(() => {
        return dbPackage?.packageId || localStorage.getItem('@user_active_membership') || null;
    });

    const isPkgCancelled = dbPackage?.status === 'CANCELLED' || dbPackage?.status === 'CANCELED';
    const isNotExpired = dbPackage?.expiresAt ? new Date(dbPackage.expiresAt) >= new Date() : true;

    useEffect(() => {
        if (dbPackage && dbPackage.packageId) {
            if ((dbPackage.status === 'ACTIVE' || dbPackage.status === 'APPROVED' || isPkgCancelled) && isNotExpired) {
                setActivePackageId(dbPackage.packageId);
                localStorage.setItem('@user_active_membership', dbPackage.packageId);
            } else {
                setActivePackageId(null);
                localStorage.removeItem('@user_active_membership');
            }
        }
    }, [dbPackage, isPkgCancelled, isNotExpired]);

    const handleCancelPackage = async () => {
        const userCode = user?.userData?.userData?.userCode || user?.userData?.userCode;
        if (!userCode) {
            toast.error("Không tìm thấy thông tin tài khoản.");
            return;
        }
        try {
            const res = await cancelPackage({ userCode, reason: "Người dùng chủ động hủy gói cước" });
            if (res && res.ok) {
                const expDateStr = dbPackage?.expiresAt ? new Date(dbPackage.expiresAt).toLocaleDateString('vi-VN') : '';
                toast.success(`Đã hủy gia hạn gói thành công! Gói cước vẫn có hiệu lực sử dụng đến ${expDateStr || 'hết thời hạn'}.`);
                dispatch(fetchUserAccount());
            } else {
                toast.error(res?.message || res?.message || "Hủy gói thất bại!");
            }
        } catch (err) {
            toast.error("Lỗi hệ thống khi gửi yêu cầu hủy gói cước!");
        } finally {
            setCancellingModal(false);
        }
    };

    const activeMembershipType = MEMBERSHIP_DATA.membershipTypes.find((t) => t.id === activeTab);

    const handleSelectPackage = (pkg) => {
        setSelectedPackage(pkg);
        setConfirming(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleConfirmPurchase = () => {
        if (!selectedPackage) return;
        if (balance < selectedPackage.price) {
            toast.error('Số dư ví không đủ. Vui lòng nạp thêm tiền trước!');
            return;
        }

        const isRenewal = activePackageId === selectedPackage.id;

        // 1. Save active package to localStorage
        localStorage.setItem('@user_active_membership', selectedPackage.id);
        setActivePackageId(selectedPackage.id);

        const targetEwalletId =
            user?.userData?.userData?.ewalletId ||
            user?.userData?.ewalletId ||
            user?.userData?.userData?.userCode ||
            user?.userData?.userCode;

        const userCode =
            user?.userData?.userData?.userCode ||
            user?.userData?.userCode ||
            user?.account?.userCode ||
            'SV2026';

        // 2. Save active package DIRECTLY to Backend Database Mongo via authenticated service
        registerPackage({
            userCode,
            packageId: selectedPackage.id,
            packageName: selectedPackage.name,
            durationDays: selectedPackage.duration
        })
        .then(res => console.log('✅ Package registered in Mongo DB:', res))
        .catch(err => console.log('❌ Error saving package to DB:', err));

        // 3. Deduct balance from Redux / Wallet
        if (targetEwalletId) {
            dispatch(
                updateBalance({
                    ewalletId: targetEwalletId,
                    userCode,
                    amount: -selectedPackage.price,
                })
            ).then(() => {
                dispatch(fetchUserAccount());
            });
        }

        // 3. Send Notification to Main Server (http://localhost:1014)
        if (userCode) {
            const formattedAmount = selectedPackage.price.toLocaleString('vi-VN') + ' đ';

            // Registration Notification
            fetch('/api/notifications', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/vnd.bgx.v2+json' },
                body: JSON.stringify({
                    userId: userCode,
                    title: isRenewal ? 'Gia hạn gói thành viên thành công' : 'Kích hoạt gói thành viên thành công',
                    message: isRenewal
                        ? `Bạn đã gia hạn thành công ${selectedPackage.name} giá ${formattedAmount}. Hạn dùng đã được cộng thêm ${selectedPackage.duration} ngày!`
                        : `Chúc mừng bạn đã đăng ký thành công ${selectedPackage.name} giá ${formattedAmount}. Gói đỗ xe đã được kích hoạt!`,
                    type: 'membership',
                }),
            })
                .then(() => console.log('✅ Web membership notification sent'))
                .catch((err) => console.log('❌ Error sending notification:', err));

            // Expiry Reminder Notification
            fetch('/api/notifications', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/vnd.bgx.v2+json' },
                body: JSON.stringify({
                    userId: userCode,
                    title: 'Nhắc nhở gói thành viên sắp hết hạn',
                    message: `Gói đỗ xe ${selectedPackage.name} của bạn sẽ tự động gia hạn hoặc sắp đến ngày gia hạn tiếp theo.`,
                    type: 'reminder',
                }),
            })
                .then(() => console.log('✅ Expiry reminder notification sent'))
                .catch((err) => console.log('❌ Error sending reminder notification:', err));
        }

        toast.success(
            isRenewal
                ? `Gia hạn thành công "${selectedPackage.name}"!`
                : `Kích hoạt thành công "${selectedPackage.name}"! Gói đã có hiệu lực.`
        );
        setConfirming(false);
        setSelectedPackage(null);
    };

    return (
        <div className="parking-package-page">
            <Helmet>
                <title>Gói Giữ Xe Thành Viên | IUH Parking</title>
                <meta name="description" content="Gói giữ xe thành viên IUH Parking dành cho Sinh viên và Giảng viên" />
            </Helmet>

            {/* Hero Banner */}
            <div className="package-hero">
                <div className="hero-content">
                    <div className="hero-badge">
                        <i className="bi bi-shield-check me-2"></i>
                        IUH Parking Membership
                    </div>
                    <h1>Gói Giữ Xe Thành Viên IUH</h1>
                    <p>Tiết kiệm chi phí, tích điểm ưu đãi, giữ chỗ đỗ xe ưu tiên cho Sinh viên & Giảng viên</p>
                    <div className="hero-stats">
                        <div className="stat-item">
                            <i className="bi bi-wallet2"></i>
                            <span>Số dư ví: <strong>{formatCurrency(balance)}</strong></span>
                        </div>
                        <div className="stat-divider"></div>
                        <div className="stat-item">
                            <i className="bi bi-person-badge"></i>
                            <span>Thanh toán qua Ví điện tử IUH</span>
                        </div>
                    </div>
                </div>
                <div className="hero-decoration">
                    <div className="hero-circle c1"></div>
                    <div className="hero-circle c2"></div>
                    <div className="hero-circle c3"></div>
                </div>
            </div>

            <div className="container py-5">
                {/* Category Tab Selector */}
                <div className="category-tab-container mb-5">
                    {MEMBERSHIP_DATA.membershipTypes.map((tab) => (
                        <button
                            key={tab.id}
                            className={`category-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                            onClick={() => {
                                setActiveTab(tab.id);
                                setSelectedPackage(null);
                                setConfirming(false);
                            }}
                        >
                            <i className={`bi ${tab.badgeIcon} me-2`}></i>
                            {tab.name}
                        </button>
                    ))}
                </div>

                {/* Confirm Modal */}
                {confirming && selectedPackage && (
                    <div className="confirm-card mb-5">
                        <div className="confirm-card-header">
                            <i className="bi bi-cart-check me-2"></i>
                            Xác nhận đăng ký - {selectedPackage.name} ({activeMembershipType.name})
                        </div>
                        <div className="confirm-card-body">
                            <div className="confirm-package-info">
                                <div className="confirm-package-name">{selectedPackage.name}</div>
                                <div className="confirm-package-duration">
                                    Thời hạn: <strong>{selectedPackage.duration} {selectedPackage.durationUnit}</strong>
                                </div>
                            </div>
                            <div className="confirm-price-row">
                                <div className="confirm-price-item">
                                    <span className="price-label">Giá gói</span>
                                    <span className="price-value">{formatCurrency(selectedPackage.price)}</span>
                                </div>
                                <div className="confirm-price-item saving">
                                    <span className="price-label">Tiết kiệm được</span>
                                    <span className="price-value text-success">- {formatCurrency(selectedPackage.savedAmount)}</span>
                                </div>
                                <div className="confirm-price-item balance">
                                    <span className="price-label">Số dư ví sau khi mua</span>
                                    <span className={`price-value ${balance < selectedPackage.price ? 'text-danger' : 'text-primary'}`}>
                                        {formatCurrency(Math.max(0, balance - selectedPackage.price))}
                                    </span>
                                </div>
                            </div>
                            {balance < selectedPackage.price && (
                                <div className="alert alert-danger d-flex align-items-center gap-2 mb-0 mt-3" role="alert">
                                    <i className="bi bi-exclamation-triangle-fill"></i>
                                    Số dư ví không đủ. Cần nạp thêm{' '}
                                    <strong>{formatCurrency(selectedPackage.price - balance)}</strong>
                                    {' '}<a href="/user/ewalletInfo" className="alert-link ms-1">→ Nạp tiền ngay</a>
                                </div>
                            )}
                            <div className="confirm-actions">
                                <button
                                    className="btn btn-outline-secondary"
                                    onClick={() => { setConfirming(false); setSelectedPackage(null); }}
                                >
                                    <i className="bi bi-x-circle me-2"></i>Hủy
                                </button>
                                <button
                                    className="btn btn-confirm"
                                    onClick={handleConfirmPurchase}
                                    disabled={balance < selectedPackage.price}
                                >
                                    <i className="bi bi-check-circle me-2"></i>
                                    Xác nhận đăng ký
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Package Cards */}
                <div className="section-title-group mb-4">
                    <h2 className="section-title">{activeMembershipType.name}</h2>
                    <p className="section-sub">
                        {activeTab === 'student'
                            ? 'Chỉ áp dụng cho sinh viên có thẻ sinh viên hợp lệ tại IUH'
                            : 'Chỉ áp dụng cho giảng viên / cán bộ nhân viên trường IUH'}
                    </p>
                </div>

                <div className="packages-grid">
                    {activeMembershipType.packages.map((pkg) => {
                        const isPkgActive = activePackageId === pkg.id;
                        return (
                            <div
                                key={pkg.id}
                                className={`package-card ${selectedPackage?.id === pkg.id ? 'selected' : ''} ${isPkgActive ? 'active-pkg' : ''}`}
                            >
                                {isPkgActive ? (
                                    isPkgCancelled ? (
                                        <div className="package-badge" style={{ background: '#d97706', color: '#ffffff' }}>
                                            <i className="bi bi-exclamation-triangle-fill me-1"></i> ĐÃ HỦY GIA HẠN
                                        </div>
                                    ) : (
                                        <div className="package-badge" style={{ background: '#16a34a', color: '#ffffff' }}>
                                            <i className="bi bi-check-circle-fill me-1"></i> ĐANG SỬ DỤNG
                                        </div>
                                    )
                                ) : pkg.badge ? (
                                    <div className="package-badge">
                                        {pkg.badge}
                                    </div>
                                ) : null}

                                <div className="package-card-header" style={{ background: pkg.gradient }}>
                                    <div className="package-icon">
                                        <i className={`bi ${pkg.id.includes('vip') ? 'bi-gem' : pkg.id.includes('premium') ? 'bi-star-fill' : 'bi-patch-check'}`}></i>
                                    </div>
                                    <div className="package-name">{pkg.name}</div>
                                    <div className="package-duration">
                                        {pkg.duration} {pkg.durationUnit}
                                    </div>
                                    <div className="package-price">
                                        {formatCurrency(pkg.price)}
                                    </div>
                                    <div className="package-saving">
                                        Tiết kiệm {formatCurrency(pkg.savedAmount)}
                                    </div>
                                </div>

                                <div className="package-card-body">
                                    <p className="package-description">{pkg.description}</p>
                                    <ul className="package-benefits">
                                        {pkg.benefits.map((b, i) => (
                                            <li key={i}>
                                                <i className="bi bi-check-circle-fill" style={{ color: pkg.color }}></i>
                                                <span>{b}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="package-card-footer text-center">
                                    {isPkgActive ? (
                                        isPkgCancelled ? (
                                            <div>
                                                <div className="btn-active-status mb-2 p-2 rounded-3 text-white fw-bold shadow-sm" style={{ background: 'linear-gradient(135deg, #b45309 0%, #d97706 100%)' }}>
                                                    <i className="bi bi-clock-history me-2"></i>
                                                    Gói đã hủy gia hạn
                                                </div>
                                                <div className="text-muted small mb-2">
                                                    <i className="bi bi-info-circle me-1"></i>
                                                    Vẫn được sử dụng đến: <strong>{dbPackage?.expiresAt ? new Date(dbPackage.expiresAt).toLocaleDateString('vi-VN') : ''}</strong>
                                                </div>
                                                <button
                                                    className="btn btn-outline-primary btn-sm w-100 rounded-3"
                                                    onClick={() => handleSelectPackage(pkg)}
                                                >
                                                    <i className="bi bi-arrow-repeat me-1"></i> Đăng ký lại / Gia hạn
                                                </button>
                                            </div>
                                        ) : (
                                            <div>
                                                <div className="btn-active-status mb-2 p-2 rounded-3 text-white fw-bold shadow-sm" style={{ background: 'linear-gradient(135deg, #15803d 0%, #16a34a 100%)' }}>
                                                    <i className="bi bi-check-circle-fill me-2"></i>
                                                    Gói đang hoạt động
                                                </div>
                                                <div className="text-muted small mb-2">
                                                    Hạn dùng: <strong>{dbPackage?.expiresAt ? new Date(dbPackage.expiresAt).toLocaleDateString('vi-VN') : ''}</strong>
                                                </div>
                                                <div className="d-flex gap-2">
                                                    <button
                                                        className="btn btn-outline-primary btn-sm flex-fill rounded-3"
                                                        onClick={() => handleSelectPackage(pkg)}
                                                    >
                                                        <i className="bi bi-arrow-repeat me-1"></i> Gia hạn
                                                    </button>
                                                    <button
                                                        className="btn btn-outline-danger btn-sm flex-fill rounded-3"
                                                        onClick={() => setCancellingModal(true)}
                                                    >
                                                        <i className="bi bi-x-circle me-1"></i> Hủy gói
                                                    </button>
                                                </div>
                                            </div>
                                        )
                                    ) : (
                                        <button
                                            className="btn-register-package"
                                            style={{ background: pkg.gradient }}
                                            onClick={() => handleSelectPackage(pkg)}
                                        >
                                            <i className="bi bi-cart-plus me-2"></i>
                                            Đăng ký ngay
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Cancel Confirmation Modal */}
                {cancellingModal && (
                    <div className="modal-backdrop-custom">
                        <div className="confirm-modal-box border-top border-4 border-danger">
                            <div className="confirm-header text-danger fw-bold fs-5">
                                <i className="bi bi-exclamation-triangle-fill me-2"></i>
                                Xác nhận hủy gói cước
                            </div>
                            <div className="confirm-body py-3">
                                <p className="mb-2">Bạn có chắc chắn muốn <strong>hủy gia hạn gói cước</strong> này?</p>
                                <div className="alert alert-warning py-2 mb-2 small">
                                    <i className="bi bi-shield-check me-1"></i>
                                    <strong>Quyền lợi được giữ nguyên:</strong> Gói cước của bạn vẫn sẽ <strong>được tiếp tục sử dụng gửi xe miễn phí đến hết ngày {dbPackage?.expiresAt ? new Date(dbPackage.expiresAt).toLocaleDateString('vi-VN') : 'hết thời hạn'}</strong>.
                                </div>
                            </div>
                            <div className="confirm-footer d-flex justify-content-end gap-2">
                                <button className="btn btn-light rounded-3" onClick={() => setCancellingModal(false)}>
                                    Hủy bỏ
                                </button>
                                <button className="btn btn-danger rounded-3" onClick={handleCancelPackage}>
                                    <i className="bi bi-x-circle me-1"></i> Đồng ý hủy gói
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Info Section */}
                <div className="info-section mt-5">
                    <h4 className="info-title">
                        <i className="bi bi-info-circle me-2 text-primary"></i>
                        Điều khoản & Quy định sử dụng gói ({activeMembershipType.name})
                    </h4>
                    <ul className="info-list">
                        {activeMembershipType.packages[0].terms.map((term, idx) => (
                            <li key={idx}>{term}</li>
                        ))}
                        <li>Gói có hiệu lực ngay sau khi hoàn tất thanh toán thành công qua ví điện tử.</li>
                        <li>Gói không hoàn tiền sau khi đã kích hoạt sử dụng.</li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default ParkingPackagePage;
