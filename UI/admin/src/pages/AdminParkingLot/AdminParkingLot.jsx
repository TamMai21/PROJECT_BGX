import React, { useState, useEffect, useMemo } from 'react';
import { Container, Row, Col, Card, Badge, ProgressBar, Button, Form, Modal, Table, Spinner, Dropdown, Pagination } from 'react-bootstrap';
import { 
    fetchAllParkingLot, 
    createParkingLot, 
    updateParkingLot, 
    deleteParkingLot, 
    fetchParkingLotVehicles 
} from '../../services/adminService';
import { toast } from 'react-toastify';
import { Helmet } from 'react-helmet-async';
import './AdminParkingLot.css';

const AdminParkingLot = () => {
    const [parkingLots, setParkingLots] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [typeFilter, setTypeFilter] = useState('ALL');

    // Modal Create / Edit State
    const [showModal, setShowModal] = useState(false);
    const [selectedLot, setSelectedLot] = useState(null);
    const [formData, setFormData] = useState({
        code: '',
        name: '',
        capacity: 500,
        vehicleType: 'ALL',
        status: 'OPEN',
        description: ''
    });
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Modal Live Vehicles State
    const [showVehiclesModal, setShowVehiclesModal] = useState(false);
    const [currentLotForVehicles, setCurrentLotForVehicles] = useState(null);
    const [vehiclesList, setVehiclesList] = useState([]);
    const [vehiclesLoading, setVehiclesLoading] = useState(false);
    const [vehicleSearch, setVehicleSearch] = useState('');
    const [vehicleTypeFilter, setVehicleTypeFilter] = useState('ALL');
    const [vehiclePage, setVehiclePage] = useState(1);
    const [vehiclePageSize, setVehiclePageSize] = useState(10);

    const loadParkingLots = async () => {
        setLoading(true);
        try {
            const res = await fetchAllParkingLot();
            const lotsData = res?.data?.DT || res?.DT || (Array.isArray(res?.data) ? res.data : []);
            if (Array.isArray(lotsData)) {
                setParkingLots(lotsData);
            } else {
                setParkingLots([]);
            }
        } catch (error) {
            console.error('Error fetching parking lots:', error);
            toast.error('Không thể tải danh sách bãi giữ xe');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadParkingLots();
    }, []);

    // Filter Logic
    const filteredLots = useMemo(() => {
        const q = searchTerm.toLowerCase().trim();
        return parkingLots.filter(lot => {
            const matchSearch = !q ||
                (lot.code || '').toLowerCase().includes(q) ||
                (lot.name || '').toLowerCase().includes(q) ||
                (lot.parkingLotName || '').toLowerCase().includes(q) ||
                (lot.description || '').toLowerCase().includes(q) ||
                (lot.location || '').toLowerCase().includes(q);

            const lotStatus = (lot.status || 'OPEN').toUpperCase();
            const matchStatus = statusFilter === 'ALL' || lotStatus === statusFilter;

            const lotType = (lot.vehicleType || 'ALL').toUpperCase();
            const matchType = typeFilter === 'ALL' || lotType === typeFilter;

            return matchSearch && matchStatus && matchType;
        });
    }, [parkingLots, searchTerm, statusFilter, typeFilter]);

    // KPI Metrics calculation
    const metrics = useMemo(() => {
        const totalLots = parkingLots.length;
        const totalCapacity = parkingLots.reduce((acc, curr) => acc + parseInt(curr.capacity || curr.totalSpot || 0, 10), 0);
        const totalOccupied = parkingLots.reduce((acc, curr) => acc + parseInt(curr.currentVehicles || curr.occupiedSpot || 0, 10), 0);
        const availableSlots = Math.max(0, totalCapacity - totalOccupied);
        const overallRate = totalCapacity > 0 ? Math.round((totalOccupied / totalCapacity) * 100) : 0;

        return { totalLots, totalCapacity, totalOccupied, availableSlots, overallRate };
    }, [parkingLots]);

    // Open Modal for Create or Edit
    const handleOpenModal = (lot = null) => {
        if (lot) {
            setSelectedLot(lot);
            setFormData({
                _id: lot._id || lot.id,
                id: lot.id || lot.parkingLotId,
                code: lot.code || lot.parkingLotName || '',
                name: lot.name || '',
                capacity: lot.capacity || lot.totalSpot || 500,
                vehicleType: lot.vehicleType || 'ALL',
                status: (lot.status || 'OPEN').toUpperCase(),
                description: lot.description || lot.location || ''
            });
        } else {
            setSelectedLot(null);
            setFormData({
                code: '',
                name: '',
                capacity: 500,
                vehicleType: 'ALL',
                status: 'OPEN',
                description: ''
            });
        }
        setShowModal(true);
    };

    // Save Parking Lot (Create / Update)
    const handleSaveLot = async (e) => {
        e.preventDefault();
        if (!formData.code || !formData.capacity) {
            toast.warning('Vui lòng nhập đầy đủ Mã khu bãi và Sức chứa tối đa');
            return;
        }

        setIsSubmitting(true);
        try {
            let res;
            if (selectedLot) {
                res = await updateParkingLot({
                    ...formData,
                    id: selectedLot._id || selectedLot.id || selectedLot.parkingLotId
                });
            } else {
                res = await createParkingLot(formData);
            }

            const isSuccess = res && (res.EC === 1 || res.ok || res.data?.EC === 1 || res.data?.ok);
            if (isSuccess) {
                toast.success(res.EM || res.data?.EM || (selectedLot ? 'Cập nhật bãi xe thành công!' : 'Tạo mới bãi xe thành công!'));
                setShowModal(false);
                loadParkingLots();
            } else {
                toast.error(res?.EM || res?.data?.EM || res?.message || 'Không thể lưu thông tin bãi xe');
            }
        } catch (error) {
            console.error('Error saving parking lot:', error);
            toast.error('Lỗi khi gửi dữ liệu bãi xe');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Quick Status Toggle
    const handleQuickStatusChange = async (lot, newStatus) => {
        try {
            const res = await updateParkingLot({
                id: lot._id || lot.id || lot.parkingLotId,
                code: lot.code,
                status: newStatus
            });
            const isSuccess = res && (res.EC === 1 || res.ok || res.data?.EC === 1 || res.data?.ok);
            if (isSuccess) {
                toast.success(`Đã chuyển trạng thái bãi ${lot.code} sang ${newStatus}`);
                loadParkingLots();
            } else {
                toast.error(res?.EM || res?.data?.EM || 'Không thể đổi trạng thái');
            }
        } catch (error) {
            console.error('Error changing lot status:', error);
            toast.error('Lỗi khi đổi trạng thái');
        }
    };

    // Delete Parking Lot
    const handleDeleteLot = async (lot) => {
        const confirmMsg = `Bạn có chắc chắn muốn XÓA khu bãi xe "${lot.name || lot.code}" không?`;
        if (window.confirm(confirmMsg)) {
            try {
                const targetId = lot._id || lot.id || lot.code;
                const res = await deleteParkingLot(targetId);
                const isSuccess = res && (res.EC === 1 || res.ok || res.data?.EC === 1 || res.data?.ok);
                if (isSuccess) {
                    toast.success(res.EM || res.data?.EM || `Đã xóa khu bãi xe ${lot.code}`);
                    loadParkingLots();
                } else {
                    toast.error(res?.EM || res?.data?.EM || 'Không thể xóa bãi giữ xe');
                }
            } catch (error) {
                console.error('Error deleting parking lot:', error);
                toast.error('Lỗi khi xóa bãi giữ xe');
            }
        }
    };

    // Open Live Vehicles Modal
    const handleOpenLiveVehicles = async (lot) => {
        setCurrentLotForVehicles(lot);
        setShowVehiclesModal(true);
        setVehiclesLoading(true);
        setVehicleSearch('');
        setVehicleTypeFilter('ALL');
        setVehiclePage(1);
        setVehiclePageSize(10);
        try {
            const res = await fetchParkingLotVehicles(lot.code);
            const vehicles = Array.isArray(res?.DT) 
                ? res.DT 
                : (Array.isArray(res?.data?.DT) 
                    ? res.data.DT 
                    : (Array.isArray(res?.data) ? res.data : []));
            setVehiclesList(vehicles);
        } catch (error) {
            console.error('Error fetching lot vehicles:', error);
            toast.error('Không thể lấy danh sách xe trong bãi');
            setVehiclesList([]);
        } finally {
            setVehiclesLoading(false);
        }
    };

    // Filter vehicles in modal
    const filteredVehicles = useMemo(() => {
        const q = vehicleSearch.toLowerCase().trim();
        return vehiclesList.filter(v => {
            const matchesSearch = !q || 
                (v.licensePlate || '').toLowerCase().includes(q) ||
                (v.ownerName || '').toLowerCase().includes(q) ||
                (v.userCode || '').toLowerCase().includes(q) ||
                (v.rfidCard || '').toLowerCase().includes(q);

            const matchesType = vehicleTypeFilter === 'ALL' || 
                (vehicleTypeFilter === 'MOTORCYCLE' && v.vehicleType === 'Xe máy') ||
                (vehicleTypeFilter === 'CAR' && v.vehicleType === 'Ô tô');

            return matchesSearch && matchesType;
        });
    }, [vehiclesList, vehicleSearch, vehicleTypeFilter]);

    const bikeCount = useMemo(() => vehiclesList.filter(v => v.vehicleType === 'Xe máy').length, [vehiclesList]);
    const carCount = useMemo(() => vehiclesList.filter(v => v.vehicleType === 'Ô tô').length, [vehiclesList]);

    // Pagination calculations
    const totalPages = Math.ceil(filteredVehicles.length / vehiclePageSize) || 1;
    const paginatedVehicles = useMemo(() => {
        const start = (vehiclePage - 1) * vehiclePageSize;
        return filteredVehicles.slice(start, start + vehiclePageSize);
    }, [filteredVehicles, vehiclePage, vehiclePageSize]);

    const getStatusBadge = (status, rate) => {
        const st = (status || 'OPEN').toUpperCase();
        if (st === 'CLOSED') {
            return <Badge bg="secondary" className="px-3 py-1.5 rounded-pill"><i className="bi bi-lock-fill me-1"></i>Tạm đóng</Badge>;
        }
        if (st === 'MAINTENANCE') {
            return <Badge bg="danger-subtle" className="text-danger border border-danger-subtle px-3 py-1.5 rounded-pill"><i className="bi bi-tools me-1"></i>Bảo trì</Badge>;
        }
        if (st === 'FULL' || rate >= 95) {
            return <Badge bg="danger" className="px-3 py-1.5 rounded-pill"><i className="bi bi-exclamation-octagon-fill me-1"></i>Đầy chỗ</Badge>;
        }
        return <Badge bg="success-subtle" className="text-success border border-success-subtle px-3 py-1.5 rounded-pill"><i className="bi bi-check-circle-fill me-1"></i>Đang mở</Badge>;
    };

    const getVehicleTypeBadge = (type) => {
        const t = (type || 'ALL').toUpperCase();
        if (t === 'MOTORCYCLE' || t === 'XE MÁY') {
            return <Badge bg="info-subtle" className="text-info border border-info-subtle px-2 py-1"><i className="bi bi-bicycle me-1"></i>Xe máy</Badge>;
        }
        if (t === 'CAR' || t === 'Ô TÔ') {
            return <Badge bg="primary-subtle" className="text-primary border border-primary-subtle px-2 py-1"><i className="bi bi-car-front me-1"></i>Ô tô</Badge>;
        }
        return <Badge bg="secondary-subtle" className="text-dark border px-2 py-1"><i className="bi bi-grid-fill me-1"></i>Hỗn hợp</Badge>;
    };

    return (
        <div className="admin-parking-page py-4">
            <Helmet>
                <title>Quản lý khu vực bãi giữ xe - IUH Parking Admin</title>
            </Helmet>

            <Container fluid className="px-4">
                {/* Header */}
                <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
                    <div>
                        <h3 className="fw-extrabold text-dark mb-1 d-flex align-items-center gap-2">
                            <i className="bi bi-p-square-fill text-primary fs-3"></i>
                            Quản Lý Khu Vực Bãi Giữ Xe
                        </h3>
                        <p className="text-secondary small mb-0">
                            Giám sát trạng thái hoạt động, sức chứa, tỷ lệ lấp đầy & xe đang đỗ trực tiếp tại các bãi xe
                        </p>
                    </div>

                    <div className="d-flex align-items-center gap-2">
                        <Button variant="outline-secondary" size="sm" className="rounded-pill px-3 shadow-xs" onClick={loadParkingLots}>
                            <i className="bi bi-arrow-clockwise me-1"></i> Làm mới
                        </Button>
                        <Button variant="primary" size="sm" className="rounded-pill px-4 fw-bold shadow-sm" onClick={() => handleOpenModal(null)}>
                            <i className="bi bi-plus-circle-fill me-1"></i> Thêm bãi xe mới
                        </Button>
                    </div>
                </div>

                {/* KPI Overview Cards */}
                <Row className="g-3 mb-4">
                    <Col lg={3} sm={6}>
                        <Card className="border-0 shadow-sm rounded-4 bg-white p-2">
                            <Card.Body className="p-3 d-flex justify-content-between align-items-center">
                                <div>
                                    <span className="text-secondary small fw-semibold d-block mb-1">TỔNG KHU BÃI XE</span>
                                    <h3 className="fw-extrabold text-dark mb-0">{metrics.totalLots} <span className="fs-6 fw-normal text-muted">bãi</span></h3>
                                </div>
                                <div className="p-3 bg-primary bg-opacity-10 text-primary rounded-4 fs-3">
                                    <i className="bi bi-building"></i>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>

                    <Col lg={3} sm={6}>
                        <Card className="border-0 shadow-sm rounded-4 bg-white p-2">
                            <Card.Body className="p-3 d-flex justify-content-between align-items-center">
                                <div>
                                    <span className="text-secondary small fw-semibold d-block mb-1">TỔNG SỨC CHỨA</span>
                                    <h3 className="fw-extrabold text-primary mb-0">{metrics.totalCapacity.toLocaleString('vi-VN')} <span className="fs-6 fw-normal text-muted">chỗ</span></h3>
                                </div>
                                <div className="p-3 bg-success bg-opacity-10 text-success rounded-4 fs-3">
                                    <i className="bi bi-pie-chart-fill"></i>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>

                    <Col lg={3} sm={6}>
                        <Card className="border-0 shadow-sm rounded-4 bg-white p-2">
                            <Card.Body className="p-3 d-flex justify-content-between align-items-center">
                                <div>
                                    <span className="text-secondary small fw-semibold d-block mb-1">XE ĐANG ĐỖ</span>
                                    <h3 className="fw-extrabold text-warning mb-0">{metrics.totalOccupied.toLocaleString('vi-VN')} <span className="fs-6 fw-normal text-muted">xe ({metrics.overallRate}%)</span></h3>
                                </div>
                                <div className="p-3 bg-warning bg-opacity-10 text-warning rounded-4 fs-3">
                                    <i className="bi bi-car-front-fill"></i>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>

                    <Col lg={3} sm={6}>
                        <Card className="border-0 shadow-sm rounded-4 bg-white p-2">
                            <Card.Body className="p-3 d-flex justify-content-between align-items-center">
                                <div>
                                    <span className="text-secondary small fw-semibold d-block mb-1">VỊ TRÍ CÒN TRỐNG</span>
                                    <h3 className="fw-extrabold text-success mb-0">{metrics.availableSlots.toLocaleString('vi-VN')} <span className="fs-6 fw-normal text-muted">vị trí</span></h3>
                                </div>
                                <div className="p-3 bg-info bg-opacity-10 text-info rounded-4 fs-3">
                                    <i className="bi bi-check-circle-fill"></i>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>

                {/* Filter & Search Bar */}
                <Card className="border-0 shadow-sm rounded-4 bg-white mb-4 p-3">
                    <Row className="g-3 align-items-center">
                        <Col lg={5} md={6}>
                            <div className="position-relative">
                                <i className="bi bi-search position-absolute top-50 start-0 translate-middle-y ms-3 text-secondary"></i>
                                <Form.Control
                                    type="text"
                                    placeholder="Tìm kiếm theo mã bãi (VD: VL, BR), tên bãi hoặc vị trí..."
                                    className="ps-5 rounded-3 border-light-subtle"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </Col>

                        <Col lg={3} md={3}>
                            <Form.Select 
                                value={statusFilter} 
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="rounded-3 border-light-subtle fw-medium"
                            >
                                <option value="ALL">Tất cả trạng thái hoạt động</option>
                                <option value="OPEN">Đang mở (OPEN)</option>
                                <option value="FULL">Đầy chỗ (FULL)</option>
                                <option value="CLOSED">Tạm đóng (CLOSED)</option>
                                <option value="MAINTENANCE">Đang bảo trì (MAINTENANCE)</option>
                            </Form.Select>
                        </Col>

                        <Col lg={2} md={3}>
                            <Form.Select 
                                value={typeFilter} 
                                onChange={(e) => setTypeFilter(e.target.value)}
                                className="rounded-3 border-light-subtle fw-medium"
                            >
                                <option value="ALL">Tất cả loại xe</option>
                                <option value="MOTORCYCLE">Chuyên Xe máy</option>
                                <option value="CAR">Chuyên Ô tô</option>
                            </Form.Select>
                        </Col>

                        <Col lg={2} className="text-end">
                            <Button 
                                variant="light" 
                                className="border rounded-3 fw-semibold text-secondary w-100"
                                onClick={() => { setSearchTerm(''); setStatusFilter('ALL'); setTypeFilter('ALL'); }}
                            >
                                <i className="bi bi-arrow-counterclockwise me-1"></i> Xóa lọc
                            </Button>
                        </Col>
                    </Row>
                </Card>

                {/* Parking Lot Grid */}
                <Row className="g-4">
                    {loading ? (
                        <Col xs={12} className="text-center py-5">
                            <Spinner animation="border" variant="primary" />
                            <p className="text-muted mt-2">Đang tải thông tin các khu vực bãi xe...</p>
                        </Col>
                    ) : filteredLots.length === 0 ? (
                        <Col xs={12} className="text-center py-5">
                            <i className="bi bi-inbox text-secondary display-4 d-block mb-2"></i>
                            <p className="text-muted">Không tìm thấy khu bãi giữ xe nào khớp với điều kiện tìm kiếm.</p>
                        </Col>
                    ) : (
                        filteredLots.map((lot, index) => {
                            const cap = parseInt(lot.capacity || lot.totalSpot || 500, 10);
                            const occ = parseInt(lot.currentVehicles || lot.occupiedSpot || 0, 10);
                            const rate = cap > 0 ? Math.round((occ / cap) * 100) : 0;
                            const emptySlots = Math.max(0, cap - occ);
                            const staffList = lot.assignedEmployees || [];

                            return (
                                <Col lg={4} md={6} key={lot._id || lot.id || index}>
                                    <Card className="border-0 shadow-sm rounded-4 bg-white h-100 parking-lot-card d-flex flex-column">
                                        {/* Card Header: 2-tier layout, no truncation, perfectly balanced */}
                                        <Card.Header className="bg-white border-bottom pt-3 pb-2 px-3">
                                            {/* Row 1: Badges */}
                                            <div className="d-flex justify-content-between align-items-center mb-2">
                                                <div className="d-flex align-items-center gap-2">
                                                    <span className="badge bg-primary text-white font-monospace fs-6 px-2.5 py-1 rounded-2 shadow-xs">
                                                        <i className="bi bi-p-square me-1"></i>{lot.code}
                                                    </span>
                                                    {getVehicleTypeBadge(lot.vehicleType)}
                                                </div>
                                                <div>
                                                    {getStatusBadge(lot.status, rate)}
                                                </div>
                                            </div>

                                            {/* Row 2: Full Title cleanly displayed */}
                                            <h6 className="fw-bold text-dark mb-1 fs-6 lh-sm" style={{ minHeight: '2.4rem' }}>
                                                {lot.name || `Khu bãi ${lot.code}`}
                                            </h6>
                                        </Card.Header>

                                        {/* Card Body */}
                                        <Card.Body className="p-3 d-flex flex-column justify-content-between">
                                            {/* Progress bar */}
                                            <div className="mb-3">
                                                <div className="d-flex justify-content-between small text-secondary mb-1">
                                                    <span>Tỷ lệ lấp đầy:</span>
                                                    <span className="fw-bold text-dark">{rate}% ({occ}/{cap} xe)</span>
                                                </div>
                                                <ProgressBar
                                                    now={rate}
                                                    variant={rate >= 90 ? "danger" : rate >= 60 ? "warning" : "primary"}
                                                    style={{ height: "10px" }}
                                                    className="rounded-pill"
                                                />
                                            </div>

                                            {/* Details Info Box */}
                                            <div className="bg-light p-3 rounded-3 mb-3 small border">
                                                <div className="d-flex justify-content-between mb-2">
                                                    <span className="text-muted"><i className="bi bi-geo-alt me-1 text-danger"></i>Vị trí bãi:</span>
                                                    <span className="fw-semibold text-dark text-end" style={{ maxWidth: '65%' }}>
                                                        {lot.description || lot.location || "Đại học Công nghiệp TP.HCM"}
                                                    </span>
                                                </div>
                                                <div className="d-flex justify-content-between mb-2">
                                                    <span className="text-muted"><i className="bi bi-check-circle me-1 text-success"></i>Chỗ còn trống:</span>
                                                    <span className="fw-bold text-success fs-6">{emptySlots.toLocaleString('vi-VN')} vị trí</span>
                                                </div>
                                                <div className="d-flex justify-content-between align-items-center pt-2 border-top">
                                                    <span className="text-muted"><i className="bi bi-person-badge me-1 text-primary"></i>Nhân sự trực bãi:</span>
                                                    {staffList.length > 0 ? (
                                                        <span className="fw-semibold text-primary">
                                                            {staffList.length} nhân viên ({staffList.map(s => s.name).slice(0, 2).join(', ')})
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted fst-italic">Chưa phân công ca trực</span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Action Buttons: Spacious, well-aligned, dropup prevents cut-off */}
                                            <div className="d-flex flex-column gap-2 mt-auto">
                                                {/* Primary View Vehicles Button */}
                                                <Button
                                                    variant="primary"
                                                    size="sm"
                                                    className="w-100 rounded-3 fw-bold py-2 shadow-xs d-flex align-items-center justify-content-center gap-2"
                                                    onClick={() => handleOpenLiveVehicles(lot)}
                                                >
                                                    <i className="bi bi-car-front-fill fs-6"></i>
                                                    <span>Xem Xe Đang Đỗ ({occ})</span>
                                                </Button>

                                                {/* Secondary Action Row: Edit & Status Dropup */}
                                                <div className="d-flex gap-2">
                                                    <Button
                                                        variant="outline-primary"
                                                        size="sm"
                                                        className="flex-fill rounded-3 fw-semibold py-1.5 d-flex align-items-center justify-content-center gap-1 shadow-xs"
                                                        onClick={() => handleOpenModal(lot)}
                                                        title="Chỉnh sửa cấu hình bãi xe"
                                                    >
                                                        <i className="bi bi-pencil-square"></i>
                                                        <span>Sửa</span>
                                                    </Button>

                                                    <Dropdown drop="up" align="end" className="flex-fill">
                                                        <Dropdown.Toggle 
                                                            variant="outline-secondary" 
                                                            size="sm" 
                                                            className="w-100 rounded-3 fw-semibold py-1.5 d-flex align-items-center justify-content-center gap-1 shadow-xs" 
                                                            id={`dropdown-status-${index}`}
                                                        >
                                                            <i className="bi bi-gear-fill"></i>
                                                            <span>Trạng thái</span>
                                                        </Dropdown.Toggle>

                                                        <Dropdown.Menu className="shadow-lg border-0 rounded-3 p-2 small" style={{ minWidth: '200px', zIndex: 1050 }}>
                                                            <Dropdown.Header className="small text-uppercase fw-bold text-secondary px-2 py-1">
                                                                Chuyển trạng thái
                                                            </Dropdown.Header>
                                                            <Dropdown.Item onClick={() => handleQuickStatusChange(lot, 'OPEN')} className="rounded-2 px-2 py-1.5 text-success fw-medium">
                                                                <i className="bi bi-check-circle-fill me-2"></i>Đang mở (OPEN)
                                                            </Dropdown.Item>
                                                            <Dropdown.Item onClick={() => handleQuickStatusChange(lot, 'CLOSED')} className="rounded-2 px-2 py-1.5 text-secondary fw-medium">
                                                                <i className="bi bi-lock-fill me-2"></i>Tạm đóng (CLOSED)
                                                            </Dropdown.Item>
                                                            <Dropdown.Item onClick={() => handleQuickStatusChange(lot, 'MAINTENANCE')} className="rounded-2 px-2 py-1.5 text-warning fw-medium">
                                                                <i className="bi bi-tools me-2"></i>Bảo dưỡng (MAINTENANCE)
                                                            </Dropdown.Item>
                                                            <Dropdown.Divider className="my-1" />
                                                            <Dropdown.Item onClick={() => handleDeleteLot(lot)} className="rounded-2 px-2 py-1.5 text-danger fw-medium">
                                                                <i className="bi bi-trash-fill me-2"></i>Xóa bãi xe này
                                                            </Dropdown.Item>
                                                        </Dropdown.Menu>
                                                    </Dropdown>
                                                </div>
                                            </div>
                                        </Card.Body>
                                    </Card>
                                </Col>
                            );
                        })
                    )}
                </Row>
            </Container>

            {/* Modal Edit / Add Parking Lot (Structured Form Layout) */}
            <Modal show={showModal} onHide={() => setShowModal(false)} size="lg" centered className="rounded-4">
                <Modal.Header closeButton className="border-0 pb-0">
                    <Modal.Title className="fw-bold fs-5 text-primary d-flex align-items-center gap-2">
                        <i className={selectedLot ? "bi bi-pencil-square fs-4" : "bi bi-plus-circle-fill fs-4"}></i>
                        <span>{selectedLot ? `Cập Nhật Khu Vực Bãi Xe [${selectedLot.code}]` : "Thêm Mới Khu Vực Bãi Giữ Xe"}</span>
                    </Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSaveLot}>
                    <Modal.Body className="pt-3">
                        {/* Section 1: Thông tin định danh */}
                        <div className="form-section-card mb-3 p-3 bg-light rounded-4 border">
                            <span className="text-uppercase fw-bold text-secondary small d-block mb-3">
                                1. THÔNG TIN KHU VỰC BÃI XE
                            </span>
                            <Row className="g-3">
                                <Col md={4}>
                                    <Form.Group>
                                        <Form.Label className="small text-secondary fw-semibold">
                                            Mã khu bãi (Mã ngắn) *
                                        </Form.Label>
                                        <div className="position-relative">
                                            <i className="bi bi-tag position-absolute top-50 start-0 translate-middle-y ms-3 text-secondary"></i>
                                            <Form.Control
                                                type="text"
                                                className="ps-5 font-monospace fw-bold text-primary"
                                                value={formData.code}
                                                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                                                placeholder="VD: VL, VR, BL..."
                                                required
                                                disabled={!!selectedLot}
                                            />
                                        </div>
                                    </Form.Group>
                                </Col>

                                <Col md={8}>
                                    <Form.Group>
                                        <Form.Label className="small text-secondary fw-semibold">
                                            Tên khu vực bãi xe *
                                        </Form.Label>
                                        <div className="position-relative">
                                            <i className="bi bi-building position-absolute top-50 start-0 translate-middle-y ms-3 text-secondary"></i>
                                            <Form.Control
                                                type="text"
                                                className="ps-5 fw-semibold text-dark"
                                                value={formData.name}
                                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                                placeholder="VD: Bãi xe máy nhà V (bên trái)..."
                                                required
                                            />
                                        </div>
                                    </Form.Group>
                                </Col>
                            </Row>
                        </div>

                        {/* Section 2: Sức chứa & Loại phương tiện */}
                        <div className="form-section-card mb-3 p-3 bg-light rounded-4 border">
                            <span className="text-uppercase fw-bold text-secondary small d-block mb-3">
                                2. SỨC CHỨA & PHÂN LOẠI TIẾP NHẬN
                            </span>
                            <Row className="g-3">
                                <Col md={4}>
                                    <Form.Group>
                                        <Form.Label className="small text-secondary fw-semibold">
                                            Sức chứa tối đa (xe) *
                                        </Form.Label>
                                        <div className="position-relative">
                                            <i className="bi bi-speedometer2 position-absolute top-50 start-0 translate-middle-y ms-3 text-secondary"></i>
                                            <Form.Control
                                                type="number"
                                                className="ps-5 fw-bold text-success fs-6"
                                                value={formData.capacity}
                                                onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                                                min={1}
                                                required
                                            />
                                        </div>
                                    </Form.Group>
                                </Col>

                                <Col md={4}>
                                    <Form.Group>
                                        <Form.Label className="small text-secondary fw-semibold">
                                            Phân loại phương tiện
                                        </Form.Label>
                                        <Form.Select
                                            value={formData.vehicleType}
                                            onChange={(e) => setFormData({ ...formData, vehicleType: e.target.value })}
                                            className="rounded-3 fw-medium"
                                        >
                                            <option value="ALL">Hỗn hợp (Xe máy & Ô tô)</option>
                                            <option value="MOTORCYCLE">Chuyên Xe máy</option>
                                            <option value="CAR">Chuyên Ô tô</option>
                                        </Form.Select>
                                    </Form.Group>
                                </Col>

                                <Col md={4}>
                                    <Form.Group>
                                        <Form.Label className="small text-secondary fw-semibold">
                                            Trạng thái hoạt động
                                        </Form.Label>
                                        <Form.Select
                                            value={formData.status}
                                            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                            className="rounded-3 fw-medium"
                                        >
                                            <option value="OPEN">Đang mở (OPEN)</option>
                                            <option value="FULL">Đầy chỗ (FULL)</option>
                                            <option value="CLOSED">Tạm đóng (CLOSED)</option>
                                            <option value="MAINTENANCE">Bảo trì (MAINTENANCE)</option>
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>
                        </div>

                        {/* Section 3: Địa điểm & Mô tả */}
                        <div className="form-section-card p-3 bg-light rounded-4 border">
                            <span className="text-uppercase fw-bold text-secondary small d-block mb-3">
                                3. ĐỊA ĐIỂM & HƯỚNG DẪN VẬN HÀNH
                            </span>
                            <Form.Group>
                                <Form.Label className="small text-secondary fw-semibold">
                                    Vị trí cụ thể trong trường / Mô tả
                                </Form.Label>
                                <div className="position-relative">
                                    <i className="bi bi-geo-alt position-absolute top-50 start-0 translate-middle-y ms-3 text-secondary"></i>
                                    <Form.Control
                                        type="text"
                                        className="ps-5"
                                        value={formData.description}
                                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                        placeholder="VD: Khuôn viên Tòa nhà V - Cổng chính số 12 Nguyễn Văn Bảo"
                                    />
                                </div>
                            </Form.Group>
                        </div>
                    </Modal.Body>
                    <Modal.Footer className="border-0 pt-0">
                        <Button variant="light" className="rounded-3 px-4 fw-semibold" onClick={() => setShowModal(false)}>
                            Hủy bỏ
                        </Button>
                        <Button variant="primary" type="submit" className="rounded-3 px-4 fw-bold shadow-sm" disabled={isSubmitting}>
                            {isSubmitting ? <Spinner animation="border" size="sm" /> : (selectedLot ? "Lưu Thay Đổi" : "Tạo Bãi Xe")}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            {/* Modal Danh Sách Xe Đang Đỗ Trực Tiếp (Live Vehicles Modal) */}
            <Modal show={showVehiclesModal} onHide={() => setShowVehiclesModal(false)} size="xl" centered className="rounded-4">
                <Modal.Header closeButton className="border-0 pb-0">
                    <Modal.Title className="fw-bold text-dark d-flex align-items-center gap-2">
                        <i className="bi bi-car-front-fill text-primary fs-4"></i>
                        <span>Phương Tiện Đang Đỗ Tại Bãi [{currentLotForVehicles?.code}] - {currentLotForVehicles?.name}</span>
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body className="pt-3">
                    {/* Header summary in modal */}
                    {currentLotForVehicles && (
                        <div className="bg-light p-3 rounded-4 mb-3 border d-flex justify-content-between align-items-center flex-wrap gap-2">
                            <div className="d-flex align-items-center gap-2">
                                <span className="badge bg-primary text-white font-monospace fs-6 px-3 py-1.5">
                                    {currentLotForVehicles.code}
                                </span>
                                <div>
                                    <div className="fw-bold text-dark">{currentLotForVehicles.name}</div>
                                    <div className="text-muted small">{currentLotForVehicles.description}</div>
                                </div>
                            </div>
                            <div className="d-flex gap-3">
                                <div className="text-center px-3 border-end">
                                    <span className="small text-muted d-block">Xe đang đỗ</span>
                                    <span className="fw-bold text-primary fs-5">{vehiclesList.length} xe</span>
                                </div>
                                <div className="text-center px-3 border-end">
                                    <span className="small text-muted d-block">Sức chứa</span>
                                    <span className="fw-bold text-dark fs-5">{currentLotForVehicles.capacity}</span>
                                </div>
                                <div className="text-center px-2">
                                    <span className="small text-muted d-block">Chỗ trống</span>
                                    <span className="fw-bold text-success fs-5">
                                        {Math.max(0, (currentLotForVehicles.capacity || 500) - vehiclesList.length)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Filter and search toolbar */}
                    <Row className="g-2 mb-3 align-items-center">
                        <Col md={7}>
                            <div className="position-relative">
                                <i className="bi bi-search position-absolute top-50 start-0 translate-middle-y ms-3 text-secondary"></i>
                                <Form.Control
                                    type="text"
                                    placeholder="Tìm biển số xe, chủ xe, mã RFID, SĐT..."
                                    value={vehicleSearch}
                                    onChange={(e) => {
                                        setVehicleSearch(e.target.value);
                                        setVehiclePage(1);
                                    }}
                                    className="ps-5 rounded-3 border-light-subtle shadow-xs"
                                />
                            </div>
                        </Col>
                        <Col md={5}>
                            <div className="d-flex justify-content-md-end gap-1">
                                <Button
                                    variant={vehicleTypeFilter === 'ALL' ? 'primary' : 'outline-secondary'}
                                    size="sm"
                                    className="rounded-pill px-3 fw-medium shadow-xs"
                                    onClick={() => {
                                        setVehicleTypeFilter('ALL');
                                        setVehiclePage(1);
                                    }}
                                >
                                    Tất cả ({vehiclesList.length})
                                </Button>
                                <Button
                                    variant={vehicleTypeFilter === 'MOTORCYCLE' ? 'primary' : 'outline-secondary'}
                                    size="sm"
                                    className="rounded-pill px-3 fw-medium shadow-xs"
                                    onClick={() => {
                                        setVehicleTypeFilter('MOTORCYCLE');
                                        setVehiclePage(1);
                                    }}
                                >
                                    <i className="bi bi-bicycle me-1"></i>Xe máy ({bikeCount})
                                </Button>
                                <Button
                                    variant={vehicleTypeFilter === 'CAR' ? 'primary' : 'outline-secondary'}
                                    size="sm"
                                    className="rounded-pill px-3 fw-medium shadow-xs"
                                    onClick={() => {
                                        setVehicleTypeFilter('CAR');
                                        setVehiclePage(1);
                                    }}
                                >
                                    <i className="bi bi-car-front-fill me-1"></i>Ô tô ({carCount})
                                </Button>
                            </div>
                        </Col>
                    </Row>

                    {/* Table of active vehicles */}
                    {vehiclesLoading ? (
                        <div className="text-center py-5">
                            <Spinner animation="border" variant="primary" />
                            <p className="mt-2 text-muted small">Đang nạp danh sách xe đang gửi...</p>
                        </div>
                    ) : filteredVehicles.length > 0 ? (
                        <>
                            <div className="table-responsive rounded-3 border bg-white" style={{ maxHeight: '430px', overflowY: 'auto' }}>
                                <Table hover className="align-middle mb-0 small">
                                    <thead className="bg-light sticky-top" style={{ zIndex: 2 }}>
                                        <tr className="text-muted fw-semibold border-bottom">
                                            <th className="py-2.5 px-3 text-center" style={{ width: '50px' }}>STT</th>
                                            <th className="py-2.5 px-3 text-nowrap">Biển Số Xe</th>
                                            <th className="py-2.5 px-3 text-nowrap">Loại Xe</th>
                                            <th className="py-2.5 px-3 text-nowrap">Chủ Xe / Khách Hàng</th>
                                            <th className="py-2.5 px-3 text-nowrap">Mã Thẻ RFID</th>
                                            <th className="py-2.5 px-3 text-nowrap">Thời Gian Vào</th>
                                            <th className="py-2.5 px-3 text-nowrap">Thời Lượng Đỗ</th>
                                            <th className="py-2.5 px-3 text-nowrap">Phương Thức / Gói</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {paginatedVehicles.map((v, i) => (
                                            <tr key={v.id || i} className="border-bottom">
                                                <td className="text-center text-muted">
                                                    {(vehiclePage - 1) * vehiclePageSize + i + 1}
                                                </td>
                                                <td>
                                                    <span className="badge bg-light text-dark font-monospace border px-2.5 py-1.5 fs-7 fw-bold">
                                                        {v.licensePlate}
                                                    </span>
                                                </td>
                                                <td>
                                                    <Badge bg={v.vehicleType === 'Ô tô' ? 'primary-subtle' : 'info-subtle'} className={v.vehicleType === 'Ô tô' ? 'text-primary' : 'text-info'}>
                                                        {v.vehicleType}
                                                    </Badge>
                                                </td>
                                                <td>
                                                    <div className="fw-semibold text-dark">{v.ownerName}</div>
                                                    <div className="text-muted small">{v.userCode} {v.phoneNumber !== '-' ? `• ${v.phoneNumber}` : ''}</div>
                                                </td>
                                                <td>
                                                    {v.rfidCard && v.rfidCard !== '-' ? (
                                                        <span className="badge bg-light text-secondary font-monospace border px-2 py-1">
                                                            <i className="bi bi-broadcast me-1 text-muted"></i>
                                                            {v.rfidCard}
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted small">-</span>
                                                    )}
                                                </td>
                                                <td className="text-nowrap text-muted">
                                                    {v.enteredAt ? new Date(v.enteredAt).toLocaleString('vi-VN') : '-'}
                                                </td>
                                                <td>
                                                    <span className="badge bg-light text-secondary border">
                                                        <i className="bi bi-clock me-1 text-muted"></i>{v.parkingDuration}
                                                    </span>
                                                </td>
                                                <td>
                                                    {v.packageName ? (
                                                        <Badge bg="success-subtle" className="text-success border border-success-subtle px-2 py-1">
                                                            <i className="bi bi-ticket-perforated me-1"></i>{v.packageName}
                                                        </Badge>
                                                    ) : (
                                                        <Badge bg="secondary-subtle" className="text-secondary px-2 py-1">
                                                            Vé lượt (Ví)
                                                        </Badge>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>

                            {/* Pagination Controls */}
                            <div className="d-flex justify-content-between align-items-center mt-3 pt-2 flex-wrap gap-2">
                                <div className="small text-muted">
                                    Đang xem <span className="fw-bold text-dark">{(vehiclePage - 1) * vehiclePageSize + 1} - {Math.min(vehiclePage * vehiclePageSize, filteredVehicles.length)}</span> trong tổng số <span className="fw-bold text-dark">{filteredVehicles.length}</span> xe
                                </div>
                                <div className="d-flex align-items-center gap-3">
                                    <div className="d-flex align-items-center gap-1.5 small text-muted">
                                        <span>Dòng/trang:</span>
                                        <Form.Select 
                                            size="sm" 
                                            value={vehiclePageSize} 
                                            onChange={(e) => {
                                                setVehiclePageSize(Number(e.target.value));
                                                setVehiclePage(1);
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
                                                disabled={vehiclePage === 1} 
                                                onClick={() => setVehiclePage(1)} 
                                            />
                                            <Pagination.Prev 
                                                disabled={vehiclePage === 1} 
                                                onClick={() => setVehiclePage(prev => Math.max(1, prev - 1))} 
                                            />
                                            {[...Array(totalPages)].map((_, idx) => {
                                                const pageNum = idx + 1;
                                                if (pageNum === 1 || pageNum === totalPages || (pageNum >= vehiclePage - 1 && pageNum <= vehiclePage + 1)) {
                                                    return (
                                                        <Pagination.Item
                                                            key={pageNum}
                                                            active={pageNum === vehiclePage}
                                                            onClick={() => setVehiclePage(pageNum)}
                                                        >
                                                            {pageNum}
                                                        </Pagination.Item>
                                                    );
                                                }
                                                if (pageNum === vehiclePage - 2 || pageNum === vehiclePage + 2) {
                                                    return <Pagination.Ellipsis key={pageNum} disabled />;
                                                }
                                                return null;
                                            })}
                                            <Pagination.Next 
                                                disabled={vehiclePage === totalPages} 
                                                onClick={() => setVehiclePage(prev => Math.min(totalPages, prev + 1))} 
                                            />
                                            <Pagination.Last 
                                                disabled={vehiclePage === totalPages} 
                                                onClick={() => setVehiclePage(totalPages)} 
                                            />
                                        </Pagination>
                                    )}
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="text-center py-5 text-muted">
                            <i className="bi bi-car-front fs-1 d-block mb-2 text-secondary"></i>
                            {vehicleSearch || vehicleTypeFilter !== 'ALL' 
                                ? 'Không tìm thấy xe nào phù hợp với bộ lọc tìm kiếm'
                                : 'Hiện không có phương tiện nào đang gửi tại khu bãi này'}
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer className="border-0 pt-0">
                    <Button variant="secondary" className="rounded-3 px-4 fw-semibold" onClick={() => setShowVehiclesModal(false)}>
                        Đóng
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};

export default AdminParkingLot;
