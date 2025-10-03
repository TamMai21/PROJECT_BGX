import { useState } from "react";
import ManualVehicleForm from "./ManualVehicleForm";
import UploadVehicleImages from "./UploadVehicleImages";
import "bootstrap/dist/css/bootstrap.min.css";

function UserRegisterVehicle() {
    const [mode, setMode] = useState(null); // "upload" | "manual"
    const [formData, setFormData] = useState({});
    const [showModal, setShowModal] = useState(false);

    const handleConfirm = () => {
        setShowModal(true);
    };

    return (
        <div className="container my-4 p-4 bg-light rounded shadow">
            <h2 className="mb-4 fw-bold text-dark">Đăng ký phương tiện</h2>

            {/* Chọn chế độ */}
            <div className="d-flex gap-3 mb-4">
                <button
                    className={`btn ${mode === "upload" ? "btn-primary" : "btn-outline-secondary"}`}
                    onClick={() => setMode("upload")}
                >
                    📷 Tải lên ảnh
                </button>
                <button
                    className={`btn ${mode === "manual" ? "btn-primary" : "btn-outline-secondary"}`}
                    onClick={() => setMode("manual")}
                >
                    ✍️ Nhập thủ công
                </button>
            </div>

            {/* Hiển thị component con */}
            {mode === "upload" && (
                <UploadVehicleImages data={formData} setData={setFormData} />
            )}
            {mode === "manual" && (
                <ManualVehicleForm data={formData} setData={setFormData} />
            )}

            {/* Nút xác nhận */}
            {mode && (
                <div className="mt-4">
                    <button
                        className="btn btn-success"
                        onClick={handleConfirm}
                    >
                        ✅ Xác nhận
                    </button>
                </div>
            )}

            {/* Modal hiển thị thông tin */}
            {showModal && (
                <div className="modal d-block" tabIndex="-1">
                    <div className="modal-dialog modal-lg">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">📑 Xác nhận thông tin</h5>
                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() => setShowModal(false)}
                                ></button>
                            </div>
                            <div className="modal-body">
                                <pre className="bg-light p-3 rounded" style={{ maxHeight: "400px", overflowY: "auto" }}>
                                    {JSON.stringify(formData, null, 2)}
                                </pre>
                            </div>
                            <div className="modal-footer">
                                <button
                                    className="btn btn-secondary"
                                    onClick={() => setShowModal(false)}
                                >
                                    ❌ Đóng
                                </button>
                                <button
                                    className="btn btn-primary"
                                    onClick={() => {
                                        setShowModal(false);
                                        alert("Hoàn tất đăng ký!");
                                    }}
                                >
                                    ✅ Hoàn tất
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default UserRegisterVehicle;
