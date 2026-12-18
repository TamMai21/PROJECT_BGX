import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Container, Card, Table, Badge, Button, Modal, Form, Spinner } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { createSupportTicket, getSupportTickets, cancelSupportTicket } from '../../services/chatServices';
import './UserSupportTickets.css';

const UserSupportTickets = () => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('ALL');

  // Create Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [category, setCategory] = useState('EWALLET');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const res = await getSupportTickets();
      if (res && res.data && Array.isArray(res.data.DT)) {
        setTickets(res.data.DT);
      } else if (Array.isArray(res?.data)) {
        setTickets(res.data);
      } else {
        setTickets([]);
      }
    } catch (err) {
      console.error('Error fetching support tickets:', err);
      toast.error('Không thể tải danh sách phiếu hỗ trợ');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!description.trim() || description.length < 5) {
      toast.warning('Nội dung sự cố phải từ 5 ký tự trở lên.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createSupportTicket(category, description);
      if (res && res.ok) {
        toast.success('Đã gửi phiếu hỗ trợ thành công! Ban quản trị sẽ phản hồi sớm nhất.');
        setShowCreateModal(false);
        setDescription('');
        setCategory('EWALLET');
        fetchTickets();
      } else {
        toast.error(res?.message || 'Gửi phiếu hỗ trợ thất bại.');
      }
    } catch (err) {
      console.error('Error creating ticket:', err);
      toast.error('Lỗi khi gửi phiếu hỗ trợ.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelTicket = async (ticketCode) => {
    if (!window.confirm(`Bạn có chắc chắn muốn HỦY phiếu hỗ trợ ${ticketCode}?`)) return;

    try {
      const res = await cancelSupportTicket(ticketCode);
      if (res && res.ok) {
        toast.info('Đã hủy phiếu hỗ trợ thành công.');
        fetchTickets();
      } else {
        toast.error(res?.message || 'Không thể hủy phiếu hỗ trợ.');
      }
    } catch (err) {
      console.error('Error canceling ticket:', err);
      toast.error('Lỗi khi hủy phiếu hỗ trợ.');
    }
  };

  const filteredTickets = tickets.filter(t => {
    if (filterStatus === 'ALL') return true;
    const isPending = !t.status || t.status === 'PENDING' || t.status === 'OPEN';
    if (filterStatus === 'PENDING') return isPending;
    return t.status === filterStatus;
  });

  const getCategoryBadge = (cat) => {
    switch (cat) {
      case 'EWALLET':
        return <Badge bg="primary-subtle" className="text-primary border border-primary-subtle px-2.5 py-1.5 fw-semibold"><i className="bi bi-wallet2 me-1"></i>Ví điện tử</Badge>;
      case 'RFID':
        return <Badge bg="info-subtle" className="text-info-emphasis border border-info-subtle px-2.5 py-1.5 fw-semibold"><i className="bi bi-card-heading me-1"></i>Thẻ RFID</Badge>;
      case 'PLATE_RECOGNITION':
        return <Badge bg="warning-subtle" className="text-warning-emphasis border border-warning-subtle px-2.5 py-1.5 fw-semibold"><i className="bi bi-camera me-1"></i>Biển số xe</Badge>;
      case 'VEHICLE':
        return <Badge bg="dark-subtle" className="text-dark border px-2.5 py-1.5 fw-semibold"><i className="bi bi-car-front me-1"></i>Phương tiện</Badge>;
      case 'PARKING_HISTORY':
        return <Badge bg="secondary-subtle" className="text-secondary-emphasis border border-secondary-subtle px-2.5 py-1.5 fw-semibold"><i className="bi bi-clock-history me-1"></i>Lịch sử gửi xe</Badge>;
      default:
        return <Badge bg="light" className="text-dark border px-2.5 py-1.5 fw-semibold"><i className="bi bi-tag me-1"></i>Khác</Badge>;
    }
  };

  const renderStatusPill = (st) => {
    if (st === 'RESOLVED' || st === 'CLOSED') {
      return (
        <span className="ticket-status-pill status-resolved">
          <span className="status-dot"></span> Đã xử lý
        </span>
      );
    }
    if (st === 'REJECTED') {
      return (
        <span className="ticket-status-pill status-rejected">
          <span className="status-dot"></span> Từ chối
        </span>
      );
    }
    if (st === 'CANCELLED') {
      return (
        <span className="ticket-status-pill status-cancelled">
          <span className="status-dot"></span> Đã hủy
        </span>
      );
    }
    return (
      <span className="ticket-status-pill status-pending">
        <span className="status-dot"></span> Chờ xử lý
      </span>
    );
  };

  return (
    <div className="user-support-tickets-page py-4">
      <Helmet>
        <title>Phiếu Hỗ Trợ Của Tôi | IUH Parking</title>
      </Helmet>

      <Container>
        {/* Banner Card */}
        <Card className="border-0 shadow-md rounded-4 mb-4 support-banner-card text-white p-4">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 position-relative" style={{ zIndex: 2 }}>
            <div>
              <h3 className="fw-bold mb-1 d-flex align-items-center gap-2">
                <i className="bi bi-headset text-primary fs-2"></i> Phiếu Hỗ Trợ Dịch Vụ
              </h3>
              <p className="mb-0 text-white-50">Gửi yêu cầu trợ giúp đến Ban quản trị & theo dõi tiến độ xử lý sự cố trực tuyến</p>
            </div>
            <Button
              variant="light"
              className="fw-bold rounded-pill px-4 py-2.5 text-primary shadow-sm d-flex align-items-center gap-2"
              onClick={() => setShowCreateModal(true)}
            >
              <i className="bi bi-plus-lg fs-6"></i>
              <span>Gửi Phiếu Hỗ Trợ Mới</span>
            </Button>
          </div>
        </Card>

        {/* Filter Controls Bar */}
        <Card className="border-0 shadow-sm rounded-4 p-3 mb-4 bg-white">
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
            <div className="d-flex align-items-center gap-2 text-secondary fw-semibold small">
              <i className="bi bi-funnel-fill text-primary"></i>
              <span>Lọc danh sách phiếu:</span>
            </div>
            <div className="filter-tab-container">
              {[
                { label: 'Tất cả', val: 'ALL' },
                { label: 'Chờ xử lý', val: 'PENDING' },
                { label: 'Đã xử lý', val: 'RESOLVED' },
                { label: 'Từ chối', val: 'REJECTED' },
                { label: 'Đã hủy', val: 'CANCELLED' }
              ].map(item => (
                <button
                  key={item.val}
                  className={`filter-tab-btn ${filterStatus === item.val ? 'active' : ''}`}
                  onClick={() => setFilterStatus(item.val)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Tickets Table */}
        <Card className="border-0 shadow-sm rounded-4 p-4 bg-white">
          {loading ? (
            <div className="text-center py-5">
              <Spinner animation="border" variant="primary" />
              <p className="mt-2 text-muted">Đang tải danh sách phiếu hỗ trợ...</p>
            </div>
          ) : filteredTickets.length > 0 ? (
            <div className="table-responsive">
              <Table hover className="align-middle modern-ticket-table mb-0">
                <thead>
                  <tr>
                    <th style={{ minWidth: '170px' }}>Mã Phiếu</th>
                    <th style={{ width: '140px' }}>Phân Loại</th>
                    <th style={{ minWidth: '240px' }}>Nội Dung Sự Cố</th>
                    <th style={{ minWidth: '240px' }}>Phản Hồi Quản Trị</th>
                    <th style={{ width: '160px' }}>Thời Gian Tạo</th>
                    <th style={{ width: '140px' }}>Trạng Thái</th>
                    <th className="text-center" style={{ width: '150px' }}>Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets.map((t) => {
                    const isPending = !t.status || t.status === 'PENDING' || t.status === 'OPEN';
                    return (
                      <tr key={t.ticketCode || t._id}>
                        <td>
                          <span className="badge bg-primary-subtle text-primary font-monospace fs-6 px-2.5 py-1.5 border border-primary-subtle fw-bold">
                            {t.ticketCode}
                          </span>
                        </td>
                        <td>{getCategoryBadge(t.category)}</td>
                        <td>
                          <p className="mb-0 text-dark fs-6" style={{ lineHeight: '1.5' }}>{t.description}</p>
                        </td>
                        <td>
                          {t.adminResponse ? (
                            <div className="p-2 rounded-3 bg-light border-start border-3 border-primary">
                              <p className="mb-1 text-dark small" style={{ lineHeight: '1.45', whiteSpace: 'pre-wrap' }}>
                                {t.adminResponse}
                              </p>
                              {t.respondedAt && (
                                <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                                  Phản hồi lúc: {new Date(t.respondedAt).toLocaleString('vi-VN')}
                                </span>
                              )}
                            </div>
                          ) : isPending ? (
                            <span className="text-muted small fst-italic">Đang chờ quản trị viên phản hồi...</span>
                          ) : (
                            <span className="text-muted small fst-italic">Chưa có nội dung phản hồi</span>
                          )}
                        </td>
                        <td className="small text-secondary">
                          <i className="bi bi-clock me-1 text-muted"></i>
                          {t.createdAt ? new Date(t.createdAt).toLocaleString('vi-VN') : '-'}
                        </td>
                        <td>{renderStatusPill(t.status)}</td>
                        <td className="text-center">
                          {isPending ? (
                            <Button
                              variant="outline-danger"
                              size="sm"
                              className="rounded-pill fw-semibold px-3 py-1 shadow-xs"
                              onClick={() => handleCancelTicket(t.ticketCode)}
                            >
                              <i className="bi bi-x-circle me-1"></i> Hủy phiếu
                            </Button>
                          ) : (
                            <Button
                              variant="outline-primary"
                              size="sm"
                              className="rounded-pill fw-semibold px-3 py-1 shadow-xs text-nowrap"
                              onClick={() => setSelectedTicket(t)}
                            >
                              <i className="bi bi-eye me-1"></i> Xem chi tiết
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-5 text-muted">
              <i className="bi bi-inbox fs-1 d-block mb-2 text-secondary opacity-40"></i>
              <p className="mb-0 fw-semibold text-secondary">Hiện tại không có phiếu hỗ trợ nào trong mục này</p>
            </div>
          )}
        </Card>

        {/* Modal Create Support Ticket */}
        <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} centered className="rounded-4">
          <Modal.Header closeButton className="border-0 pb-0">
            <Modal.Title className="fw-bold text-primary d-flex align-items-center gap-2">
              <i className="bi bi-headset fs-4"></i> Tạo Phiếu Hỗ Trợ Sự Cố
            </Modal.Title>
          </Modal.Header>
          <Form onSubmit={handleCreateTicket}>
            <Modal.Body className="pt-3">
              <Form.Group className="mb-3">
                <Form.Label className="fw-semibold text-dark">Danh mục sự cố</Form.Label>
                <Form.Select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="rounded-3 border-secondary-subtle py-2 fw-medium"
                >
                  <option value="EWALLET">Ví điện tử (Mở khóa ví / nạp tiền / chuyển tiền)</option>
                  <option value="PLATE_RECOGNITION">Lỗi đọc/nhận diện biển số xe</option>
                  <option value="RFID">Sự cố thẻ xe RFID</option>
                  <option value="PARKING_HISTORY">Lỗi lịch sử ra vào bãi đỗ</option>
                  <option value="VEHICLE">Đăng ký / Đổi phương tiện</option>
                  <option value="OTHER">Khác</option>
                </Form.Select>
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label className="fw-semibold text-dark">Mô tả chi tiết sự cố / Yêu cầu</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={4}
                  placeholder="Vui lòng mô tả chi tiết sự cố bạn đang gặp phải để Ban quản trị hỗ trợ xử lý nhanh nhất..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="rounded-3 border-secondary-subtle"
                  required
                />
              </Form.Group>
            </Modal.Body>
            <Modal.Footer className="border-0 pt-0">
              <Button variant="light" className="rounded-pill px-4 fw-semibold" onClick={() => setShowCreateModal(false)}>
                Hủy bỏ
              </Button>
              <Button variant="primary" type="submit" className="rounded-pill px-4 fw-bold shadow-sm" disabled={submitting}>
                {submitting ? <Spinner animation="border" size="sm" /> : 'Gửi Phiếu Hỗ Trợ'}
              </Button>
            </Modal.Footer>
          </Form>
        </Modal>
        {/* Modal Ticket Detail & Admin Response */}
        <Modal show={Boolean(selectedTicket)} onHide={() => setSelectedTicket(null)} centered className="rounded-4">
          <Modal.Header closeButton className="border-0 pb-0">
            <Modal.Title className="fw-bold text-primary d-flex align-items-center gap-2">
              <i className="bi bi-chat-left-text fs-4"></i>
              <span>Chi Tiết Phiếu Hỗ Trợ</span>
            </Modal.Title>
          </Modal.Header>
          {selectedTicket && (
            <>
              <Modal.Body className="pt-3">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                  <span className="badge bg-primary-subtle text-primary font-monospace fs-6 px-3 py-2 border border-primary-subtle">
                    {selectedTicket.ticketCode}
                  </span>
                  <div className="d-flex align-items-center gap-2">
                    {getCategoryBadge(selectedTicket.category)}
                    {renderStatusPill(selectedTicket.status)}
                  </div>
                </div>

                <div className="mb-3 p-3 rounded-3 bg-light border">
                  <div className="small fw-semibold text-secondary mb-1">Nội dung bạn đã gửi:</div>
                  <div className="text-dark" style={{ whiteSpace: 'pre-wrap' }}>
                    {selectedTicket.description}
                  </div>
                  <div className="text-muted mt-2" style={{ fontSize: '0.8rem' }}>
                    Gửi lúc: {selectedTicket.createdAt ? new Date(selectedTicket.createdAt).toLocaleString('vi-VN') : '-'}
                  </div>
                </div>

                <div className="p-3 rounded-3 bg-primary bg-opacity-10 border border-primary-subtle">
                  <div className="small fw-bold text-primary mb-1">
                    <i className="bi bi-person-check-fill me-1"></i>Phản hồi từ Ban quản trị:
                  </div>
                  <div className="text-dark" style={{ whiteSpace: 'pre-wrap' }}>
                    {selectedTicket.adminResponse || 'Chưa có nội dung phản hồi từ quản trị viên.'}
                  </div>
                  {selectedTicket.respondedAt && (
                    <div className="text-secondary mt-2" style={{ fontSize: '0.8rem' }}>
                      Phản hồi lúc: {new Date(selectedTicket.respondedAt).toLocaleString('vi-VN')}
                    </div>
                  )}
                </div>
              </Modal.Body>
              <Modal.Footer className="border-0 pt-0">
                <Button variant="secondary" className="rounded-pill px-4 fw-semibold" onClick={() => setSelectedTicket(null)}>
                  Đóng
                </Button>
              </Modal.Footer>
            </>
          )}
        </Modal>
      </Container>
    </div>
  );
};

export default UserSupportTickets;
