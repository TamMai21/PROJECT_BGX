import React, { useEffect, useState } from 'react';
import { Modal, Button, Form, Row, Col, InputGroup, Alert } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { updateAdminInfo } from '../../services/adminService';
import { logoutUser } from '../../services/userServices';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { logout, fetchUserAccount } from '../../redux/slice/userSlice';
import './ModalEditInfo.scss';

const ModalEditInfo = (props) => {
    const { dataModalFromParent, isShow, onClose, onRefresh } = props;
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [fullName, setFullName] = useState('');
    const [cccdId, setCccdId] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [repassword, setRepassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showRePassword, setShowRePassword] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isShow && dataModalFromParent) {
            setFullName(dataModalFromParent.name || dataModalFromParent.fullName || 'NGUYEN VAN A');
            setCccdId(dataModalFromParent.cccdId || '123123123123');
            setPhoneNumber(dataModalFromParent.phoneNumber || '0123122123');
            setEmail(dataModalFromParent.email || '1fahfik@gmail.com');
            setPassword('');
            setRepassword('');
            setShowPassword(false);
            setShowRePassword(false);
        }
    }, [isShow, dataModalFromParent]);

    const handleSave = async (e) => {
        e.preventDefault();

        if (!fullName.trim()) {
            toast.error('Vui lòng nhập họ và tên!');
            return;
        }

        const regexPhone = /^0\d{9}$/;
        if (phoneNumber && !regexPhone.test(phoneNumber.trim())) {
            toast.error('Số điện thoại phải gồm 10 chữ số và bắt đầu bằng số 0!');
            return;
        }

        const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (email && !regexEmail.test(email.trim())) {
            toast.error('Địa chỉ email không đúng định dạng!');
            return;
        }

        if (password) {
            if (password.length < 6) {
                toast.error('Mật khẩu mới phải có tối thiểu 6 ký tự!');
                return;
            }
            if (password !== repassword) {
                toast.error('Mật khẩu nhập lại không khớp!');
                return;
            }
        }

        try {
            setLoading(true);
            const payload = {
                fullName: fullName.trim(),
                cccdId: cccdId.trim(),
                phoneNumber: phoneNumber.trim(),
                email: email.trim(),
                password: password.trim(),
                oldAdminCode: dataModalFromParent?.adminCode || '22222222'
            };

            const res = await updateAdminInfo(payload);
            if (res && (res.EC === 1 || res.data?.EC === 1 || res.status === 200 || res.ok)) {
                toast.success('Cập nhật hồ sơ quản trị viên thành công!');
                
                if (password) {
                    toast.info('Bạn đã đổi mật khẩu mới. Vui lòng đăng nhập lại.');
                    await logoutUser();
                    dispatch(logout());
                    navigate('/login');
                } else {
                    dispatch(fetchUserAccount());
                    if (onRefresh) onRefresh();
                    onClose();
                }
            } else {
                toast.error(res?.EM || res?.data?.EM || 'Không thể cập nhật hồ sơ, vui lòng thử lại!');
            }
        } catch (err) {
            toast.error('Lỗi khi cập nhật hồ sơ: ' + (err.message || 'Lỗi server'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal show={isShow} onHide={onClose} centered size="lg" className="modal-edit-admin-profile">
            <Modal.Header closeButton className="bg-primary bg-gradient text-white border-0 px-4 py-3">
                <Modal.Title className="fw-bold fs-5 text-white d-flex align-items-center gap-2">
                    <i className="fa fa-user-circle-o fs-4"></i>
                    <span>Cập Nhật Thông Tin Quản Trị Viên</span>
                </Modal.Title>
            </Modal.Header>

            <Form onSubmit={handleSave}>
                <Modal.Body className="p-4 bg-white">
                    {/* Thông tin định danh & liên hệ */}
                    <div className="mb-4">
                        <h6 className="fw-bold text-primary small text-uppercase mb-3 d-flex align-items-center gap-2">
                            <i className="fa fa-id-card-o"></i>
                            1. Thông Tin Cá Nhân & Liên Hệ
                        </h6>
                        <Row className="g-3">
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="small fw-semibold text-secondary mb-1">
                                        Họ và tên <span className="text-danger">*</span>
                                    </Form.Label>
                                    <InputGroup>
                                        <InputGroup.Text className="bg-light border-secondary-subtle">
                                            <i className="fa fa-user text-primary"></i>
                                        </InputGroup.Text>
                                        <Form.Control
                                            type="text"
                                            placeholder="Nhập họ và tên"
                                            value={fullName}
                                            onChange={(e) => setFullName(e.target.value)}
                                            className="border-secondary-subtle fw-semibold"
                                            required
                                        />
                                    </InputGroup>
                                </Form.Group>
                            </Col>

                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="small fw-semibold text-secondary mb-1">
                                        Mã CCCD / CMND
                                    </Form.Label>
                                    <InputGroup>
                                        <InputGroup.Text className="bg-light border-secondary-subtle">
                                            <i className="fa fa-address-card-o text-secondary"></i>
                                        </InputGroup.Text>
                                        <Form.Control
                                            type="text"
                                            placeholder="Nhập số CCCD"
                                            value={cccdId}
                                            onChange={(e) => setCccdId(e.target.value)}
                                            className="border-secondary-subtle font-monospace"
                                        />
                                    </InputGroup>
                                </Form.Group>
                            </Col>

                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="small fw-semibold text-secondary mb-1">
                                        Số điện thoại
                                    </Form.Label>
                                    <InputGroup>
                                        <InputGroup.Text className="bg-light border-secondary-subtle">
                                            <i className="fa fa-phone text-success"></i>
                                        </InputGroup.Text>
                                        <Form.Control
                                            type="text"
                                            placeholder="VD: 0123122123"
                                            value={phoneNumber}
                                            onChange={(e) => setPhoneNumber(e.target.value)}
                                            className="border-secondary-subtle"
                                        />
                                    </InputGroup>
                                </Form.Group>
                            </Col>

                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="small fw-semibold text-secondary mb-1">
                                        Email liên hệ
                                    </Form.Label>
                                    <InputGroup>
                                        <InputGroup.Text className="bg-light border-secondary-subtle">
                                            <i className="fa fa-envelope-o text-danger"></i>
                                        </InputGroup.Text>
                                        <Form.Control
                                            type="email"
                                            placeholder="VD: admin@iuh.edu.vn"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="border-secondary-subtle"
                                        />
                                    </InputGroup>
                                </Form.Group>
                            </Col>
                        </Row>
                    </div>

                    <hr className="my-3 text-secondary-subtle" />

                    {/* Đổi mật khẩu mới (Tùy chọn) */}
                    <div>
                        <div className="d-flex align-items-center justify-content-between mb-2">
                            <h6 className="fw-bold text-primary small text-uppercase mb-0 d-flex align-items-center gap-2">
                                <i className="fa fa-key"></i>
                                2. Thay Đổi Mật Khẩu (Không bắt buộc)
                            </h6>
                            <span className="small text-muted fst-italic">Bỏ trống nếu giữ nguyên</span>
                        </div>
                        <Row className="g-3">
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="small fw-semibold text-secondary mb-1">
                                        Mật khẩu mới
                                    </Form.Label>
                                    <InputGroup>
                                        <Form.Control
                                            type={showPassword ? 'text' : 'password'}
                                            placeholder="Tối thiểu 6 ký tự"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="border-secondary-subtle"
                                        />
                                        <Button
                                            variant="outline-secondary"
                                            className="border-secondary-subtle"
                                            onClick={() => setShowPassword(!showPassword)}
                                            type="button"
                                        >
                                            {showPassword ? <FaEyeSlash /> : <FaEye />}
                                        </Button>
                                    </InputGroup>
                                </Form.Group>
                            </Col>

                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="small fw-semibold text-secondary mb-1">
                                        Xác nhận mật khẩu mới
                                    </Form.Label>
                                    <InputGroup>
                                        <Form.Control
                                            type={showRePassword ? 'text' : 'password'}
                                            placeholder="Nhập lại mật khẩu mới"
                                            value={repassword}
                                            onChange={(e) => setRepassword(e.target.value)}
                                            className="border-secondary-subtle"
                                        />
                                        <Button
                                            variant="outline-secondary"
                                            className="border-secondary-subtle"
                                            onClick={() => setShowRePassword(!showRePassword)}
                                            type="button"
                                        >
                                            {showRePassword ? <FaEyeSlash /> : <FaEye />}
                                        </Button>
                                    </InputGroup>
                                </Form.Group>
                            </Col>
                        </Row>

                        {password && (
                            <Alert variant="warning" className="small py-2 px-3 mt-3 mb-0 rounded-3 border-warning-subtle">
                                <i className="fa fa-exclamation-triangle me-1"></i>
                                <strong>Lưu ý:</strong> Khi bạn thay đổi mật khẩu, hệ thống sẽ đăng xuất để bạn đăng nhập lại bằng mật khẩu mới.
                            </Alert>
                        )}
                    </div>
                </Modal.Body>

                <Modal.Footer className="bg-light border-top p-3 px-4 d-flex justify-content-end gap-2">
                    <Button variant="outline-secondary" className="rounded-3 px-4 fw-medium" onClick={onClose} disabled={loading}>
                        Hủy bỏ
                    </Button>
                    <Button variant="primary" type="submit" className="rounded-3 px-4 fw-bold shadow-sm d-flex align-items-center gap-2" disabled={loading}>
                        {loading ? (
                            <>
                                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                                <span>Đang lưu...</span>
                            </>
                        ) : (
                            <>
                                <i className="fa fa-check fs-6"></i>
                                <span>Lưu Thay Đổi</span>
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default ModalEditInfo;
