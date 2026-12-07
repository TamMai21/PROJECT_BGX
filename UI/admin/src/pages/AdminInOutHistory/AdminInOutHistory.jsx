import React, { useEffect, useMemo, useState } from 'react';
import { Container, Card, Table, Badge, Button, Form, Row, Col, Spinner, Modal } from 'react-bootstrap';
import { fetchAdminInOutHistory, fetchAdminParkingEvidence } from '../../services/adminService';
import { toast } from 'react-toastify';

const AdminInOutHistory = () => {
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [lotFilter, setLotFilter] = useState('ALL');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const pageSize = 15;

    // Evidence modal state
    const [showEvidenceModal, setShowEvidenceModal] = useState(false);
    const [selectedRecord, setSelectedRecord] = useState(null);
    const [evidenceLoading, setEvidenceLoading] = useState(false);
    const [evidenceData, setEvidenceData] = useState(null);

    const loadHistory = async () => {
        setLoading(true);
        try {
            const res = await fetchAdminInOutHistory();
            const list = Array.isArray(res?.DT)
                ? res.DT
                : (Array.isArray(res?.data) ? res.data : []);
            setRecords(list);
        } catch (error) {
            console.error('Error loading in-out history:', error);
            toast.error('Không thể tải lịch sử xe ra vào');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadHistory();
    }, []);

    const lotOptions = useMemo(() => {
        const map = new Map();
        records.forEach(r => {
            if (r.parkingLotCode && r.parkingLotCode !== '-') {
                map.set(r.parkingLotCode, r.parkingLotName || r.parkingLotCode);
            }
        });
        return Array.from(map.entries());
    }, [records]);

    const filteredRecords = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        return records.filter(item => {
            if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
            if (lotFilter !== 'ALL' && item.parkingLotCode !== lotFilter) return false;

            if (dateFrom) {
                const d = new Date(item.enteredAt);
                if (d < new Date(`${dateFrom}T00:00:00`)) return false;
            }
            if (dateTo) {
                const d = new Date(item.enteredAt);
                if (d > new Date(`${dateTo}T23:59:59`)) return false;
            }

            if (q) {
                const hay = `${item.licensePlate} ${item.userCode} ${item.ownerName} ${item.rfidCard || ''} ${item.parkingLotName}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [records, searchTerm, statusFilter, lotFilter, dateFrom, dateTo]);

    const stats = useMemo(() => {
        const total = records.length;
        const inCount = records.filter(r => r.status === 'IN').length;
        const outCount = records.filter(r => r.status === 'OUT').length;
        const totalRevenue = records.reduce((sum, r) => sum + Number(r.cost || 0), 0);
        return { total, inCount, outCount, totalRevenue };
    }, [records]);

    const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
    const paginatedRecords = filteredRecords.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    const formatDateTime = (val) => {
        if (!val) return '-';
        const d = new Date(val);
        if (Number.isNaN(d.getTime())) return '-';
        return d.toLocaleString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    const formatDuration = (enteredAt, exitedAt) => {
        if (!enteredAt) return '-';
        const start = new Date(enteredAt);
        const end = exitedAt ? new Date(exitedAt) : new Date();
        const diffMs = Math.max(0, end - start);
        const totalMins = Math.floor(diffMs / 60000);
        const hrs = Math.floor(totalMins / 60);
        const mins = totalMins % 60;
        return hrs > 0 ? `${hrs}h ${mins}m` : `${mins} phút`;
    };

    const handleOpenEvidence = async (record) => {
        setSelectedRecord(record);
        setEvidenceData(null);
        setShowEvidenceModal(true);
        if (!record.ref) return;

        setEvidenceLoading(true);
        try {
            const res = await fetchAdminParkingEvidence(record.ref);
            if (res && (+res.EC === 1 || res.ok)) {
                setEvidenceData(res.DT || res.data || null);
            } else {
                toast.warning(res?.EM || 'Không tìm thấy ảnh đối soát cho lượt này');
            }
        } catch (err) {
            console.error('Error loading evidence:', err);
            toast.error('Lỗi khi tải ảnh đối soát');
        } finally {
            setEvidenceLoading(false);
        }
    };

    const resetFilters = () => {
        setSearchTerm('');
        setStatusFilter('ALL');
        setLotFilter('ALL');
        setDateFrom('');
        setDateTo('');
        setCurrentPage(1);
    };

    return (
        <div className="bg-light min-vh-100 pb-5">
            <Container className="py-4">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
                    <div>
                        <h4 className="fw-bold text-dark mb-1 d-flex align-items-center gap-2">
                            <i className="bi bi-clock-history text-primary"></i>
                            Lịch Sử Xe Ra Vào Bãi
                        </h4>
                        <p className="text-secondary small mb-0">
                            Theo dõi toàn bộ lượt xe vào/ra thực tế, thời lượng đỗ, cước phí và ảnh đối soát tại cổng
                        </p>
                    </div>
                    <Button variant="outline-primary" size="sm" className="rounded-pill px-3 fw-semibold" onClick={loadHistory}>
                        <i className="bi bi-arrow-clockwise me-1"></i> Làm mới
                    </Button>
                </div>

                {/* KPI Summary */}
                <Row className="g-3 mb-4">
                    <Col md={3} sm={6}>
                        <Card className="border-0 shadow-sm rounded-4 bg-white">
                            <Card.Body className="p-3 d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-secondary small fw-semibold d-block">TỔNG LƯỢT GHI NHẬN</span>
                                    <h3 className="fw-bold text-dark mb-0 mt-1">{stats.total}</h3>
                                </div>
                                <div className="rounded-4 bg-primary-subtle text-primary p-3 fs-4">
                                    <i className="bi bi-list-check"></i>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>
                    <Col md={3} sm={6}>
                        <Card className="border-0 shadow-sm rounded-4 bg-white">
                            <Card.Body className="p-3 d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-secondary small fw-semibold d-block">ĐANG TRONG BÃI (IN)</span>
                                    <h3 className="fw-bold text-success mb-0 mt-1">{stats.inCount}</h3>
                                </div>
                                <div className="rounded-4 bg-success-subtle text-success p-3 fs-4">
                                    <i className="bi bi-p-circle-fill"></i>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>
                    <Col md={3} sm={6}>
                        <Card className="border-0 shadow-sm rounded-4 bg-white">
                            <Card.Body className="p-3 d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-secondary small fw-semibold d-block">ĐÃ RA BÃI (OUT)</span>
                                    <h3 className="fw-bold text-secondary mb-0 mt-1">{stats.outCount}</h3>
                                </div>
                                <div className="rounded-4 bg-secondary-subtle text-secondary p-3 fs-4">
                                    <i className="bi bi-box-arrow-right"></i>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>
                    <Col md={3} sm={6}>
                        <Card className="border-0 shadow-sm rounded-4 bg-white">
                            <Card.Body className="p-3 d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-secondary small fw-semibold d-block">TỔNG CƯỚC PHÍ</span>
                                    <h3 className="fw-bold text-warning mb-0 mt-1">{stats.totalRevenue.toLocaleString('vi-VN')} đ</h3>
                                </div>
                                <div className="rounded-4 bg-warning-subtle text-warning p-3 fs-4">
                                    <i className="bi bi-cash-stack"></i>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>

                {/* Filter Bar */}
                <Card className="border-0 shadow-sm rounded-4 p-3 mb-4 bg-white">
                    <Row className="g-2 align-items-end">
                        <Col lg={3} md={6}>
                            <Form.Label className="small text-secondary fw-semibold mb-1">Tìm kiếm</Form.Label>
                            <Form.Control
                                size="sm"
                                type="text"
                                value={searchTerm}
                                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                                placeholder="Biển số, Mã SV, Tên, RFID..."
                            />
                        </Col>
                        <Col lg={2} md={3}>
                            <Form.Label className="small text-secondary fw-semibold mb-1">Trạng thái</Form.Label>
                            <Form.Select
                                size="sm"
                                value={statusFilter}
                                onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                            >
                                <option value="ALL">Tất cả</option>
                                <option value="IN">Đang trong bãi (IN)</option>
                                <option value="OUT">Đã ra bãi (OUT)</option>
                            </Form.Select>
                        </Col>
                        <Col lg={2} md={3}>
                            <Form.Label className="small text-secondary fw-semibold mb-1">Khu vực bãi</Form.Label>
                            <Form.Select
                                size="sm"
                                value={lotFilter}
                                onChange={(e) => { setLotFilter(e.target.value); setCurrentPage(1); }}
                            >
                                <option value="ALL">Tất cả bãi</option>
                                {lotOptions.map(([code, name]) => (
                                    <option key={code} value={code}>{name}</option>
                                ))}
                            </Form.Select>
                        </Col>
                        <Col lg={2} md={4}>
                            <Form.Label className="small text-secondary fw-semibold mb-1">Từ ngày</Form.Label>
                            <Form.Control
                                size="sm"
                                type="date"
                                value={dateFrom}
                                onChange={(e) => { setDateFrom(e.target.value); setCurrentPage(1); }}
                            />
                        </Col>
                        <Col lg={2} md={4}>
                            <Form.Label className="small text-secondary fw-semibold mb-1">Đến ngày</Form.Label>
                            <Form.Control
                                size="sm"
                                type="date"
                                value={dateTo}
                                onChange={(e) => { setDateTo(e.target.value); setCurrentPage(1); }}
                            />
                        </Col>
                        <Col lg={1} md={4}>
                            <Button variant="outline-secondary" size="sm" className="w-100" onClick={resetFilters}>
                                Xóa lọc
                            </Button>
                        </Col>
                    </Row>
                </Card>

                {/* History Table */}
                <Card className="border-0 shadow-sm rounded-4 p-4 bg-white">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                        <h6 className="fw-bold text-dark mb-0">
                            Danh sách lượt xe ({filteredRecords.length})
                        </h6>
                    </div>

                    {loading ? (
                        <div className="text-center py-5">
                            <Spinner animation="border" variant="primary" />
                            <p className="mt-2 text-muted small">Đang tải dữ liệu lịch sử ra vào...</p>
                        </div>
                    ) : paginatedRecords.length === 0 ? (
                        <div className="text-center py-5 text-muted">
                            <i className="bi bi-inbox fs-1 d-block mb-2 opacity-50"></i>
                            Chưa có lượt xe ra vào nào khớp bộ lọc.
                        </div>
                    ) : (
                        <>
                            <div className="table-responsive rounded-3 border">
                                <Table hover className="align-middle mb-0 small">
                                    <thead className="bg-light">
                                        <tr className="text-muted fw-semibold border-bottom">
                                            <th className="text-center py-2.5 px-2">STT</th>
                                            <th className="py-2.5 px-3">Biển Số</th>
                                            <th className="py-2.5 px-3">Chủ Xe / Mã SV</th>
                                            <th className="py-2.5 px-3">Khu Vực Bãi</th>
                                            <th className="py-2.5 px-3">Giờ Vào</th>
                                            <th className="py-2.5 px-3">Giờ Ra</th>
                                            <th className="py-2.5 px-3">Thời Lượng</th>
                                            <th className="py-2.5 px-3">Trạng Thái</th>
                                            <th className="py-2.5 px-3 text-end">Phí / Thanh Toán</th>
                                            <th className="py-2.5 px-3 text-center">Ảnh Đối Soát</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {paginatedRecords.map((item, idx) => (
                                            <tr key={item.id} className="border-bottom">
                                                <td className="text-center text-muted fw-semibold">
                                                    {(currentPage - 1) * pageSize + idx + 1}
                                                </td>
                                                <td>
                                                    <span className="badge bg-light text-dark font-monospace border px-2 py-1 fw-bold">
                                                        {item.licensePlate}
                                                    </span>
                                                    <div className="text-muted mt-1" style={{ fontSize: '0.72rem' }}>
                                                        {item.vehicleType} {item.isManual ? '· Nhập tay' : ''}
                                                    </div>
                                                </td>
                                                <td>
                                                    <div className="fw-semibold text-dark">{item.ownerName}</div>
                                                    <div className="text-muted font-monospace" style={{ fontSize: '0.75rem' }}>
                                                        {item.userCode}{item.rfidCard ? ` · RFID: ${item.rfidCard}` : ''}
                                                    </div>
                                                </td>
                                                <td>
                                                    <span className="fw-medium text-dark">{item.parkingLotName}</span>
                                                </td>
                                                <td className="text-nowrap">{formatDateTime(item.enteredAt)}</td>
                                                <td className="text-nowrap">{formatDateTime(item.exitedAt)}</td>
                                                <td className="text-nowrap fw-medium">{formatDuration(item.enteredAt, item.exitedAt)}</td>
                                                <td>
                                                    {item.status === 'IN' ? (
                                                        <Badge bg="success-subtle" className="text-success border border-success-subtle px-2.5 py-1">
                                                            Đang trong bãi
                                                        </Badge>
                                                    ) : (
                                                        <Badge bg="light" className="text-secondary border px-2.5 py-1">
                                                            Đã ra bãi
                                                        </Badge>
                                                    )}
                                                </td>
                                                <td className="text-end">
                                                    <div className="fw-bold text-dark">
                                                        {Number(item.cost || 0).toLocaleString('vi-VN')} đ
                                                    </div>
                                                    <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                                                        {item.packageName ? `Gói: ${item.packageName}` : item.paymentMethod}
                                                    </div>
                                                </td>
                                                <td className="text-center">
                                                    <Button
                                                        variant={item.ref ? 'outline-primary' : 'outline-secondary'}
                                                        size="sm"
                                                        disabled={!item.ref}
                                                        onClick={() => handleOpenEvidence(item)}
                                                        title={item.ref ? 'Xem ảnh chụp vào/ra từ S3' : 'Không có ảnh đính kèm'}
                                                    >
                                                        <i className="bi bi-images me-1"></i>
                                                        {item.ref ? 'Xem ảnh' : 'Không có'}
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>

                            {totalPages > 1 && (
                                <div className="d-flex justify-content-between align-items-center mt-3">
                                    <span className="small text-muted">
                                        Trang {currentPage} / {totalPages}
                                    </span>
                                    <div className="d-flex gap-2">
                                        <Button
                                            size="sm"
                                            variant="outline-secondary"
                                            disabled={currentPage === 1}
                                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                        >
                                            Trước
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline-secondary"
                                            disabled={currentPage === totalPages}
                                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                        >
                                            Sau
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </Card>
            </Container>

            {/* Evidence Modal */}
            <Modal show={showEvidenceModal} onHide={() => setShowEvidenceModal(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title className="fs-6 fw-bold">
                        Ảnh đối soát vào/ra — Biển số {selectedRecord?.licensePlate}
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {evidenceLoading ? (
                        <div className="text-center py-4">
                            <Spinner animation="border" variant="primary" />
                        </div>
                    ) : evidenceData ? (
                        <Row className="g-3">
                            {[
                                { label: 'Biển số lúc VÀO', url: evidenceData.in?.plate || evidenceData.inImageUrl },
                                { label: 'Khuôn mặt lúc VÀO', url: evidenceData.in?.face || evidenceData.inFaceUrl },
                                { label: 'Biển số lúc RA', url: evidenceData.out?.plate || evidenceData.outImageUrl },
                                { label: 'Khuôn mặt lúc RA', url: evidenceData.out?.face || evidenceData.outFaceUrl }
                            ].map((item) => (
                                <Col md={6} key={item.label}>
                                    <div className="border rounded-3 p-2 bg-light text-center h-100 d-flex flex-column justify-content-center">
                                        <div className="small fw-semibold text-secondary mb-2">{item.label}</div>
                                        {item.url ? (
                                            <img
                                                src={item.url}
                                                alt={item.label}
                                                className="img-fluid rounded-2 mx-auto"
                                                style={{ maxHeight: '220px', objectFit: 'contain' }}
                                            />
                                        ) : (
                                            <div className="text-muted small py-5">Chưa có ảnh</div>
                                        )}
                                    </div>
                                </Col>
                            ))}
                        </Row>
                    ) : (
                        <p className="text-muted text-center mb-0 py-3">Không có dữ liệu ảnh đối soát.</p>
                    )}
                </Modal.Body>
            </Modal>
        </div>
    );
};

export default AdminInOutHistory;

