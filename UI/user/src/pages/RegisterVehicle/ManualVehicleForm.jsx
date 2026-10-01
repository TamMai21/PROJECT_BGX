import { useState } from "react";
import { handdleRegisterVehicle } from "../../services/userServices";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import { Form, Button, Row, Col, Alert } from "react-bootstrap";

function ManualVehicleForm({ data, setData }) {
    const [isUploading, setIsUploading] = useState(false);
    const [uploadStatus, setUploadStatus] = useState({});
    const user = useSelector(state => state.user);
    const navigate = useNavigate();

    const handleImageChange = (e, field) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            const imageUrl = URL.createObjectURL(file);
            setData((prev) => ({
                ...prev,
                [field]: imageUrl,
                [`${field}File`]: file,
            }));
        } catch (error) {
            console.error("Error handling image:", error);
            setUploadStatus({
                message: "Lỗi xử lý tệp hình ảnh. Vui lòng chọn lại tệp ảnh.",
                type: "error",
            });
        }
    };

    const handleUpload = async (e) => {
        if (e) e.preventDefault();

        if (!data.frontImageFile || !data.backImageFile || !data.plateImageFile) {
            setUploadStatus({
                message: "Vui lòng tải lên đầy đủ 3 ảnh (Mặt trước cà vẹt, Mặt sau cà vẹt và Biển số xe) trước khi đăng ký.",
                type: "warning",
            });
            return;
        }

        if (!data.licensePlate || !data.brand) {
            setUploadStatus({
                message: "Vui lòng điền đầy đủ Biển số xe và Nhãn hiệu.",
                type: "warning",
            });
            return;
        }

        try {
            setIsUploading(true);
            setUploadStatus({ message: "Đang gửi dữ liệu đăng ký...", type: "info" });

            const formData = new FormData();
            formData.append('front_image', data.frontImageFile);
            formData.append('back_image', data.backImageFile);
            formData.append('plate_image', data.plateImageFile);

            const userCode = user?.userData?.userCode 
                || user?.userData?.userData?.userCode 
                || user?.account?.userCode 
                || '';

            formData.append('userCode', userCode);
            formData.append('ownerName', data.ownerName || '');
            formData.append('address', data.address || '');
            formData.append('engineNumber', data.engineNumber || '');
            formData.append('chassisNumber', data.chassisNumber || '');
            formData.append('brand', data.brand || '');
            formData.append('modelCode', data.modelCode || '');
            formData.append('color', data.color || '');
            formData.append('capacity', data.capacity || '');
            formData.append('licensePlate', data.licensePlate || '');
            formData.append('firstRegistrationDate', data.firstRegistrationDate || '');
            formData.append('issuingAuthority', data.issuingAuthority || '');
            formData.append('issuedDate', data.issuedDate || '');

            let response = await handdleRegisterVehicle(formData);

            if (response && response.ok) {
                setUploadStatus({
                    message: "Đăng ký phương tiện thành công! Đang chuyển hướng về trang danh sách xe...",
                    type: "success",
                });
                toast.success(response.message || "Đăng ký thành công!");
                setTimeout(() => {
                    navigate('/user/vehicles');
                }, 1500);
            } else {
                setUploadStatus({
                    message: response?.message || "Đăng ký thất bại. Vui lòng kiểm tra lại thông tin.",
                    type: "error",
                });
            }
        } catch (error) {
            console.error("Upload error:", error);
            setUploadStatus({
                message: `Lỗi đăng ký: ${error.message}`,
                type: "error",
            });
        } finally {
            setIsUploading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    return (
        <div className="manual-vehicle-form">
            {uploadStatus.message && (
                <Alert
                    variant={
                        uploadStatus.type === "success"
                            ? "success"
                            : uploadStatus.type === "warning"
                            ? "warning"
                            : uploadStatus.type === "info"
                            ? "info"
                            : "danger"
                    }
                    dismissible
                    onClose={() => setUploadStatus({})}
                    className="rounded-3 shadow-sm mb-4"
                >
                    {uploadStatus.message}
                </Alert>
            )}

            <Form onSubmit={handleUpload}>
                {/* Vehicle Information Fields */}
                <h5 className="fw-bold text-dark mb-3 d-flex align-items-center gap-2">
                    <i className="bi bi-card-checklist text-primary"></i>
                    1. Thông tin phương tiện & Giấy đăng ký
                </h5>

                <Row className="g-3 mb-4">
                    <Col md={6} lg={4}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-secondary small">Biển số xe *</Form.Label>
                            <Form.Control
                                type="text"
                                name="licensePlate"
                                placeholder="VD: 59B1-12345"
                                value={data.licensePlate || ""}
                                onChange={handleChange}
                                className="bg-light font-monospace fw-bold"
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6} lg={4}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-secondary small">Nhãn hiệu xe *</Form.Label>
                            <Form.Control
                                type="text"
                                name="brand"
                                placeholder="VD: Honda, Yamaha, Toyota..."
                                value={data.brand || ""}
                                onChange={handleChange}
                                className="bg-light"
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6} lg={4}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-secondary small">Tên chủ xe</Form.Label>
                            <Form.Control
                                type="text"
                                name="ownerName"
                                placeholder="Tên chủ phương tiện..."
                                value={data.ownerName || ""}
                                onChange={handleChange}
                                className="bg-light"
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6} lg={4}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-secondary small">Mã Model</Form.Label>
                            <Form.Control
                                type="text"
                                name="modelCode"
                                placeholder="VD: SH 150i, Wave Alpha..."
                                value={data.modelCode || ""}
                                onChange={handleChange}
                                className="bg-light"
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6} lg={4}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-secondary small">Màu sơn</Form.Label>
                            <Form.Control
                                type="text"
                                name="color"
                                placeholder="Màu sắc xe..."
                                value={data.color || ""}
                                onChange={handleChange}
                                className="bg-light"
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6} lg={4}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-secondary small">Dung tích (cc)</Form.Label>
                            <Form.Control
                                type="text"
                                name="capacity"
                                placeholder="VD: 150"
                                value={data.capacity || ""}
                                onChange={handleChange}
                                className="bg-light"
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6} lg={4}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-secondary small">Số máy</Form.Label>
                            <Form.Control
                                type="text"
                                name="engineNumber"
                                placeholder="Số máy đăng ký..."
                                value={data.engineNumber || ""}
                                onChange={handleChange}
                                className="bg-light"
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6} lg={4}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-secondary small">Số khung</Form.Label>
                            <Form.Control
                                type="text"
                                name="chassisNumber"
                                placeholder="Số khung đăng ký..."
                                value={data.chassisNumber || ""}
                                onChange={handleChange}
                                className="bg-light"
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6} lg={4}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-secondary small">Địa chỉ đăng ký</Form.Label>
                            <Form.Control
                                type="text"
                                name="address"
                                placeholder="Địa chỉ trên cà vẹt xe..."
                                value={data.address || ""}
                                onChange={handleChange}
                                className="bg-light"
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6} lg={4}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-secondary small">Ngày đăng ký đầu tiên</Form.Label>
                            <Form.Control
                                type="date"
                                name="firstRegistrationDate"
                                value={data.firstRegistrationDate || ""}
                                onChange={handleChange}
                                className="bg-light"
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6} lg={4}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-secondary small">Cơ quan cấp đăng ký</Form.Label>
                            <Form.Control
                                type="text"
                                name="issuingAuthority"
                                placeholder="Công an Tỉnh/Thành phố..."
                                value={data.issuingAuthority || ""}
                                onChange={handleChange}
                                className="bg-light"
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6} lg={4}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-secondary small">Ngày cấp đăng ký</Form.Label>
                            <Form.Control
                                type="date"
                                name="issuedDate"
                                value={data.issuedDate || ""}
                                onChange={handleChange}
                                className="bg-light"
                            />
                        </Form.Group>
                    </Col>
                </Row>

                {/* Upload Image Section */}
                <h5 className="fw-bold text-dark mb-3 d-flex align-items-center gap-2 border-top pt-4">
                    <i className="bi bi-camera text-primary"></i>
                    2. Tải lên tệp hình ảnh giấy tờ & biển số xe *
                </h5>

                <Row className="g-4 mb-4 text-center">
                    <Col md={4}>
                        <div className="image-upload-card p-3 border rounded-3 bg-light text-center h-100">
                            <label className="fw-semibold text-dark small d-block mb-2">
                                <i className="bi bi-card-image text-primary me-1"></i> Mặt trước cà vẹt xe
                            </label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleImageChange(e, "frontImage")}
                                className="form-control mb-2"
                            />
                            {data.frontImage ? (
                                <img
                                    src={data.frontImage}
                                    alt="Mặt trước"
                                    className="img-thumbnail rounded-3 shadow-sm border"
                                    style={{ width: "100%", maxHeight: "140px", objectFit: "cover" }}
                                />
                            ) : (
                                <div className="image-placeholder py-4 border rounded-3 bg-white text-muted small">
                                    Chưa chọn tệp ảnh
                                </div>
                            )}
                        </div>
                    </Col>

                    <Col md={4}>
                        <div className="image-upload-card p-3 border rounded-3 bg-light text-center h-100">
                            <label className="fw-semibold text-dark small d-block mb-2">
                                <i className="bi bi-card-image text-primary me-1"></i> Mặt sau cà vẹt xe
                            </label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleImageChange(e, "backImage")}
                                className="form-control mb-2"
                            />
                            {data.backImage ? (
                                <img
                                    src={data.backImage}
                                    alt="Mặt sau"
                                    className="img-thumbnail rounded-3 shadow-sm border"
                                    style={{ width: "100%", maxHeight: "140px", objectFit: "cover" }}
                                />
                            ) : (
                                <div className="image-placeholder py-4 border rounded-3 bg-white text-muted small">
                                    Chưa chọn tệp ảnh
                                </div>
                            )}
                        </div>
                    </Col>

                    <Col md={4}>
                        <div className="image-upload-card p-3 border rounded-3 bg-light text-center h-100">
                            <label className="fw-semibold text-dark small d-block mb-2">
                                <i className="bi bi-person-square text-primary me-1"></i> Ảnh Biển số xe
                            </label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleImageChange(e, "plateImage")}
                                className="form-control mb-2"
                            />
                            {data.plateImage ? (
                                <img
                                    src={data.plateImage}
                                    alt="Biển số"
                                    className="img-thumbnail rounded-3 shadow-sm border"
                                    style={{ width: "100%", maxHeight: "140px", objectFit: "cover" }}
                                />
                            ) : (
                                <div className="image-placeholder py-4 border rounded-3 bg-white text-muted small">
                                    Chưa chọn tệp ảnh
                                </div>
                            )}
                        </div>
                    </Col>
                </Row>

                {/* Submit Action */}
                <div className="text-center border-top pt-4">
                    <Button
                        type="submit"
                        variant="success"
                        size="lg"
                        disabled={isUploading}
                        className="rounded-3 px-5 py-3 fw-bold shadow-sm"
                    >
                        {isUploading ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                Đang gửi dữ liệu đăng ký...
                            </>
                        ) : (
                            <>
                                <i className="bi bi-check-circle-fill me-2 fs-5"></i>
                                Gửi đăng ký phương tiện
                            </>
                        )}
                    </Button>
                </div>
            </Form>
        </div>
    );
}

export default ManualVehicleForm;