import React, { useEffect, useState } from "react";
import { getAllVehicles, getVehiclesByUserCode, getAllTicketUser, deleteVehicle, updateVehicle } from "../../services/userServices";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import { Modal, Button, Badge, Form } from "react-bootstrap";
import "./UserVehicleInfo.css";

const SERVER_API_URL = import.meta.env.VITE_API_URL || '';
const getImageUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http')) return url;
  return `${SERVER_API_URL}${url.startsWith('/') ? '' : '/'}${url}`;
};

const EDITABLE_FIELDS = [
  { label: 'Hãng xe', field: 'brand' },
  { label: 'Mã Model', field: 'modelCode' },
  { label: 'Màu sơn', field: 'color' },
  { label: 'Dung tích (cc)', field: 'capacity', type: 'number' },
  { label: 'Chủ phương tiện', field: 'ownerName' },
  { label: 'Số máy', field: 'engineNumber' },
  { label: 'Số khung', field: 'chassisNumber' },
  { label: 'Cơ quan cấp', field: 'issuingAuthority' },
];

function UserVehicleInfo() {
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [data, setData] = useState([]);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editData, setEditData] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const navigate = useNavigate();
  const user = useSelector((state) => state.user);

  const userCode = user?.userData?.userCode
    || user?.userData?.userData?.userCode
    || user?.account?.userCode
    || user?.userCode
    || "";

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("vi-VN", {
      year: "numeric", month: "2-digit", day: "2-digit",
    });
  };

  const parseVehiclesResponse = (res) => {
    if (!res) return null;
    const raw = res?.data || res?.DT || (Array.isArray(res) ? res : null);
    if (Array.isArray(raw)) {
      if (raw.length > 0 && Array.isArray(raw[0]?.vehicles)) {
        return raw[0].vehicles;
      }
      return raw;
    }
    if (raw && Array.isArray(raw.vehicles)) {
      return raw.vehicles;
    }
    return null;
  };

  const handleGetVehicles = async () => {
    try {
      setIsLoading(true);
      let response = await getAllVehicles();
      let vehicles = parseVehiclesResponse(response);

      if ((!vehicles || vehicles.length === 0) && userCode) {
        const fallbackRes = await getVehiclesByUserCode(userCode);
        const fallbackVehicles = parseVehiclesResponse(fallbackRes);
        if (fallbackVehicles) {
          vehicles = fallbackVehicles;
        }
      }

      setData(vehicles || []);
    } catch {
      toast.error("Lỗi khi lấy danh sách phương tiện");
      setData([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { handleGetVehicles(); }, [userCode]);

  const openModal = (vehicle) => {
    setSelectedVehicle(vehicle);
    setIsEditMode(false);
  };

  const closeModal = () => {
    setSelectedVehicle(null);
    setIsEditMode(false);
    setEditData({});
  };

  const enterEditMode = () => {
    setEditData({
      ownerName: selectedVehicle.ownerName || '',
      brand: selectedVehicle.brand || '',
      modelCode: selectedVehicle.modelCode || '',
      color: selectedVehicle.color || '',
      capacity: selectedVehicle.capacity || '',
      engineNumber: selectedVehicle.engineNumber || '',
      chassisNumber: selectedVehicle.chassisNumber || '',
      address: selectedVehicle.address || '',
      issuingAuthority: selectedVehicle.issuingAuthority || '',
    });
    setIsEditMode(true);
  };

  const handleDeleteVehicle = async () => {
    if (!window.confirm(`Xóa phương tiện biển số "${selectedVehicle.licensePlate}"? Không thể hoàn tác!`)) return;
    setIsDeleting(true);
    try {
      const res = await deleteVehicle(userCode, selectedVehicle._id);
      const result = res?.data || res;
      if (result?.ok) {
        toast.success("Đã xóa phương tiện thành công!");
        closeModal();
        await handleGetVehicles();
      } else {
        toast.error(result?.message || "Xóa thất bại");
      }
    } catch {
      toast.error("Lỗi kết nối khi xóa phương tiện");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSaveEdit = async () => {
    setIsSaving(true);
    try {
      const res = await updateVehicle(userCode, selectedVehicle._id, editData);
      const result = res?.data || res;
      if (result?.ok) {
        toast.success("Cập nhật thông tin xe thành công!");
        closeModal();
        await handleGetVehicles();
      } else {
        toast.error(result?.message || "Cập nhật thất bại");
      }
    } catch {
      toast.error("Lỗi kết nối khi cập nhật");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="user-vehicle-page py-4">
      <div className="container">
        {/* Header */}
        <div className="page-header-card mb-4 p-4 rounded-4 shadow-sm bg-white border d-flex justify-content-between align-items-center flex-wrap gap-3">
          <div>
            <h3 className="fw-bold text-dark mb-1 d-flex align-items-center gap-2">
              <i className="bi bi-person-vcard text-primary"></i>
              Danh sách phương tiện đăng ký
            </h3>
            <p className="text-muted mb-0 small">Quản lý, đăng ký và theo dõi thông tin các phương tiện ra vào bãi đỗ</p>
          </div>
          <Button variant="success" className="rounded-3 px-4 py-2 fw-semibold d-flex align-items-center gap-2 shadow-sm" onClick={() => navigate("/user/register-vehicle")}>
            <i className="bi bi-plus-circle fs-5"></i> Thêm phương tiện mới
          </Button>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status"></div>
            <div className="text-muted mt-2 small">Đang tải danh sách phương tiện...</div>
          </div>
        ) : !data || data.length === 0 ? (
          <div className="card shadow-sm border-0 rounded-4 p-5 text-center my-4 bg-white">
            <div className="empty-icon-circle mx-auto mb-3">
              <i className="bi bi-car-front text-primary display-4"></i>
            </div>
            <h4 className="fw-bold text-dark mb-2">Chưa có phương tiện nào</h4>
            <p className="text-muted mb-4 mx-auto" style={{ maxWidth: "460px" }}>Bạn chưa đăng ký phương tiện nào. Hãy đăng ký ngay để gửi xe tiện lợi!</p>
            <Button variant="primary" size="lg" className="rounded-3 px-4 fw-bold shadow-sm mx-auto" onClick={() => navigate("/user/register-vehicle")}>
              <i className="bi bi-plus-lg me-2"></i> Đăng ký phương tiện ngay
            </Button>
          </div>
        ) : (
          <div className="row g-4">
            {data.map((vehicle, index) => {
              const brandInitial = vehicle.brand ? vehicle.brand.charAt(0).toUpperCase() : "V";
              const isActive = vehicle.status === "active" || !vehicle.status;
              return (
                <div key={vehicle._id || index} className="col-12 col-md-6 col-lg-4">
                  <div className="card vehicle-card h-100 shadow-sm border-0 rounded-4 overflow-hidden cursor-pointer" onClick={() => openModal(vehicle)}>
                    <div className="card-header border-0 bg-light p-3 d-flex align-items-center justify-content-between">
                      <div className="d-flex align-items-center gap-3">
                        <div className="vehicle-brand-badge"><span>{brandInitial}</span></div>
                        <div>
                          <h5 className="fw-bold mb-0 text-dark">{vehicle.brand || "Xe máy / Ô tô"}</h5>
                          <span className="text-muted small">Mã model: {vehicle.modelCode || "N/A"}</span>
                        </div>
                      </div>
                      <Badge bg={isActive ? "success" : "secondary"} className="px-3 py-2 rounded-pill fw-semibold">
                        {isActive ? "Hoạt động" : "Tạm dừng"}
                      </Badge>
                    </div>
                    <div className="card-body p-4">
                      <div className="license-plate-banner text-center p-3 rounded-3 mb-3">
                        <span className="plate-title d-block text-muted small fw-semibold mb-1">BIỂN SỐ ĐĂNG KÝ</span>
                        <span className="plate-number font-monospace fw-bold fs-3 text-dark">{vehicle.licensePlate}</span>
                      </div>
                      <div className="row g-2">
                        <div className="col-6"><span className="text-muted d-block small">Chủ sở hữu:</span><span className="fw-bold text-dark">{vehicle.ownerName || "Cá nhân"}</span></div>
                        <div className="col-6 text-end"><span className="text-muted d-block small">Dung tích:</span><span className="fw-bold text-dark">{vehicle.capacity ? `${vehicle.capacity} cc` : "N/A"}</span></div>
                        <div className="col-6 mt-2"><span className="text-muted d-block small">Màu sắc:</span><span className="fw-bold text-dark">{vehicle.color || "N/A"}</span></div>
                        <div className="col-6 text-end mt-2"><span className="text-muted d-block small">Ngày đăng ký:</span><span className="fw-bold text-dark">{formatDate(vehicle.registrationDate || vehicle.createdAt)}</span></div>
                      </div>
                    </div>
                    <div className="card-footer bg-white border-0 text-center pb-3 pt-0">
                      <span className="text-primary fw-semibold small">Xem chi tiết phương tiện <i className="bi bi-chevron-right ms-1"></i></span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Modal Chi tiết + Chỉnh sửa inline */}
        {selectedVehicle && (
          <Modal show={!!selectedVehicle} onHide={closeModal} centered dialogClassName="modal-vehicle-wide">
            <Modal.Header closeButton className="bg-light py-2">
              <Modal.Title className="fw-bold text-dark d-flex align-items-center gap-2">
                <i className={`bi ${isEditMode ? 'bi-pencil-square text-warning' : 'bi-car-front-fill text-primary'}`}></i>
                {isEditMode ? `Chỉnh sửa — ${selectedVehicle.licensePlate}` : `Chi tiết phương tiện ${selectedVehicle.brand}`}
              </Modal.Title>
            </Modal.Header>

            <Modal.Body className="p-4">
              {isEditMode && (
                <div className="alert alert-warning rounded-3 py-2 px-3 mb-3 small">
                  <i className="bi bi-exclamation-triangle-fill me-2"></i>
                  <strong>Biển số xe không thể thay đổi.</strong> Liên hệ Admin nếu cần sửa biển số.
                </div>
              )}

              <div className="row g-4">
                {/* Cột trái: Biển số + Thông tin */}
                <div className="col-12 col-lg-7">
                  {/* Biển số — luôn chỉ xem */}
                  <div className="text-center p-3 bg-light rounded-4 border mb-3">
                    <div className="text-muted small fw-semibold mb-1">BIỂN SỐ XE ĐĂNG KÝ</div>
                    <div className="fw-bold text-primary font-monospace" style={{ fontSize: '2rem', letterSpacing: '2px' }}>{selectedVehicle.licensePlate}</div>
                    <Badge bg="success" className="mt-2 px-3 py-1 rounded-pill">Đã xác minh hệ thống</Badge>
                  </div>

                  {/* Thông tin — xem hoặc edit */}
                  <div className="row g-2">
                    {EDITABLE_FIELDS.map(({ label, field, type }) => (
                      <div key={field} className="col-6">
                        {isEditMode ? (
                          <Form.Group>
                            <Form.Label className="text-muted mb-1" style={{ fontSize: '11px' }}>{label}</Form.Label>
                            <Form.Control
                              type={type || 'text'}
                              size="sm"
                              value={editData[field] || ''}
                              onChange={(e) => setEditData(prev => ({ ...prev, [field]: e.target.value }))}
                              className="rounded-2"
                            />
                          </Form.Group>
                        ) : (
                          <div className="p-2 border rounded-3 bg-white h-100">
                            <span className="text-muted d-block" style={{ fontSize: '11px' }}>{label}</span>
                            <span className="fw-semibold text-dark" style={{ fontSize: '14px' }}>
                              {field === 'capacity' && selectedVehicle[field] ? `${selectedVehicle[field]} cc`
                                : (selectedVehicle[field] || 'N/A')}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                    {/* Ngày đăng ký — chỉ xem */}
                    <div className="col-6">
                      <div className="p-2 border rounded-3 bg-white h-100">
                        <span className="text-muted d-block" style={{ fontSize: '11px' }}>Ngày đăng ký</span>
                        <span className="fw-semibold text-dark" style={{ fontSize: '14px' }}>
                          {formatDate(selectedVehicle.registrationDate || selectedVehicle.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Cột phải: Hình ảnh */}
                <div className="col-12 col-lg-5">
                  <h6 className="fw-bold text-dark mb-3">
                    <i className="bi bi-images me-2 text-primary"></i>
                    Hình Ảnh Cà Vẹt &amp; Biển Số
                  </h6>
                  {Array.isArray(selectedVehicle.url) && selectedVehicle.url.length > 0 ? (
                    <div className="d-flex flex-column gap-2">
                      {selectedVehicle.url.map((imgUrl, idx) => (
                        <div key={idx} className="rounded-3 border overflow-hidden" style={{ height: '130px', background: '#f8f9fa' }}>
                          <img
                            src={getImageUrl(imgUrl)}
                            alt={`Cà vẹt ${idx + 1}`}
                            className="w-100 h-100"
                            style={{ objectFit: 'cover' }}
                            onError={(e) => {
                              e.target.style.display = 'none';
                              e.target.parentElement.innerHTML = `<div class='d-flex flex-column align-items-center justify-content-center h-100 text-muted small'><i class='bi bi-image fs-2 mb-1'></i>Không tải được ảnh</div>`;
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 bg-light rounded-3 text-center text-muted border d-flex flex-column align-items-center justify-content-center" style={{ minHeight: '200px' }}>
                      <i className="bi bi-image fs-2 mb-2"></i>
                      <span>Xe này chưa có ảnh cà vẹt</span>
                    </div>
                  )}
                </div>
              </div>
            </Modal.Body>

            <Modal.Footer className="d-flex justify-content-end gap-2 border-top py-2">
              {isEditMode ? (
                <>
                  <Button size="sm" variant="outline-secondary" className="rounded-3 px-3" onClick={() => setIsEditMode(false)}>
                    Hủy
                  </Button>
                  <Button size="sm" variant="success" className="rounded-3 px-3 fw-semibold" onClick={handleSaveEdit} disabled={isSaving}>
                    {isSaving ? <><span className="spinner-border spinner-border-sm me-1"></span>Đang lưu...</> : <><i className="bi bi-check-lg me-1"></i>Lưu thay đổi</>}
                  </Button>
                </>
              ) : (
                <>
                  <Button size="sm" variant="outline-danger" className="rounded-3 px-3" onClick={handleDeleteVehicle} disabled={isDeleting}>
                    <i className="bi bi-trash3 me-1"></i>{isDeleting ? 'Đang xóa...' : 'Xóa xe'}
                  </Button>
                  <Button size="sm" variant="outline-secondary" className="rounded-3 px-3" onClick={closeModal}>
                    Đóng
                  </Button>
                  <Button size="sm" variant="primary" className="rounded-3 px-3 fw-semibold" onClick={enterEditMode}>
                    <i className="bi bi-pencil-fill me-1"></i>Chỉnh sửa
                  </Button>
                </>
              )}
            </Modal.Footer>
          </Modal>
        )}
      </div>
    </div>
  );
}

export default UserVehicleInfo;
