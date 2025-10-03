import "bootstrap/dist/css/bootstrap.min.css";
import { useState } from "react";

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
            setUploadStatus({ message: "Đang xử lý OCR...", type: "info" });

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
                // Merge extracted data with existing data, prioritizing extracted data
                setData((prev) => ({
                    ...prev,
                    ...result.data,
                }));

                setUploadStatus({
                    message: result.data.plateMatched
                        ? "Xử lý thành công! Biển số khớp."
                        : "Xử lý thành công! Biển số không khớp, vui lòng kiểm tra lại.",
                    type: result.data.plateMatched ? "success" : "warning"
                });
            } else {
                throw new Error(result.error || 'Unknown error occurred');
            }
        } catch (error) {
            console.error('OCR API error:', error);
            setUploadStatus({
                message: `Lỗi xử lý OCR: ${error.message}. Vui lòng thử lại.`,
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
            // Convert to base64 for preview
            const imageUrl = URL.createObjectURL(file);
            const base64 = await convertToBase64(file);

            // Update preview immediately
            setData((prev) => ({
                ...prev,
                [field]: imageUrl,
                [`${field}File`]: file,
                [`${field}Base64`]: base64,
            }));

            // Check if we have all 3 images
            const currentData = { ...data };
            currentData[field] = imageUrl;
            currentData[`${field}Base64`] = base64;

            const hasAllImages = currentData.frontImageBase64 &&
                currentData.backImageBase64 &&
                currentData.plateImageBase64;

            if (hasAllImages) {
                // Call OCR API with all images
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
                message: "Lỗi xử lý ảnh. Vui lòng thử lại.",
                type: "error"
            });
        }
    };

    const manualProcess = async () => {
        if (!data.frontImageBase64 || !data.backImageBase64 || !data.plateImageBase64) {
            setUploadStatus({
                message: "Vui lòng tải lên đủ 3 ảnh trước khi xử lý.",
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
        <div className="card shadow-sm mb-3">
            <div className="card-body">
                <h5 className="card-title mb-3">📷 Tải ảnh cà vẹt & biển số</h5>

                {/* Status message */}
                {uploadStatus.message && (
                    <div className={`alert alert-${uploadStatus.type === 'success' ? 'success' :
                            uploadStatus.type === 'warning' ? 'warning' :
                                uploadStatus.type === 'info' ? 'info' : 'danger'
                        } alert-dismissible fade show`}>
                        <strong>
                            {uploadStatus.type === 'success' ? '✅ ' :
                                uploadStatus.type === 'warning' ? '⚠️ ' :
                                    uploadStatus.type === 'info' ? 'ℹ️ ' : '❌ '}
                        </strong>
                        {uploadStatus.message}
                        <button
                            type="button"
                            className="btn-close"
                            onClick={() => setUploadStatus({})}
                        ></button>
                    </div>
                )}

                <div className="row text-center">
                    <div className="col-md-4 mb-3">
                        <label className="form-label fw-medium">Mặt trước cà vẹt</label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleImageChange(e, "frontImage")}
                            className="form-control"
                            disabled={isProcessing}
                        />
                        {data.frontImage && (
                            <img
                                src={data.frontImage}
                                alt="front"
                                className="img-thumbnail mt-2"
                                style={{ width: "160px", height: "110px", objectFit: "cover" }}
                            />
                        )}
                    </div>
                    <div className="col-md-4 mb-3">
                        <label className="form-label fw-medium">Mặt sau cà vẹt</label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleImageChange(e, "backImage")}
                            className="form-control"
                            disabled={isProcessing}
                        />
                        {data.backImage && (
                            <img
                                src={data.backImage}
                                alt="back"
                                className="img-thumbnail mt-2"
                                style={{ width: "160px", height: "110px", objectFit: "cover" }}
                            />
                        )}
                    </div>
                    <div className="col-md-4 mb-3">
                        <label className="form-label fw-medium">Biển số</label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleImageChange(e, "plateImage")}
                            className="form-control"
                            disabled={isProcessing}
                        />
                        {data.plateImage && (
                            <img
                                src={data.plateImage}
                                alt="plate"
                                className="img-thumbnail mt-2"
                                style={{ width: "160px", height: "110px", objectFit: "cover" }}
                            />
                        )}
                    </div>
                </div>

                {/* Manual process button */}
                <div className="text-center mt-3">
                    <button
                        className="btn btn-primary"
                        onClick={manualProcess}
                        disabled={isProcessing || !data.frontImage || !data.backImage || !data.plateImage}
                    >
                        {isProcessing ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                                Đang xử lý...
                            </>
                        ) : (
                            "🔄 Xử lý lại OCR"
                        )}
                    </button>
                </div>

                {/* Processing indicator */}
                {isProcessing && (
                    <div className="text-center mt-3">
                        <div className="progress">
                            <div className="progress-bar progress-bar-striped progress-bar-animated"
                                role="progressbar" style={{ width: "100%" }}>
                            </div>
                        </div>
                        <small className="text-muted">Đang trích xuất thông tin từ ảnh...</small>
                    </div>
                )}
            </div>
        </div>
    );
}

export default UploadVehicleImages;