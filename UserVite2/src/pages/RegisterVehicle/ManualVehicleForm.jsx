import "bootstrap/dist/css/bootstrap.min.css";
import { useState } from "react";
import { handdleRegisterVehicle } from "../../services/userServices";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";

function ManualVehicleForm({ data, setData }) {
    const [isUploading, setIsUploading] = useState(false);
    const [uploadStatus, setUploadStatus] = useState({});
    const user = useSelector(state => state.user);
    const navigate = useNavigate()

    const handleImageChange = async (e, field) => {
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
                message: "Lỗi xử lý ảnh. Vui lòng thử lại.",
                type: "error",
            });
        }
    };

    const handleUpload = async () => {
        if (!data.frontImageFile || !data.backImageFile || !data.plateImageFile) {
            setUploadStatus({
                message: "Vui lòng tải lên đủ 3 ảnh trước khi gửi.",
                type: "warning",
            });
            return;
        }

        try {
            setIsUploading(true);
            setUploadStatus({ message: "Đang gửi dữ liệu...", type: "info" });

            // Tạo FormData để gửi files + data
            const formData = new FormData();

            // Thêm các file với tên field tương ứng
            formData.append('front_image', data.frontImageFile);
            formData.append('back_image', data.backImageFile);
            formData.append('plate_image', data.plateImageFile);

            // Thêm các field dữ liệu
            formData.append('userCode', user?.userData?.userCode || '');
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

            console.log('FormData to send:');
            for (let pair of formData.entries()) {
                console.log(pair[0], pair[1]);
            }

            let response = await handdleRegisterVehicle(formData);
            console.log("Response from server:", response);

            if (response && response.EC === 1) {
                setUploadStatus({
                    message: "Gửi dữ liệu thành công! Bạn sẽ quay về trang danh sách phương tiện.",
                    type: "success",
                });
                toast.success(response.EM);
                await setTimeout(() => { }, 2000)
                navigate('/user/vehicles')
            }



        } catch (error) {
            console.error("Upload error:", error);
            setUploadStatus({
                message: `Gửi thất bại: ${error.message}`,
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
        <div className="card shadow-sm mb-3">
            <div className="card-body">
                <h5 className="card-title mb-3">✍️ Nhập thông tin xe thủ công</h5>

                {/* Status message */}
                {uploadStatus.message && (
                    <div
                        className={`alert alert-${uploadStatus.type === "success"
                            ? "success"
                            : uploadStatus.type === "warning"
                                ? "warning"
                                : uploadStatus.type === "info"
                                    ? "info"
                                    : "danger"
                            } alert-dismissible fade show`}
                    >
                        {uploadStatus.message}
                        <button
                            type="button"
                            className="btn-close"
                            onClick={() => setUploadStatus({})}
                        ></button>
                    </div>
                )}

                <div className="row g-3">
                    {/* Các input text */}
                    <div className="col-md-6 col-lg-4">
                        <input className="form-control" name="ownerName" placeholder="Tên chủ xe" onChange={handleChange} />
                    </div>
                    <div className="col-md-6 col-lg-4">
                        <input className="form-control" name="address" placeholder="Địa chỉ" onChange={handleChange} />
                    </div>
                    <div className="col-md-6 col-lg-4">
                        <input className="form-control" name="engineNumber" placeholder="Số máy" onChange={handleChange} />
                    </div>
                    <div className="col-md-6 col-lg-4">
                        <input className="form-control" name="chassisNumber" placeholder="Số khung" onChange={handleChange} />
                    </div>
                    <div className="col-md-6 col-lg-4">
                        <input className="form-control" name="brand" placeholder="Nhãn hiệu" onChange={handleChange} />
                    </div>
                    <div className="col-md-6 col-lg-4">
                        <input className="form-control" name="modelCode" placeholder="Model code" onChange={handleChange} />
                    </div>
                    <div className="col-md-6 col-lg-4">
                        <input className="form-control" name="color" placeholder="Màu sơn" onChange={handleChange} />
                    </div>
                    <div className="col-md-6 col-lg-4">
                        <input className="form-control" name="capacity" placeholder="Dung tích (cc)" onChange={handleChange} />
                    </div>
                    <div className="col-md-6 col-lg-4">
                        <input className="form-control" name="licensePlate" placeholder="Biển số" onChange={handleChange} />
                    </div>
                    <div className="col-md-6 col-lg-4">
                        <input className="form-control" type="date" name="firstRegistrationDate" onChange={handleChange} />
                    </div>
                    <div className="col-md-6 col-lg-4">
                        <input className="form-control" name="issuingAuthority" placeholder="Cơ quan cấp" onChange={handleChange} />
                    </div>
                    <div className="col-md-6 col-lg-4">
                        <input className="form-control" type="date" name="issuedDate" onChange={handleChange} />
                    </div>

                    {/* Upload 3 ảnh */}
                    <div className="col-md-4">
                        <label className="form-label fw-medium">📷 Mặt trước cà vẹt</label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleImageChange(e, "frontImage")}
                            className="form-control"
                        />
                        {data.frontImage && (
                            <img src={data.frontImage} alt="front" className="img-thumbnail mt-2" style={{ width: "160px", height: "110px", objectFit: "cover" }} />
                        )}
                    </div>
                    <div className="col-md-4">
                        <label className="form-label fw-medium">📷 Mặt sau cà vẹt</label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleImageChange(e, "backImage")}
                            className="form-control"
                        />
                        {data.backImage && (
                            <img src={data.backImage} alt="back" className="img-thumbnail mt-2" style={{ width: "160px", height: "110px", objectFit: "cover" }} />
                        )}
                    </div>
                    <div className="col-md-4">
                        <label className="form-label fw-medium">📷 Biển số</label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleImageChange(e, "plateImage")}
                            className="form-control"
                        />
                        {data.plateImage && (
                            <img src={data.plateImage} alt="plate" className="img-thumbnail mt-2" style={{ width: "160px", height: "110px", objectFit: "cover" }} />
                        )}
                    </div>
                </div>

                {/* Nút Submit */}
                <div className="text-center mt-3">
                    <button className="btn btn-success" onClick={handleUpload} disabled={isUploading}>
                        {isUploading ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                                Đang gửi...
                            </>
                        ) : (
                            "✅ Gửi toàn bộ dữ liệu"
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default ManualVehicleForm;