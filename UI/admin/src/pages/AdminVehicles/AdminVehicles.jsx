import React, { useEffect, useState, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { Container, Row, Col, Card, Form, Button, Table, Badge, Modal, Spinner, Pagination } from 'react-bootstrap';
import { 
    fetchListRegisteredVehicles, 
    updateVehicleStatus, 
    updateRegisteredVehicle, 
    createRegisteredVehicle 
} from '../../services/adminService';
import { toast } from 'react-toastify';
import './AdminVehicles.css';

// Server API base URL for serving static files (vehicle images)
const SERVER_API_URL = import.meta.env.VITE_API_URL || '';
const getImageUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    return `${SERVER_API_URL}${url.startsWith('/') ? '' : '/'}${url}`;
};

const AdminVehicles = () => {
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [typeFilter, setTypeFilter] = useState('ALL');
    const [stationFilter, setStationFilter] = useState('ALL');

    // Detail Modal State
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedVehicle, setSelectedVehicle] = useState(null);
    const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

    // Edit Modal State
    const [showEditModal, setShowEditModal] = useState(false);
    const [editData, setEditData] = useState({});
    const [isSaving, setIsSaving] = useState(false);

    // Create Modal State
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [createFormData, setCreateFormData] = useState({
        userCode: '',
        ownerName: '',
        licensePlate: '',
        vehicleType: 'Xe máy',
        brand: 'Honda',
        modelCode: 'Vision',
        color: 'Trắng',
        capacity: 125,
        engineNumber: '',
        chassisNumber: '',
        issuingAuthority: 'Phòng CSGT Công An TP.HCM',
        address: 'TP. Hồ Chí Minh'
    });
    const [isCreating, setIsCreating] = useState(false);

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const loadData = async () => {
        setLoading(true);
        try {
            const res = await fetchListRegisteredVehicles();
            const list = Array.isArray(res?.DT) 
                ? res.DT 
                : (Array.isArray(res?.data?.DT) 
                    ? res.data.DT 
                    : (Array.isArray(res?.data) ? res.data : []));
            setVehicles(list);
        } catch (error) {
            console.error('Error fetching registered vehicles:', error);
            toast.error('Không thể nạp danh sách phương tiện đăng ký');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const isMotorbike = (type) => {
        const t = (type || '').toLowerCase();
        return t.includes('motorcycle') || t.includes('xe máy') || t.includes('xe may');
    };

    const isCar = (type) => {
        const t = (type || '').toLowerCase();
        return t.includes('car') || t.includes('ô tô') || t.includes('o to');
    };

    // Filter logic
    const filteredVehicles = useMemo(() => {
        const q = searchQuery.toLowerCase().trim();
        return vehicles.filter(item => {
            const matchSearch = !q ||
                (item.licensePlate || '').toLowerCase().includes(q) ||
                (item.ownerName || '').toLowerCase().includes(q) ||
                (item.userCode || '').toLowerCase().includes(q) ||
                (item.rfidCard || '').toLowerCase().includes(q);

            let matchType = true;
            if (typeFilter === 'MOTOR') matchType = isMotorbike(item.vehicleType);
            if (typeFilter === 'CAR') matchType = isCar(item.vehicleType);

            let matchStation = true;
            if (stationFilter === 'INSTATION') matchStation = Boolean(item.inStation);
            if (stationFilter === 'OUTSTATION') matchStation = !item.inStation;

            return matchSearch && matchType && matchStation;
        });
    }, [vehicles, searchQuery, typeFilter, stationFilter]);

    // KPI Metrics calculation
    const metrics = useMemo(() => {
        const totalCount = vehicles.length;
        const motorCount = vehicles.filter(v => isMotorbike(v.vehicleType)).length;
        const carCount = vehicles.filter(v => isCar(v.vehicleType)).length;
        const inStationCount = vehicles.filter(v => Boolean(v.inStation)).length;

        return { totalCount, motorCount, carCount, inStationCount };
    }, [vehicles]);

    // Pagination calculations
    const totalPages = Math.ceil(filteredVehicles.length / pageSize) || 1;
    const paginatedVehicles = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filteredVehicles.slice(start, start + pageSize);
    }, [filteredVehicles, currentPage, pageSize]);

    const formatDate = (dateVal) => {
        if (!dateVal) return '-';
        try {
            return new Date(dateVal).toLocaleDateString('vi-VN', { year: 'numeric', month: '2-digit', day: '2-digit' });
        } catch {
            return String(dateVal);
        }
    };

    const handleOpenDetail = (vItem) => {
        setSelectedVehicle(vItem);
        setShowDetailModal(true);
    };

    const handleOpenEdit = (vItem) => {
        setSelectedVehicle(vItem);
        setEditData({ ...vItem });
        setShowEditModal(true);
    };

    const handleSaveVehicle = async () => {
        if (!selectedVehicle) return;
        if (!String(editData.licensePlate || '').trim()) {
            toast.error('Vui lòng nhập biển số xe');
            return;
        }
        setIsSaving(true);
        try {
            const res = await updateRegisteredVehicle({
                userCode: selectedVehicle.userCode,
                vehicleId: selectedVehicle.id,
                updateData: editData
            });
            const isSuccess = res && (res.EC === 1 || res.ok || res.data?.EC === 1 || res.data?.ok);
            if (isSuccess) {
                toast.success('Cập nhật phương tiện thành công');
                setShowEditModal(false);
                await loadData();
            } else {
                toast.error(res?.EM || res?.data?.EM || res?.message || 'Không thể cập nhật phương tiện');
            }
        } catch (error) {
            console.error('Error updating vehicle:', error);
            toast.error('Lỗi khi cập nhật phương tiện');
        } finally {
            setIsSaving(false);
        }
    };

    const handleQuickToggleStatus = async (item) => {
        setSelectedVehicle(item);
        setIsUpdatingStatus(true);
        try {
            const newStatus = item.status === 'active' ? 'inactive' : 'active';
            const res = await updateVehicleStatus({
                userCode: item.userCode,
                licensePlate: item.rawLicensePlate || item.licensePlate,
                status: newStatus
            });
            const isSuccess = res && (res.EC === 1 || res.ok || res.data?.EC === 1 || res.data?.ok);
            if (isSuccess) {
                toast.success(newStatus === 'active' ? `Đã kích hoạt phương tiện ${item.licensePlate}` : `Đã tạm khóa phương tiện ${item.licensePlate}`);
                await loadData();
            } else {
                toast.error(res?.EM || res?.data?.EM || res?.message || 'Không thể đổi trạng thái phương tiện');
            }
        } catch (error) {
            toast.error('Lỗi khi đổi trạng thái phương tiện');
        } finally {
            setIsUpdatingStatus(false);
        }
    };

    const handleToggleStatus = async (newStatus) => {
        if (!selectedVehicle) return;
        setIsUpdatingStatus(true);
        try {
            const res = await updateVehicleStatus({
                userCode: selectedVehicle.userCode,
                licensePlate: selectedVehicle.rawLicensePlate || selectedVehicle.licensePlate,
                status: newStatus
            });
            const isSuccess = res && (res.EC === 1 || res.ok || res.data?.EC === 1 || res.data?.ok);
            if (isSuccess) {
                toast.success(`Đã cập nhật trạng thái phương tiện ${selectedVehicle.licensePlate} thành ${newStatus === 'active' ? 'Đã duyệt / Hoạt động' : 'Tạm khóa'}!`);
                setShowDetailModal(false);
                await loadData();
            } else {
                toast.error(res?.EM || res?.data?.EM || res?.message || 'Không thể cập nhật trạng thái phương tiện');
            }
        } catch (error) {
            console.error('Error updating vehicle status:', error);
            toast.error('Lỗi khi cập nhật trạng thái phương tiện');
        } finally {
            setIsUpdatingStatus(false);
        }
    };

    const handleCreateVehicle = async (e) => {
        e?.preventDefault();
        if (!createFormData.userCode || !createFormData.licensePlate) {
            toast.warning('Vui lòng nhập Mã người dùng và Biển số xe');
            return;
        }
        setIsCreating(true);
        try {
            const res = await createRegisteredVehicle(createFormData);
            const isSuccess = res && (res.EC === 1 || res.ok || res.data?.EC === 1 || res.data?.ok);
            if (isSuccess) {
                toast.success(res.EM || res.data?.EM || 'Đăng ký phương tiện thành công!');
                setShowCreateModal(false);
                setCreateFormData({
                    userCode: '',
                    ownerName: '',
                    licensePlate: '',
                    vehicleType: 'Xe máy',
                    brand: 'Honda',
                    modelCode: 'Vision',
                    color: 'Trắng',
                    capacity: 125,
                    engineNumber: '',
                    chassisNumber: '',
                    issuingAuthority: 'Phòng CSGT Công An TP.HCM',
                    address: 'TP. Hồ Chí Minh'
                });
                await loadData();
            } else {
                toast.error(res?.EM || res?.data?.EM || 'Không thể đăng ký phương tiện');
            }
        } catch (error) {
            console.error('Error creating vehicle:', error);
            toast.error('Lỗi khi đăng ký phương tiện');
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <div className="admin-vehicles-page">
            <Helmet>
                <title>Quản lý phương tiện người dùng đăng ký - IUH Parking</title>
            </Helmet>

            <Container fluid className="py-4 px-4">
                {/* Header */}
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
                    <div>
                        <h3 className="fw-bold text-dark mb-1 d-flex align-items-center gap-2">
                            <i className="bi bi-car-front-fill text-primary fs-3"></i>
                            Quản Lý Phương Tiện Người Dùng Đăng Ký
                        </h3>
                        <p className="text-secondary small mb-0">
                            Theo dõi thông tin cà vẹt, kiểm tra biển số & duyệt phương tiện cá nhân của sinh viên, giảng viên
                        </p>
                    </div>

                    <div className="d-flex align-items-center gap-2">
                        <Button variant="outline-secondary" size="sm" className="rounded-pill px-3 shadow-xs" onClick={loadData}>
                            <i className="bi bi-arrow-clockwise me-1"></i> Làm mới
                        </Button>
                        <Button 
                            variant="primary" 
                            size="sm" 
                            className="rounded-pill px-4 fw-bold shadow-sm d-flex align-items-center gap-1.5" 
                            onClick={() => setShowCreateModal(true)}
                        >
                            <i className="bi bi-plus-circle-fill"></i>
                            <span>Đăng ký phương tiện mới</span>
                        </Button>
                    </div>
                </div>

                {/* Metric KPI Cards */}
                <Row className="g-3 mb-4">
                    <Col lg={3} sm={6}>
                        <Card className="border-0 shadow-sm rounded-4 p-3 bg-white metric-card primary-accent">
                            <div className="d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-secondary small fw-semibold">Tổng số phương tiện đăng ký</span>
                                    <h4 className="fw-bold text-primary mb-0 mt-1">{metrics.totalCount} xe</h4>
                                </div>
                                <div className="metric-icon rounded-circle bg-primary bg-opacity-10 text-primary p-3">
                                    <i className="bi bi-shield-check fs-4"></i>
                                </div>
                            </div>
                        </Card>
                    </Col>
                    <Col lg={3} sm={6}>
                        <Card className="border-0 shadow-sm rounded-4 p-3 bg-white metric-card warning-accent">
                            <div className="d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-secondary small fw-semibold">Số lượng Xe máy</span>
                                    <h4 className="fw-bold text-warning mb-0 mt-1">{metrics.motorCount} xe</h4>
                                </div>
                                <div className="metric-icon rounded-circle bg-warning bg-opacity-10 text-warning p-3">
                                    <i className="bi bi-bicycle fs-4"></i>
                                </div>
                            </div>
                        </Card>
                    </Col>
                    <Col lg={3} sm={6}>
                        <Card className="border-0 shadow-sm rounded-4 p-3 bg-white metric-card info-accent">
                            <div className="d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-secondary small fw-semibold">Số lượng Ô tô</span>
                                    <h4 className="fw-bold text-info mb-0 mt-1">{metrics.carCount} xe</h4>
                                </div>
                                <div className="metric-icon rounded-circle bg-info bg-opacity-10 text-info p-3">
                                    <i className="bi bi-car-front-fill fs-4"></i>
                                </div>
                            </div>
                        </Card>
                    </Col>
                    <Col lg={3} sm={6}>
                        <Card className="border-0 shadow-sm rounded-4 p-3 bg-white metric-card success-accent">
                            <div className="d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-secondary small fw-semibold">Xe đang đỗ trong bãi</span>
                                    <h4 className="fw-bold text-success mb-0 mt-1">{metrics.inStationCount} xe</h4>
                                </div>
                                <div className="metric-icon rounded-circle bg-success bg-opacity-10 text-success p-3">
                                    <i className="bi bi-p-square-fill fs-4"></i>
                                </div>
                            </div>
                        </Card>
                    </Col>
                </Row>

                {/* Filter Controls Bar */}
                <Card className="border-0 shadow-sm rounded-4 mb-4 p-3 bg-white">
                    <Row className="g-3 align-items-center">
                        <Col lg={5}>
                            <div className="position-relative">
                                <i className="bi bi-search position-absolute top-50 start-0 translate-middle-y ms-3 text-secondary"></i>
                                <Form.Control 
                                    type="text" 
                                    placeholder="Tìm theo Biển số xe (VD: 59T1-461.01), Tên chủ xe, Mã SV/GV..."
                                    value={searchQuery}
                                    onChange={(e) => {
                                        setSearchQuery(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    className="ps-5 rounded-3 border-light-subtle"
                                />
                            </div>
                        </Col>

                        <Col lg={3}>
                            <Form.Select 
                                value={typeFilter}
                                onChange={(e) => {
                                    setTypeFilter(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className="rounded-3 border-light-subtle fw-medium"
                            >
                                <option value="ALL">Tất cả loại phương tiện</option>
                                <option value="MOTOR">Xe máy (Motorcycle)</option>
                                <option value="CAR">Ô tô (Car)</option>
                            </Form.Select>
                        </Col>

                        <Col lg={2}>
                            <Form.Select 
                                value={stationFilter}
                                onChange={(e) => {
                                    setStationFilter(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className="rounded-3 border-light-subtle fw-medium"
                            >
                                <option value="ALL">Tất cả vị trí</option>
                                <option value="INSTATION">Đang trong bãi</option>
                                <option value="OUTSTATION">Đã ra ngoài</option>
                            </Form.Select>
                        </Col>

                        <Col lg={2} className="text-end">
                            <Button 
                                variant="light" 
                                className="border rounded-3 fw-semibold text-secondary w-100"
                                onClick={() => { 
                                    setSearchQuery(''); 
                                    setTypeFilter('ALL'); 
                                    setStationFilter('ALL');
                                    setCurrentPage(1);
                                }}
                            >
                                <i className="bi bi-arrow-counterclockwise me-1"></i> Xóa lọc
                            </Button>
                        </Col>
                    </Row>
                </Card>

                {/* Vehicles Table */}
                <Card className="border-0 shadow-sm rounded-4 p-4 bg-white">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                        <h5 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                            <i className="bi bi-card-checklist text-primary"></i>
                            Danh Sách Phương Tiện Cá Nhân ({filteredVehicles.length})
                        </h5>
                    </div>

                    {loading ? (
                        <div className="text-center py-5">
                            <Spinner animation="border" variant="primary" />
                            <p className="mt-2 text-muted">Đang nạp danh sách phương tiện...</p>
                        </div>
                    ) : filteredVehicles.length > 0 ? (
                        <>
                            <div className="table-responsive rounded-3 border bg-white">
                                <Table hover className="align-middle mb-0 small">
                                    <thead className="bg-light">
                                        <tr className="text-muted fw-semibold border-bottom">
                                            <th className="py-2.5 px-3 text-center" style={{ width: '50px' }}>STT</th>
                                            <th className="py-2.5 px-3 text-nowrap">Biển Số Xe</th>
                                            <th className="py-2.5 px-3 text-nowrap">Mã Thẻ RFID</th>
                                            <th className="py-2.5 px-3 text-nowrap">Chủ Sở Hữu & Mã SV/GV</th>
                                            <th className="py-2.5 px-3 text-nowrap">Loại Xe</th>
                                            <th className="py-2.5 px-3 text-nowrap">Hãng & Mẫu Xe</th>
                                            <th className="py-2.5 px-3 text-nowrap">Màu Sơn</th>
                                            <th className="py-2.5 px-3 text-nowrap">Kiểm Duyệt Cà-Vẹt</th>
                                            <th className="py-2.5 px-3 text-nowrap">Vị Trí Đỗ Bãi</th>
                                            <th className="py-2.5 px-3 text-nowrap">Trạng Thái</th>
                                            <th className="py-2.5 px-3 text-center text-nowrap">Thao Tác</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {paginatedVehicles.map((item, index) => (
                                            <tr key={`veh-${item.id || index}`} className="border-bottom">
                                                <td className="text-center text-muted fw-semibold">
                                                    {(currentPage - 1) * pageSize + index + 1}
                                                </td>
                                                <td>
                                                    <span className="badge bg-light text-dark font-monospace border px-2.5 py-1.5 fs-7 fw-bold shadow-xs">
                                                        {item.licensePlate}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className="badge bg-light text-secondary font-monospace border px-2 py-1">
                                                        <i className="bi bi-broadcast me-1 text-primary"></i>
                                                        {item.rfidCard || item.userCode}
                                                    </span>
                                                </td>
                                                <td>
                                                    <div className="fw-semibold text-dark">{item.ownerName}</div>
                                                    <span className="text-muted small font-monospace">{item.userCode}</span>
                                                </td>
                                                <td>
                                                    <Badge bg={isMotorbike(item.vehicleType) ? 'warning-subtle' : 'info-subtle'} className={isMotorbike(item.vehicleType) ? 'text-warning' : 'text-info'}>
                                                        <i className={`bi ${isMotorbike(item.vehicleType) ? 'bi-bicycle' : 'bi-car-front-fill'} me-1`}></i>
                                                        {isMotorbike(item.vehicleType) ? 'Xe máy' : 'Ô tô'}
                                                    </Badge>
                                                </td>
                                                <td className="small fw-semibold text-secondary">
                                                    {item.brand} {item.modelCode}
                                                </td>
                                                <td className="small text-muted">{item.color}</td>
                                                <td>
                                                    <Badge 
                                                        bg={(item.docStatus === 'APPROVED' || item.status === 'active') ? 'success-subtle' : 'warning-subtle'} 
                                                        className={`px-2.5 py-1 border rounded-pill ${(item.docStatus === 'APPROVED' || item.status === 'active') ? 'text-success border-success-subtle' : 'text-warning border-warning-subtle'}`}
                                                    >
                                                        <i className={`bi ${(item.docStatus === 'APPROVED' || item.status === 'active') ? 'bi-patch-check-fill' : 'bi-clock-history'} me-1`}></i>
                                                        {(item.docStatus === 'APPROVED' || item.status === 'active') ? 'Đã kiểm duyệt' : 'Chờ duyệt'}
                                                    </Badge>
                                                </td>
                                                <td>
                                                    {item.inStation ? (
                                                        <Badge bg="success-subtle" className="text-success border border-success-subtle px-2.5 py-1">
                                                            <i className="bi bi-geo-alt-fill me-1"></i> {item.inStationName || `Đang ở Khu ${item.inStation}`}
                                                        </Badge>
                                                    ) : (
                                                        <Badge bg="light" className="text-secondary border px-2 py-1">
                                                            Đã ra khỏi bãi
                                                        </Badge>
                                                    )}
                                                </td>
                                                <td>
                                                    <Badge bg={item.status === 'active' ? 'success' : 'secondary'} className="px-2 py-1">
                                                        {item.status === 'active' ? 'Đang hoạt động' : 'Đã vô hiệu hóa'}
                                                    </Badge>
                                                </td>
                                                <td className="text-center">
                                                    <div className="d-flex justify-content-center align-items-center gap-1.5 flex-nowrap">
                                                        <Button 
                                                            variant="outline-primary" 
                                                            size="sm" 
                                                            className="rounded-2 fw-semibold px-2 py-1 d-inline-flex align-items-center gap-1 shadow-xs"
                                                            onClick={() => handleOpenDetail(item)}
                                                            title="Xem chi tiết hồ sơ Cà-vẹt"
                                                        >
                                                            <i className="bi bi-file-text-fill"></i>
                                                            <span>Cà Vẹt</span>
                                                        </Button>

                                                        <Button 
                                                            variant="outline-secondary" 
                                                            size="sm" 
                                                            className="rounded-2 fw-semibold px-2 py-1 shadow-xs" 
                                                            onClick={() => handleOpenEdit(item)}
                                                            title="Chỉnh sửa thông số xe"
                                                        >
                                                            <i className="bi bi-pencil-square"></i>
                                                        </Button>

                                                        <Button
                                                            variant={item.status === 'active' ? 'outline-danger' : 'outline-success'}
                                                            size="sm"
                                                            className="rounded-2 fw-semibold px-2 py-1 shadow-xs"
                                                            disabled={isUpdatingStatus}
                                                            onClick={() => handleQuickToggleStatus(item)}
                                                            title={item.status === 'active' ? 'Tạm khóa phương tiện' : 'Kích hoạt phương tiện'}
                                                        >
                                                            <i className={`bi ${item.status === 'active' ? 'bi-slash-circle' : 'bi-check-circle'}`}></i>
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>

                            {/* Pagination Controls */}
                            <div className="d-flex justify-content-between align-items-center mt-3 pt-2 flex-wrap gap-2">
                                <div className="small text-muted">
                                    Đang xem <span className="fw-bold text-dark">{(currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, filteredVehicles.length)}</span> trong tổng số <span className="fw-bold text-dark">{filteredVehicles.length}</span> phương tiện
                                </div>
                                <div className="d-flex align-items-center gap-3">
                                    <div className="d-flex align-items-center gap-1.5 small text-muted">
                                        <span>Dòng/trang:</span>
                                        <Form.Select 
                                            size="sm" 
                                            value={pageSize} 
                                            onChange={(e) => {
                                                setPageSize(Number(e.target.value));
                                                setCurrentPage(1);
                                            }}
                                            className="py-0 px-2 rounded-2 border-secondary-subtle"
                                            style={{ width: '68px', height: '30px' }}
                                        >
                                            <option value={5}>5</option>
                                            <option value={10}>10</option>
                                            <option value={20}>20</option>
                                            <option value={50}>50</option>
                                        </Form.Select>
                                    </div>

                                    {totalPages > 1 && (
                                        <Pagination size="sm" className="mb-0 shadow-xs">
                                            <Pagination.First 
                                                disabled={currentPage === 1} 
                                                onClick={() => setCurrentPage(1)} 
                                            />
                                            <Pagination.Prev 
                                                disabled={currentPage === 1} 
                                                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} 
                                            />
                                            {[...Array(totalPages)].map((_, idx) => {
                                                const pageNum = idx + 1;
                                                if (pageNum === 1 || pageNum === totalPages || (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)) {
                                                    return (
                                                        <Pagination.Item
                                                            key={pageNum}
                                                            active={pageNum === currentPage}
                                                            onClick={() => setCurrentPage(pageNum)}
                                                        >
                                                            {pageNum}
                                                        </Pagination.Item>
                                                    );
                                                }
                                                if (pageNum === currentPage - 2 || pageNum === currentPage + 2) {
                                                    return <Pagination.Ellipsis key={pageNum} disabled />;
                                                }
                                                return null;
                                            })}
                                            <Pagination.Next 
                                                disabled={currentPage === totalPages} 
                                                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} 
                                            />
                                            <Pagination.Last 
                                                disabled={currentPage === totalPages} 
                                                onClick={() => setCurrentPage(totalPages)} 
                                            />
                                        </Pagination>
                                    )}
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="text-center py-5 text-muted">
                            <i className="bi bi-inbox fs-1 d-block mb-2 text-secondary"></i>
                            Không có phương tiện nào thỏa mãn từ khóa tìm kiếm
                        </div>
                    )}
                </Card>

                {/* Detail Vehicle Modal */}
                <Modal show={showDetailModal} onHide={() => setShowDetailModal(false)} size="lg" centered className="rounded-4">
                    <Modal.Header closeButton className="border-0 pb-0">
                        <Modal.Title className="fw-bold text-primary d-flex align-items-center gap-2">
                            <i className="bi bi-card-text fs-3"></i>
                            Hồ Sơ Đăng Ký Phương Tiện
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body className="pt-3">
                        {selectedVehicle && (
                            <>
                                <div className="bg-light p-3 rounded-3 mb-4 d-flex justify-content-between align-items-center flex-wrap gap-2 border">
                                    <div>
                                        <span className="small text-muted d-block">Biển Số Đăng Ký</span>
                                        <span className="badge bg-light text-dark font-monospace border px-3 py-2 fs-5 fw-bold shadow-xs mt-1">
                                            {selectedVehicle.licensePlate}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="small text-muted d-block">Mã Thẻ RFID Liên Kết</span>
                                        <span className="badge bg-light text-secondary font-monospace border px-2.5 py-1.5 fs-6 mt-1">
                                            <i className="bi bi-broadcast text-primary me-1"></i>
                                            {selectedVehicle.rfidCard || selectedVehicle.userCode}
                                        </span>
                                    </div>
                                    <div className="text-end">
                                        <span className="small text-muted d-block">Chủ Sở Hữu</span>
                                        <h5 className="fw-semibold mb-0 text-dark">{selectedVehicle.ownerName} ({selectedVehicle.userCode})</h5>
                                    </div>
                                </div>

                                <Row className="g-3 mb-4">
                                    <Col md={6}>
                                        <div className="p-3 bg-light rounded-3 border">
                                            <h6 className="fw-bold text-dark border-bottom pb-2 mb-3">Thông Số Kỹ Thuật XE</h6>
                                            <div className="d-flex justify-content-between mb-2">
                                                <span className="text-secondary small">Loại phương tiện:</span>
                                                <span className="fw-semibold">{isMotorbike(selectedVehicle.vehicleType) ? 'Xe máy' : 'Ô tô'}</span>
                                            </div>
                                            <div className="d-flex justify-content-between mb-2">
                                                <span className="text-secondary small">Nhãn hiệu / Model:</span>
                                                <span className="fw-semibold">{selectedVehicle.brand} {selectedVehicle.modelCode}</span>
                                            </div>
                                            <div className="d-flex justify-content-between mb-2">
                                                <span className="text-secondary small">Màu sơn xe:</span>
                                                <span className="fw-semibold">{selectedVehicle.color}</span>
                                            </div>
                                            <div className="d-flex justify-content-between mb-2">
                                                <span className="text-secondary small">Dung tích xylanh:</span>
                                                <span className="fw-semibold">{selectedVehicle.capacity} cc</span>
                                            </div>
                                            <div className="d-flex justify-content-between mb-2">
                                                <span className="text-secondary small">Số khung (Chassis):</span>
                                                <span className="font-monospace fw-semibold">{selectedVehicle.chassisNumber}</span>
                                            </div>
                                            <div className="d-flex justify-content-between">
                                                <span className="text-secondary small">Số máy (Engine):</span>
                                                <span className="font-monospace fw-semibold">{selectedVehicle.engineNumber}</span>
                                            </div>
                                        </div>
                                    </Col>

                                    <Col md={6}>
                                        <div className="p-3 bg-light rounded-3 border h-100">
                                            <h6 className="fw-bold text-dark border-bottom pb-2 mb-3">Thông Tin Giấy Chứng Nhận</h6>
                                            <div className="d-flex justify-content-between mb-2">
                                                <span className="text-secondary small">Cơ quan cấp giấy:</span>
                                                <span className="fw-semibold">{selectedVehicle.issuingAuthority}</span>
                                            </div>
                                            <div className="d-flex justify-content-between mb-2">
                                                <span className="text-secondary small">Ngày đăng ký lần đầu:</span>
                                                <span className="fw-semibold">{formatDate(selectedVehicle.firstRegistrationDate)}</span>
                                            </div>
                                            <div className="d-flex justify-content-between mb-2">
                                                <span className="text-secondary small">Ngày cấp giấy tờ:</span>
                                                <span className="fw-semibold">{formatDate(selectedVehicle.issuedDate)}</span>
                                            </div>
                                            <div className="d-flex justify-content-between mb-2">
                                                <span className="text-secondary small">Địa chỉ đăng ký:</span>
                                                <span className="fw-semibold">{selectedVehicle.address}</span>
                                            </div>
                                            <div className="d-flex justify-content-between">
                                                <span className="text-secondary small">Trạng thái hồ sơ:</span>
                                                <Badge bg={selectedVehicle.status === 'active' ? 'success' : 'secondary'}>
                                                    {selectedVehicle.status === 'active' ? 'Đã duyệt kích hoạt' : 'Chờ duyệt'}
                                                </Badge>
                                            </div>
                                        </div>
                                    </Col>
                                </Row>

                                {/* Registration Certificate Images */}
                                <div className="mb-3">
                                    <h6 className="fw-bold text-dark mb-2">Hình Ảnh Giấy Cà Vẹt & Biển Số Xe</h6>
                                    <div className="row g-3">
                                        <div className="col-md-4">
                                            <div className="border rounded-3 p-2 text-center bg-light">
                                                <span className="small text-secondary fw-semibold d-block mb-1">Mặt Trước Cà-Vẹt</span>
                                                <img 
                                                    src={selectedVehicle.url?.[0] ? getImageUrl(selectedVehicle.url[0]) : `https://placehold.co/400x250/2563eb/ffffff?text=CA+VET+MAT+TRUOC`} 
                                                    alt="Mặt trước Cà Vẹt" 
                                                    className="rounded-2 shadow-xs img-fluid"
                                                    style={{ maxHeight: '140px', objectFit: 'cover', width: '100%' }}
                                                />
                                            </div>
                                        </div>
                                        <div className="col-md-4">
                                            <div className="border rounded-3 p-2 text-center bg-light">
                                                <span className="small text-secondary fw-semibold d-block mb-1">Mặt Sau Cà-Vẹt</span>
                                                <img 
                                                    src={selectedVehicle.url?.[1] ? getImageUrl(selectedVehicle.url[1]) : `https://placehold.co/400x250/1e293b/ffffff?text=CA+VET+MAT+SAU`} 
                                                    alt="Mặt sau Cà Vẹt" 
                                                    className="rounded-2 shadow-xs img-fluid"
                                                    style={{ maxHeight: '140px', objectFit: 'cover', width: '100%' }}
                                                />
                                            </div>
                                        </div>
                                        <div className="col-md-4">
                                            <div className="border rounded-3 p-2 text-center bg-light">
                                                <span className="small text-secondary fw-semibold d-block mb-1">Ảnh Biển Số Thực Tế</span>
                                                <img 
                                                    src={selectedVehicle.url?.[2] ? getImageUrl(selectedVehicle.url[2]) : `https://placehold.co/400x250/047857/ffffff?text=BIEN+SO+XE`} 
                                                    alt="Biển số thực tế" 
                                                    className="rounded-2 shadow-xs img-fluid"
                                                    style={{ maxHeight: '140px', objectFit: 'cover', width: '100%' }}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="border-0 pt-0 d-flex justify-content-between">
                        <Button variant="light" className="rounded-3 px-4 fw-semibold" onClick={() => setShowDetailModal(false)}>
                            Đóng
                        </Button>
                        {selectedVehicle && (
                            selectedVehicle.status === 'active' ? (
                                <Button 
                                    variant="outline-danger" 
                                    className="rounded-3 px-4 fw-bold"
                                    disabled={isUpdatingStatus}
                                    onClick={() => handleToggleStatus('inactive')}
                                >
                                    {isUpdatingStatus ? <Spinner animation="border" size="sm" /> : 'Tạm Khóa Phương Tiện'}
                                </Button>
                            ) : (
                                <Button 
                                    variant="success" 
                                    className="rounded-3 px-4 fw-bold shadow-sm"
                                    disabled={isUpdatingStatus}
                                    onClick={() => handleToggleStatus('active')}
                                >
                                    {isUpdatingStatus ? <Spinner animation="border" size="sm" /> : 'Phê Duyệt Phương Tiện'}
                                </Button>
                            )
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Edit Vehicle Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered className="rounded-4">
                    <Modal.Header closeButton>
                        <Modal.Title className="fw-bold text-dark d-flex align-items-center gap-2">
                            <i className="bi bi-pencil-square text-primary"></i>
                            Sửa Thông Tin Phương Tiện
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row className="g-3">
                            {[
                                ['licensePlate', 'Biển số xe'],
                                ['ownerName', 'Tên chủ xe'], ['brand', 'Nhãn hiệu'],
                                ['modelCode', 'Mẫu xe'], ['color', 'Màu sơn'],
                                ['capacity', 'Dung tích (cc)'], ['engineNumber', 'Số máy'],
                                ['chassisNumber', 'Số khung'], ['issuingAuthority', 'Cơ quan cấp']
                            ].map(([field, label]) => (
                                <Col md={6} key={field}>
                                    <Form.Label className="fw-semibold small">{label}</Form.Label>
                                    <Form.Control
                                        type={field === 'capacity' ? 'number' : 'text'}
                                        value={editData[field] ?? ''}
                                        onChange={(e) => setEditData(prev => ({
                                            ...prev,
                                            [field]: field === 'capacity' ? Number(e.target.value) : e.target.value
                                        }))}
                                        className="rounded-3"
                                    />
                                </Col>
                            ))}
                            <Col md={12}>
                                <Form.Label className="fw-semibold small">Địa chỉ đăng ký</Form.Label>
                                <Form.Control 
                                    value={editData.address ?? ''} 
                                    onChange={(e) => setEditData(prev => ({ ...prev, address: e.target.value }))} 
                                    className="rounded-3"
                                />
                            </Col>
                            <Col md={6}>
                                <Form.Label className="fw-semibold small">Ngày đăng ký lần đầu</Form.Label>
                                <Form.Control 
                                    type="date" 
                                    value={editData.firstRegistrationDate ? String(editData.firstRegistrationDate).slice(0, 10) : ''} 
                                    onChange={(e) => setEditData(prev => ({ ...prev, firstRegistrationDate: e.target.value }))} 
                                    className="rounded-3"
                                />
                            </Col>
                            <Col md={6}>
                                <Form.Label className="fw-semibold small">Ngày cấp giấy tờ</Form.Label>
                                <Form.Control 
                                    type="date" 
                                    value={editData.issuedDate ? String(editData.issuedDate).slice(0, 10) : ''} 
                                    onChange={(e) => setEditData(prev => ({ ...prev, issuedDate: e.target.value }))} 
                                    className="rounded-3"
                                />
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer className="border-0 pt-0">
                        <Button variant="light" className="rounded-3 px-4 fw-semibold" onClick={() => setShowEditModal(false)}>
                            Hủy bỏ
                        </Button>
                        <Button variant="primary" className="rounded-3 px-4 fw-bold shadow-sm" disabled={isSaving} onClick={handleSaveVehicle}>
                            {isSaving ? <Spinner animation="border" size="sm" /> : 'Lưu Thay Đổi'}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Create Vehicle Modal */}
                <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg" centered className="rounded-4">
                    <Form onSubmit={handleCreateVehicle}>
                        <Modal.Header closeButton>
                            <Modal.Title className="fw-bold text-dark d-flex align-items-center gap-2">
                                <i className="bi bi-plus-circle-fill text-primary"></i>
                                Đăng Ký Phương Tiện Mới Tại Quầy
                            </Modal.Title>
                        </Modal.Header>
                        <Modal.Body>
                            <div className="alert alert-info py-2 px-3 small rounded-3 mb-3 d-flex align-items-center gap-2">
                                <i className="bi bi-info-circle-fill fs-5"></i>
                                <div>Hỗ trợ đăng ký phương tiện cá nhân trực tiếp cho sinh viên, giảng viên chưa khai báo qua App.</div>
                            </div>

                            <Row className="g-3">
                                <Col md={6}>
                                    <Form.Label className="fw-semibold small">Mã Sinh Viên / Giảng Viên <span className="text-danger">*</span></Form.Label>
                                    <Form.Control 
                                        type="text" 
                                        placeholder="VD: 20000001, F464DE00..."
                                        value={createFormData.userCode}
                                        onChange={(e) => setCreateFormData({ ...createFormData, userCode: e.target.value })}
                                        required
                                        className="rounded-3 font-monospace"
                                    />
                                </Col>
                                <Col md={6}>
                                    <Form.Label className="fw-semibold small">Họ và Tên Chủ Xe</Form.Label>
                                    <Form.Control 
                                        type="text" 
                                        placeholder="VD: Nguyễn Văn A..."
                                        value={createFormData.ownerName}
                                        onChange={(e) => setCreateFormData({ ...createFormData, ownerName: e.target.value })}
                                        className="rounded-3"
                                    />
                                </Col>
                                <Col md={6}>
                                    <Form.Label className="fw-semibold small">Biển Số Xe <span className="text-danger">*</span></Form.Label>
                                    <Form.Control 
                                        type="text" 
                                        placeholder="VD: 59T1-461.01 hoặc 51F-069.48..."
                                        value={createFormData.licensePlate}
                                        onChange={(e) => setCreateFormData({ ...createFormData, licensePlate: e.target.value })}
                                        required
                                        className="rounded-3 font-monospace"
                                    />
                                </Col>
                                <Col md={6}>
                                    <Form.Label className="fw-semibold small">Loại Phương Tiện</Form.Label>
                                    <Form.Select 
                                        value={createFormData.vehicleType}
                                        onChange={(e) => setCreateFormData({ ...createFormData, vehicleType: e.target.value })}
                                        className="rounded-3"
                                    >
                                        <option value="Xe máy">Xe máy (Motorcycle)</option>
                                        <option value="Ô tô">Ô tô (Car)</option>
                                    </Form.Select>
                                </Col>
                                <Col md={4}>
                                    <Form.Label className="fw-semibold small">Hãng Xe</Form.Label>
                                    <Form.Control 
                                        type="text" 
                                        placeholder="VD: Honda, Yamaha, Toyota..."
                                        value={createFormData.brand}
                                        onChange={(e) => setCreateFormData({ ...createFormData, brand: e.target.value })}
                                        className="rounded-3"
                                    />
                                </Col>
                                <Col md={4}>
                                    <Form.Label className="fw-semibold small">Mẫu / Dòng Xe</Form.Label>
                                    <Form.Control 
                                        type="text" 
                                        placeholder="VD: Vision, SH, Camry..."
                                        value={createFormData.modelCode}
                                        onChange={(e) => setCreateFormData({ ...createFormData, modelCode: e.target.value })}
                                        className="rounded-3"
                                    />
                                </Col>
                                <Col md={4}>
                                    <Form.Label className="fw-semibold small">Màu Sơn</Form.Label>
                                    <Form.Control 
                                        type="text" 
                                        placeholder="VD: Trắng, Đen, Đỏ..."
                                        value={createFormData.color}
                                        onChange={(e) => setCreateFormData({ ...createFormData, color: e.target.value })}
                                        className="rounded-3"
                                    />
                                </Col>
                                <Col md={4}>
                                    <Form.Label className="fw-semibold small">Dung Tích (cc)</Form.Label>
                                    <Form.Control 
                                        type="number" 
                                        value={createFormData.capacity}
                                        onChange={(e) => setCreateFormData({ ...createFormData, capacity: Number(e.target.value) })}
                                        className="rounded-3"
                                    />
                                </Col>
                                <Col md={4}>
                                    <Form.Label className="fw-semibold small">Số Máy (Engine No.)</Form.Label>
                                    <Form.Control 
                                        type="text" 
                                        placeholder="VD: ENG-123456"
                                        value={createFormData.engineNumber}
                                        onChange={(e) => setCreateFormData({ ...createFormData, engineNumber: e.target.value })}
                                        className="rounded-3 font-monospace"
                                    />
                                </Col>
                                <Col md={4}>
                                    <Form.Label className="fw-semibold small">Số Khung (Chassis No.)</Form.Label>
                                    <Form.Control 
                                        type="text" 
                                        placeholder="VD: CHS-987654"
                                        value={createFormData.chassisNumber}
                                        onChange={(e) => setCreateFormData({ ...createFormData, chassisNumber: e.target.value })}
                                        className="rounded-3 font-monospace"
                                    />
                                </Col>
                                <Col md={6}>
                                    <Form.Label className="fw-semibold small">Cơ Quan Cấp Giấy</Form.Label>
                                    <Form.Control 
                                        type="text" 
                                        value={createFormData.issuingAuthority}
                                        onChange={(e) => setCreateFormData({ ...createFormData, issuingAuthority: e.target.value })}
                                        className="rounded-3"
                                    />
                                </Col>
                                <Col md={6}>
                                    <Form.Label className="fw-semibold small">Địa Chỉ Đăng Ký</Form.Label>
                                    <Form.Control 
                                        type="text" 
                                        value={createFormData.address}
                                        onChange={(e) => setCreateFormData({ ...createFormData, address: e.target.value })}
                                        className="rounded-3"
                                    />
                                </Col>
                            </Row>
                        </Modal.Body>
                        <Modal.Footer className="border-0 pt-0">
                            <Button variant="light" className="rounded-3 px-4 fw-semibold" onClick={() => setShowCreateModal(false)}>
                                Hủy Bỏ
                            </Button>
                            <Button variant="primary" type="submit" className="rounded-3 px-4 fw-bold shadow-sm" disabled={isCreating}>
                                {isCreating ? <Spinner animation="border" size="sm" /> : 'Xác Nhận Đăng Ký'}
                            </Button>
                        </Modal.Footer>
                    </Form>
                </Modal>
            </Container>
        </div>
    );
};

export default AdminVehicles;
