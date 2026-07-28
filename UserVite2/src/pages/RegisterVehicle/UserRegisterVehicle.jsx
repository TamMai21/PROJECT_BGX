import { useState } from "react";
import ManualVehicleForm from "./ManualVehicleForm";
import UploadVehicleImages from "./UploadVehicleImages";
import { Button, Modal, Badge } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import "./RegisterVehicle.css";

function UserRegisterVehicle() {
    const [mode, setMode] = useState("manual"); // "manual" | "upload"
    const [formData, setFormData] = useState({});
    const [showModal, setShowModal] = useState(false);
    const navigate = useNavigate();

    return (
        <div className="register-vehicle-page py-4">
            <div className="container">
                {/* Header Card */}
                <div className="page-header-card mb-4 p-4 rounded-4 shadow-sm bg-white border d-flex justify-content-between align-items-center flex-wrap gap-3">
                    <div>
                        <button
                            className="btn btn-outline-secondary btn-sm mb-2 rounded-pill px-3"
                            onClick={() => navigate("/user/vehicles")}
                        >
                            <i className="bi bi-arrow-left me-1"></i> Quay lại danh sách
                        </button>
                        <h3 className="fw-bold text-dark mb-1 d-flex align-items-center gap-2">
                            <i className="bi bi-file-earmark-plus text-primary"></i>
                            Đăng ký phương tiện giao thông
                        </h3>
                        <p className="text-muted mb-0 small">
                            Nhập thông tin giấy tờ xe (Cà vẹt) hoặc tải ảnh để hệ thống tự động trích xuất thông tin
                        </p>
                    </div>
                    <Badge bg="primary-subtle" className="text-primary px-3 py-2 rounded-pill fw-semibold border border-primary-subtle">
                        SmartPark Registration
                    </Badge>
                </div>

                {/* Form Wrapper Card */}
                <div className="card shadow-sm border-0 rounded-4 overflow-hidden bg-white mb-4">
                    {/* Navigation Tabs */}
                    <div className="card-header bg-white border-bottom p-3 p-md-4">
                        <div className="nav nav-pills custom-register-pills gap-2">
                            <button
                                className={`nav-link px-4 py-2 rounded-3 fw-bold d-flex align-items-center gap-2 ${mode === "manual" ? "active bg-primary text-white" : "bg-light text-secondary border"}`}
                                onClick={() => setMode("manual")}
                            >
                                <i className="bi bi-pencil-square fs-5"></i>
                                Nhập thông tin thủ công
                            </button>
                            <button
                                className={`nav-link px-4 py-2 rounded-3 fw-bold d-flex align-items-center gap-2 ${mode === "upload" ? "active bg-primary text-white" : "bg-light text-secondary border"}`}
                                onClick={() => setMode("upload")}
                            >
                                <i className="bi bi-camera-fill fs-5"></i>
                                Quét tự động từ ảnh cà vẹt (OCR)
                            </button>
                        </div>
                    </div>

                    {/* Active Form Component */}
                    <div className="card-body p-3 p-md-4">
                        {mode === "upload" && (
                            <UploadVehicleImages data={formData} setData={setFormData} />
                        )}
                        {mode === "manual" && (
                            <ManualVehicleForm data={formData} setData={setFormData} />
                        )}
                    </div>
                </div>

                {/* Confirm Modal */}
                {showModal && (
                    <Modal show={showModal} onHide={() => setShowModal(false)} centered size="lg" className="modal-edit">
                        <Modal.Header closeButton className="bg-light">
                            <Modal.Title className="fw-bold fs-5 text-dark d-flex align-items-center gap-2">
                                <i className="bi bi-check-circle-fill text-success"></i>
                                Xác nhận thông tin đăng ký
                            </Modal.Title>
                        </Modal.Header>
                        <Modal.Body className="p-4">
                            <div className="alert alert-info border-0 rounded-3 mb-3">
                                Vui lòng kiểm tra lại toàn bộ dữ liệu phương tiện trước khi gửi xác nhận.
                            </div>
                            <div className="bg-light p-3 rounded-3 border" style={{ maxHeight: "350px", overflowY: "auto" }}>
                                <pre className="mb-0 text-dark font-monospace small">
                                    {JSON.stringify(formData, null, 2)}
                                </pre>
                            </div>
                        </Modal.Body>
                        <Modal.Footer>
                            <Button variant="secondary" className="rounded-3 px-4" onClick={() => setShowModal(false)}>
                                Hủy bỏ
                            </Button>
                            <Button
                                variant="primary"
                                className="rounded-3 px-4 fw-bold"
                                onClick={() => {
                                    setShowModal(false);
                                    navigate("/user/vehicles");
                                }}
                            >
                                Xác nhận và gửi
                            </Button>
                        </Modal.Footer>
                    </Modal>
                )}
            </div>
        </div>
    );
}

export default UserRegisterVehicle;
