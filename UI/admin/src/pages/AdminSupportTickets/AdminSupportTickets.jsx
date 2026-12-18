import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Container, Row, Col, Card, Form, Button, Table, Badge, Spinner, Modal } from 'react-bootstrap';
import { toast } from 'react-toastify';
import {
    fetchSupportTicketsAdmin,
    updateSupportTicketStatusAdmin,
    updateEWalletStatus,
} from '../../services/adminService';
import './AdminSupportTickets.css';

const CATEGORY_LABELS = {
    EWALLET: { label: 'Ví điện tử', bg: 'warning', text: 'dark' },
    RFID: { label: 'Thẻ RFID', bg: 'info', text: 'dark' },
    PLATE_RECOGNITION: { label: 'Nhận diện biển số', bg: 'primary', text: 'white' },
};

const getCategoryBadge = (category) => {
    const key = String(category || 'EWALLET').toUpperCase();
    const cfg = CATEGORY_LABELS[key];
    if (cfg) {
        return (
            <Badge bg={cfg.bg} text={cfg.text} className="px-2 py-1 text-nowrap">
                {cfg.label} ({key})
            </Badge>
        );
    }
    return (
        <Badge bg="secondary" className="px-2 py-1 text-nowrap">
            {key}
        </Badge>
    );
};

const AdminSupportTickets = () => {
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('ALL');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [processingCode, setProcessingCode] = useState('');
    const [replyModalTicket, setReplyModalTicket] = useState(null);
    const [replyTargetStatus, setReplyTargetStatus] = useState('RESOLVED');
    const [replyContent, setReplyContent] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const pageSize = 10;

    const loadTickets = async () => {
        setLoading(true);
        try {
            const res = await fetchSupportTicketsAdmin();
            if (res && res.data && Array.isArray(res.data.DT)) {
                setTickets(res.data.DT);
            } else if (Array.isArray(res?.data)) {
                setTickets(res.data);
            } else {
                setTickets([]);
            }
        } catch (err) {
            console.error('Error fetching support tickets:', err);
            toast.error('Không thể nạp danh sách phiếu hỗ trợ người dùng');
            setTickets([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadTickets();
    }, []);

    const categoryOptions = useMemo(() => {
        const set = new Set(['EWALLET', 'RFID', 'PLATE_RECOGNITION']);
        tickets.forEach((t) => {
            if (t?.category) set.add(String(t.category).toUpperCase());
        });
        return Array.from(set);
    }, [tickets]);

    const filteredTickets = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return tickets.filter((t) => {
            const matchSearch =
                !q ||
                String(t.ticketCode || '').toLowerCase().includes(q) ||
                String(t.userCode || '').toLowerCase().includes(q) ||
                String(t.description || t.reason || '').toLowerCase().includes(q);

            const cat = String(t.category || 'EWALLET').toUpperCase();
            const matchCat = categoryFilter === 'ALL' || cat === categoryFilter;

            const st = String(t.status || 'PENDING').toUpperCase();
            const normalizedStatus = st === 'OPEN' ? 'PENDING' : st === 'CLOSED' ? 'RESOLVED' : st;
            const matchStatus = statusFilter === 'ALL' || normalizedStatus === statusFilter;

            return matchSearch && matchCat && matchStatus;
        });
    }, [tickets, searchQuery, categoryFilter, statusFilter]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, categoryFilter, statusFilter]);

    const metrics = useMemo(() => {
        let pending = 0;
        let resolved = 0;
        let rejectedOrCancelled = 0;
        tickets.forEach((t) => {
            const st = String(t.status || 'PENDING').toUpperCase();
            if (st === 'PENDING' || st === 'OPEN') pending += 1;
            else if (st === 'RESOLVED' || st === 'CLOSED') resolved += 1;
            else rejectedOrCancelled += 1;
        });
        return {
            total: tickets.length,
            pending,
            resolved,
            rejectedOrCancelled,
        };
    }, [tickets]);

    const totalPages = Math.ceil(filteredTickets.length / pageSize) || 1;
    const paginatedTickets = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filteredTickets.slice(start, start + pageSize);
    }, [filteredTickets, currentPage]);

    const openReplyModal = (ticket, targetStatus) => {
        if (!ticket?.ticketCode) return;
        setReplyModalTicket(ticket);
        setReplyTargetStatus(targetStatus);
        setReplyContent('');
    };

    const closeReplyModal = () => {
        if (processingCode) return;
        setReplyModalTicket(null);
        setReplyContent('');
    };

    const handleSubmitReply = async (e) => {
        e.preventDefault();
        const ticket = replyModalTicket;
        const trimmedReply = replyContent.trim();
        if (!ticket?.ticketCode) return;
        if (!trimmedReply) {
            toast.warning('Vui lòng nhập nội dung phản hồi trước khi gửi!');
            return;
        }

        const isEwalletTicket = String(ticket.category || '').toUpperCase() === 'EWALLET';
        setProcessingCode(ticket.ticketCode);
        try {
            let unlockedOk = false;
            if (replyTargetStatus === 'RESOLVED' && isEwalletTicket && ticket.userCode) {
                const resLock = await updateEWalletStatus({ userCode: ticket.userCode, status: 'Active' });
                unlockedOk = Boolean(resLock && resLock.ok);
            }
            const res = await updateSupportTicketStatusAdmin(ticket.ticketCode, replyTargetStatus, trimmedReply);
            if (res && Number(res.EC) === -1) {
                toast.error(res.EM || 'Không thể cập nhật phiếu hỗ trợ.');
                return;
            }

            if (replyTargetStatus === 'REJECTED') {
                toast.info(`Đã từ chối phiếu hỗ trợ ${ticket.ticketCode} kèm nội dung phản hồi.`);
            } else if (isEwalletTicket && unlockedOk) {
                toast.success(`Đã mở khóa ví cho tài khoản ${ticket.userCode} và phản hồi phiếu ${ticket.ticketCode}!`);
            } else {
                toast.success(`Đã phản hồi và hoàn tất phiếu hỗ trợ ${ticket.ticketCode}!`);
            }
            setReplyModalTicket(null);
            setReplyContent('');
            loadTickets();
        } catch (err) {
            console.error('Error updating support ticket:', err);
            toast.error('Lỗi khi cập nhật phản hồi phiếu hỗ trợ.');
        } finally {
            setProcessingCode('');
        }
    };

    return (
        <div className="admin-support-page">
            <Helmet>
                <title>Quản lý phiếu hỗ trợ người dùng</title>
            </Helmet>

            <Container fluid className="py-4 px-4">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
                    <div>
                        <h3 className="fw-bold text-dark mb-1 d-flex align-items-center gap-2">
                            <i className="bi bi-headset text-danger fs-3"></i>
                            Quản Lý Phiếu Hỗ Trợ Từ Người Dùng
                        </h3>
                        <p className="text-secondary mb-0">
                            Theo dõi và xử lý các yêu cầu hỗ trợ về ví điện tử, thẻ RFID và nhận diện biển số
                        </p>
                    </div>
                    <Button
                        variant="outline-primary"
                        className="rounded-3 fw-semibold px-3 py-2 d-flex align-items-center gap-2 shadow-xs"
                        onClick={loadTickets}
                        disabled={loading}
                    >
                        <i className="bi bi-arrow-clockwise"></i>
                        <span>Làm mới</span>
                    </Button>
                </div>

                {/* Summary KPI Cards */}
                <Row className="g-3 mb-4">
                    <Col lg={3} sm={6}>
                        <Card className="border-0 shadow-sm rounded-4 p-3 bg-white support-metric-card primary-accent">
                            <div className="d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-secondary small fw-semibold">Tổng số phiếu</span>
                                    <h4 className="fw-bold text-primary mb-0 mt-1">{metrics.total} phiếu</h4>
                                </div>
                                <div className="rounded-circle bg-primary bg-opacity-10 text-primary p-3">
                                    <i className="bi bi-ticket-detailed fs-4"></i>
                                </div>
                            </div>
                        </Card>
                    </Col>
                    <Col lg={3} sm={6}>
                        <Card className="border-0 shadow-sm rounded-4 p-3 bg-white support-metric-card warning-accent">
                            <div className="d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-secondary small fw-semibold">Đang chờ xử lý</span>
                                    <h4 className="fw-bold text-warning mb-0 mt-1">{metrics.pending} phiếu</h4>
                                </div>
                                <div className="rounded-circle bg-warning bg-opacity-10 text-warning p-3">
                                    <i className="bi bi-hourglass-split fs-4"></i>
                                </div>
                            </div>
                        </Card>
                    </Col>
                    <Col lg={3} sm={6}>
                        <Card className="border-0 shadow-sm rounded-4 p-3 bg-white support-metric-card success-accent">
                            <div className="d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-secondary small fw-semibold">Đã xử lý</span>
                                    <h4 className="fw-bold text-success mb-0 mt-1">{metrics.resolved} phiếu</h4>
                                </div>
                                <div className="rounded-circle bg-success bg-opacity-10 text-success p-3">
                                    <i className="bi bi-check-circle-fill fs-4"></i>
                                </div>
                            </div>
                        </Card>
                    </Col>
                    <Col lg={3} sm={6}>
                        <Card className="border-0 shadow-sm rounded-4 p-3 bg-white support-metric-card danger-accent">
                            <div className="d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-secondary small fw-semibold">Đã từ chối / Hủy</span>
                                    <h4 className="fw-bold text-danger mb-0 mt-1">{metrics.rejectedOrCancelled} phiếu</h4>
                                </div>
                                <div className="rounded-circle bg-danger bg-opacity-10 text-danger p-3">
                                    <i className="bi bi-x-circle-fill fs-4"></i>
                                </div>
                            </div>
                        </Card>
                    </Col>
                </Row>

                {/* Filter Bar */}
                <Card className="border-0 shadow-sm rounded-4 mb-4 p-3 bg-white">
                    <Row className="g-3 align-items-center">
                        <Col lg={5} md={12}>
                            <div className="input-group">
                                <span className="input-group-text bg-light border-end-0 text-secondary">
                                    <i className="bi bi-search"></i>
                                </span>
                                <Form.Control
                                    type="text"
                                    placeholder="Tìm theo mã phiếu, mã người dùng, nội dung yêu cầu..."
                                    className="bg-light border-start-0"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                        </Col>
                        <Col lg={3} md={5} sm={6}>
                            <Form.Select
                                className="bg-light"
                                value={categoryFilter}
                                onChange={(e) => setCategoryFilter(e.target.value)}
                            >
                                <option value="ALL">Tất cả phân loại</option>
                                {categoryOptions.map((cat) => (
                                    <option key={cat} value={cat}>
                                        {CATEGORY_LABELS[cat]?.label ? `${CATEGORY_LABELS[cat].label} (${cat})` : cat}
                                    </option>
                                ))}
                            </Form.Select>
                        </Col>
                        <Col lg={2} md={4} sm={6}>
                            <Form.Select
                                className="bg-light"
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                            >
                                <option value="ALL">Tất cả trạng thái</option>
                                <option value="PENDING">Chờ xử lý</option>
                                <option value="RESOLVED">Đã xử lý</option>
                                <option value="REJECTED">Đã từ chối</option>
                                <option value="CANCELLED">Đã hủy</option>
                            </Form.Select>
                        </Col>
                        <Col lg={2} md={3} className="text-end">
                            <Button
                                variant="light"
                                className="w-100 fw-semibold border text-secondary"
                                onClick={() => {
                                    setSearchQuery('');
                                    setCategoryFilter('ALL');
                                    setStatusFilter('ALL');
                                }}
                            >
                                <i className="bi bi-arrow-counterclockwise me-1"></i>
                                Xóa lọc
                            </Button>
                        </Col>
                    </Row>
                </Card>

                {/* Tickets Table */}
                <Card className="border-0 shadow-sm rounded-4 bg-white overflow-hidden">
                    <div className="p-3 border-bottom d-flex justify-content-between align-items-center bg-light bg-opacity-50">
                        <span className="fw-bold text-dark d-flex align-items-center gap-2">
                            <i className="bi bi-list-ul text-danger"></i>
                            Danh Sách Phiếu Hỗ Trợ ({filteredTickets.length})
                        </span>
                        <span className="text-muted small">
                            Trang {currentPage} / {totalPages}
                        </span>
                    </div>

                    {loading ? (
                        <div className="text-center py-5">
                            <Spinner animation="border" variant="danger" />
                            <p className="mt-2 text-muted small">Đang tải danh sách phiếu hỗ trợ...</p>
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <Table hover className="align-middle mb-0">
                                <thead className="bg-light text-secondary small text-uppercase">
                                    <tr>
                                        <th className="ps-3" style={{ width: '55px' }}>STT</th>
                                        <th style={{ width: '190px' }}>Mã Phiếu</th>
                                        <th style={{ width: '120px' }}>Mã Người Dùng</th>
                                        <th style={{ width: '185px' }}>Phân Loại</th>
                                        <th>Nội Dung Yêu Cầu</th>
                                        <th style={{ width: '155px' }}>Thời Gian</th>
                                        <th style={{ width: '120px' }}>Trạng Thái</th>
                                        <th className="text-center pe-3" style={{ width: '235px' }}>Thao Tác</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {paginatedTickets.length > 0 ? (
                                        paginatedTickets.map((t, i) => {
                                            const st = String(t.status || 'PENDING').toUpperCase();
                                            const isPending = !t.status || st === 'PENDING' || st === 'OPEN';
                                            const isResolved = st === 'RESOLVED' || st === 'CLOSED';
                                            const isRejected = st === 'REJECTED';
                                            const isEwallet = String(t.category || '').toUpperCase() === 'EWALLET';
                                            const isBusy = processingCode === t.ticketCode;

                                            return (
                                                <tr key={t.ticketCode || t._id || i}>
                                                    <td className="ps-3 text-muted fw-semibold">
                                                        {(currentPage - 1) * pageSize + i + 1}
                                                    </td>
                                                    <td>
                                                        <span className="font-monospace fw-bold text-danger small text-nowrap">
                                                            {t.ticketCode}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <span className="badge bg-primary-subtle text-primary font-monospace">
                                                            {t.userCode}
                                                        </span>
                                                    </td>
                                                    <td>{getCategoryBadge(t.category)}</td>
                                                    <td
                                                        className="small text-dark"
                                                        style={{ whiteSpace: 'normal', wordBreak: 'break-word', minWidth: '220px' }}
                                                    >
                                                        <div>{t.description || t.reason || '---'}</div>
                                                        {t.adminResponse && (
                                                            <div className="mt-2 p-2 rounded-2 bg-light border-start border-3 border-primary text-secondary">
                                                                <strong className="text-primary">Phản hồi QTV:</strong> {t.adminResponse}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="small text-muted text-nowrap">
                                                        {t.createdAt ? new Date(t.createdAt).toLocaleString('vi-VN') : '-'}
                                                    </td>
                                                    <td>
                                                        {isResolved ? (
                                                            <Badge bg="success" className="px-2 py-1 text-nowrap">Đã xử lý</Badge>
                                                        ) : isRejected ? (
                                                            <Badge bg="danger" className="px-2 py-1 text-nowrap">Đã từ chối</Badge>
                                                        ) : st === 'CANCELLED' ? (
                                                            <Badge bg="secondary" className="px-2 py-1 text-nowrap">Đã hủy</Badge>
                                                        ) : (
                                                            <Badge bg="warning" text="dark" className="px-2 py-1 text-nowrap">Chờ xử lý</Badge>
                                                        )}
                                                    </td>
                                                    <td className="text-center pe-3 text-nowrap">
                                                        {isPending ? (
                                                            <div className="d-inline-flex justify-content-center gap-2">
                                                                <Button
                                                                    variant="success"
                                                                    size="sm"
                                                                    disabled={isBusy}
                                                                    className="rounded-3 fw-semibold px-2 py-1 text-nowrap d-inline-flex align-items-center gap-1"
                                                                    onClick={() => openReplyModal(t, 'RESOLVED')}
                                                                    title={isEwallet ? 'Nhập phản hồi, mở khóa ví & hoàn tất phiếu' : 'Nhập phản hồi & hoàn tất phiếu'}
                                                                >
                                                                    <i className={isEwallet ? 'bi bi-unlock-fill' : 'bi bi-check2-circle'}></i>
                                                                    <span>{isEwallet ? 'Mở khóa & Đóng' : 'Xử lý & Phản hồi'}</span>
                                                                </Button>
                                                                <Button
                                                                    variant="outline-danger"
                                                                    size="sm"
                                                                    disabled={isBusy}
                                                                    className="rounded-3 fw-semibold px-2 py-1 text-nowrap d-inline-flex align-items-center gap-1"
                                                                    onClick={() => openReplyModal(t, 'REJECTED')}
                                                                    title="Nhập lý do từ chối yêu cầu này"
                                                                >
                                                                    <i className="bi bi-x-circle-fill"></i>
                                                                    <span>Từ chối</span>
                                                                </Button>
                                                            </div>
                                                        ) : isResolved ? (
                                                            <span className="text-success small fw-bold">
                                                                <i className="bi bi-check-circle-fill me-1"></i>Hoàn tất
                                                            </span>
                                                        ) : isRejected ? (
                                                            <span className="text-danger small fw-bold">
                                                                <i className="bi bi-x-circle-fill me-1"></i>Đã từ chối
                                                            </span>
                                                        ) : (
                                                            <span className="text-secondary small fw-bold">
                                                                <i className="bi bi-dash-circle-fill me-1"></i>Đã hủy
                                                            </span>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    ) : (
                                        <tr>
                                            <td colSpan={8} className="text-center py-5 text-muted">
                                                <i className="bi bi-inbox fs-2 d-block mb-1 text-secondary"></i>
                                                Không tìm thấy phiếu hỗ trợ nào phù hợp
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </Table>
                        </div>
                    )}

                    {totalPages > 1 && (
                        <div className="p-3 border-top d-flex justify-content-end gap-2 bg-light bg-opacity-25">
                            <Button
                                variant="outline-secondary"
                                size="sm"
                                disabled={currentPage <= 1}
                                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            >
                                Trước
                            </Button>
                            <span className="align-self-center small text-muted px-2">
                                {currentPage} / {totalPages}
                            </span>
                            <Button
                                variant="outline-secondary"
                                size="sm"
                                disabled={currentPage >= totalPages}
                                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                            >
                                Sau
                            </Button>
                        </div>
                    )}
                </Card>

                {/* Modal Phản Hồi Bắt Buộc Cho Phiếu Hỗ Trợ */}
                <Modal show={Boolean(replyModalTicket)} onHide={closeReplyModal} centered>
                    <Modal.Header closeButton={!processingCode} className="border-0 pb-0">
                        <Modal.Title className="fw-bold d-flex align-items-center gap-2">
                            <i className={`bi ${replyTargetStatus === 'REJECTED' ? 'bi-x-circle-fill text-danger' : 'bi-reply-fill text-success'}`}></i>
                            <span>
                                {replyTargetStatus === 'REJECTED'
                                    ? `Từ chối phiếu ${replyModalTicket?.ticketCode || ''}`
                                    : `Phản hồi & xử lý phiếu ${replyModalTicket?.ticketCode || ''}`}
                            </span>
                        </Modal.Title>
                    </Modal.Header>
                    <Form onSubmit={handleSubmitReply}>
                        <Modal.Body className="pt-3">
                            {replyModalTicket && (
                                <div className="p-3 rounded-3 bg-light border mb-3 small">
                                    <div className="d-flex justify-content-between align-items-center mb-1">
                                        <span><strong>Người dùng:</strong> {replyModalTicket.userCode}</span>
                                        {getCategoryBadge(replyModalTicket.category)}
                                    </div>
                                    <div className="text-dark">
                                        <strong>Yêu cầu:</strong> {replyModalTicket.description || replyModalTicket.reason || '---'}
                                    </div>
                                </div>
                            )}
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark">
                                    Nội dung phản hồi cho người dùng <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={4}
                                    required
                                    placeholder={
                                        replyTargetStatus === 'REJECTED'
                                            ? 'Nhập lý do từ chối để người dùng biết...'
                                            : 'Nhập kết quả xử lý / hướng dẫn cho người dùng...'
                                    }
                                    value={replyContent}
                                    onChange={(e) => setReplyContent(e.target.value)}
                                />
                            </Form.Group>
                        </Modal.Body>
                        <Modal.Footer className="border-0 pt-0">
                            <Button variant="light" onClick={closeReplyModal} disabled={Boolean(processingCode)}>
                                Hủy
                            </Button>
                            <Button
                                type="submit"
                                variant={replyTargetStatus === 'REJECTED' ? 'danger' : 'success'}
                                className="fw-semibold px-4"
                                disabled={Boolean(processingCode) || !replyContent.trim()}
                            >
                                {processingCode ? (
                                    <Spinner animation="border" size="sm" />
                                ) : replyTargetStatus === 'REJECTED' ? (
                                    'Xác nhận từ chối'
                                ) : String(replyModalTicket?.category || '').toUpperCase() === 'EWALLET' ? (
                                    'Mở khóa ví & Gửi phản hồi'
                                ) : (
                                    'Gửi phản hồi & Hoàn tất'
                                )}
                            </Button>
                        </Modal.Footer>
                    </Form>
                </Modal>
            </Container>
        </div>
    );
};

export default AdminSupportTickets;
