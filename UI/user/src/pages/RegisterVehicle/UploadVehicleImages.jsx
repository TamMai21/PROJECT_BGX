import { useState } from "react";
import { Row, Col, Alert, Button, ProgressBar } from "react-bootstrap";

function UploadVehicleImages({ data, setData }) {
    const [isProcessing, setIsProcessing] = useState(false);
    const [uploadStatus, setUploadStatus] = useState({});

    const convertToBase64 = (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result);
            reader.onerror = (error) => reject(error);
        });
    };

    const callOCRAPI = async (images) => {
        try {
            setIsProcessing(true);
            setUploadStatus({ message: "Hệ thống đang trích xuất dữ liệu từ ảnh (OCR)...", type: "info" });

            const response = await fetch('http://localhost:5000/api/extract-vehicle-info', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(images),
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const result = await response.json();

            if (result.success) {
                setData((prev) => ({
                    ...prev,
                    ...result.data,
                }));

                setUploadStatus({
                    message: result.data.plateMatched
                        ? "Trích xuất thông tin thành công! Biển số xe hoàn toàn trùng khớp."
                        : "Trích xuất hoàn tất! Hãy kiểm tra lại thông tin nếu biển số có sự chênh lệch.",
                    type: result.data.plateMatched ? "success" : "warning"
                });
            } else {
                throw new Error(result.error || 'Lỗi không xác định từ máy chủ OCR');
            }
        } catch (error) {
            console.error('OCR API error:', error);
            setUploadStatus({
                message: `Không thể kết nối dịch vụ OCR (${error.message}). Bạn có thể chuyển sang chế độ Nhập thủ công.`,
                type: "error"
            });
        } finally {
            setIsProcessing(false);
        }
    };

    const handleImageChange = async (e, field) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            const imageUrl = URL.createObjectURL(file);
            const base64 = await convertToBase64(file);

            setData((prev) => ({
                ...prev,
                [field]: imageUrl,
                [`${field}File`]: file,
                [`${field}Base64`]: base64,
            }));

            const currentData = { ...data };
            currentData[field] = imageUrl;
            currentData[`${field}Base64`] = base64;

            const hasAllImages = currentData.frontImageBase64 &&
                currentData.backImageBase64 &&
                currentData.plateImageBase64;

            if (hasAllImages) {
                const imagesToProcess = {
                    frontImage: currentData.frontImageBase64,
                    backImage: currentData.backImageBase64,
                    plateImage: currentData.plateImageBase64,
                };
                await callOCRAPI(imagesToProcess);
            }
        } catch (error) {
            console.error('Error handling image:', error);
            setUploadStatus({
                message: "Lỗi xử lý tệp ảnh. Vui lòng thử lại.",
                type: "error"
            });
        }
    };

    const manualProcess = async () => {
        if (!data.frontImageBase64 || !data.backImageBase64 || !data.plateImageBase64) {
            setUploadStatus({
                message: "Vui lòng tải lên đủ 3 ảnh (Mặt trước, mặt sau và biển số) để kích hoạt quét OCR.",
                type: "warning"
            });
            return;
        }

        const imagesToProcess = {
            frontImage: data.frontImageBase64,
            backImage: data.backImageBase64,
            plateImage: data.plateImageBase64,
        };

        await callOCRAPI(imagesToProcess);
    };

    return (
        <div className="upload-vehicle-images">
            {uploadStatus.message && (
                <Alert
                    variant={
                        uploadStatus.type === 'success' ? 'success' :
                        uploadStatus.type === 'warning' ? 'warning' :
                        uploadStatus.type === 'info' ? 'info' : 'danger'
                    }
                    dismissible
                    onClose={() => setUploadStatus({})}
                    className="rounded-3 shadow-sm mb-4"
                >
                    {uploadStatus.message}
                </Alert>
            )}

            <h5 className="fw-bold text-dark mb-3 d-flex align-items-center gap-2">
                <i className="bi bi-camera-fill text-primary"></i>
                Tải lên 3 tệp hình ảnh để quét thông tin tự động
            </h5>

            <Row className="g-4 text-center mb-4">
                <Col md={4}>
                    <div className="p-3 border rounded-3 bg-light text-center h-100">
                        <label className="form-label fw-semibold text-dark small">Mặt trước cà vẹt xe</label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleImageChange(e, "frontImage")}
                            className="form-control mb-2"
                            disabled={isProcessing}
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
                                Chọn ảnh mặt trước
                            </div>
                        )}
                    </div>
                </Col>

                <Col md={4}>
                    <div className="p-3 border rounded-3 bg-light text-center h-100">
                        <label className="form-label fw-semibold text-dark small">Mặt sau cà vẹt xe</label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleImageChange(e, "backImage")}
                            className="form-control mb-2"
                            disabled={isProcessing}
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
                                Chọn ảnh mặt sau
                            </div>
                        )}
                    </div>
                </Col>

                <Col md={4}>
                    <div className="p-3 border rounded-3 bg-light text-center h-100">
                        <label className="form-label fw-semibold text-dark small">Ảnh Biển số xe thực tế</label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleImageChange(e, "plateImage")}
                            className="form-control mb-2"
                            disabled={isProcessing}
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
                                Chọn ảnh biển số xe
                            </div>
                        )}
                    </div>
                </Col>
            </Row>

            {isProcessing && (
                <div className="text-center my-4 p-3 bg-light rounded-3 border">
                    <ProgressBar animated now={100} className="mb-2" style={{ height: "8px" }} />
                    <span className="text-primary fw-semibold small">Hệ thống AI đang đọc dữ liệu từ các bức ảnh...</span>
                </div>
            )}

            <div className="text-center border-top pt-4">
                <Button
                    variant="primary"
                    size="lg"
                    onClick={manualProcess}
                    disabled={isProcessing || !data.frontImage || !data.backImage || !data.plateImage}
                    className="rounded-3 px-5 py-3 fw-bold shadow-sm"
                >
                    {isProcessing ? (
                        <>
                            <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                            Đang xử lý quét OCR...
                        </>
                    ) : (
                        <>
                            <i className="bi bi-arrow-repeat me-2 fs-5"></i>
                            Kích hoạt trích xuất lại dữ liệu (OCR)
                        </>
                    )}
                </Button>
            </div>
        </div>
    );
}

export default UploadVehicleImages;