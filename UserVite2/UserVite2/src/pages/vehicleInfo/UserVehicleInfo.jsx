import React, { useEffect, useState } from "react";
import { getAllVehicles } from "../../services/userServices";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import "./UserVehicleInfo.css";
import { getAllTicketUser } from "../../services/userServices";

function UserVehicleInfo() {
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [tickets, setTickets] = useState([]);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const navigate = useNavigate();
  const user = useSelector((state) => state.user);
  const [data, setData] = useState([]);
  {
    console.log("Tickets in UserVehicleInfo: ", tickets);
    console.log("Vehicle selectedVehicle: ", selectedVehicle);
  }
  //   Dữ liệu mẫu
  const sampleApiResponse = [
    {
      _id: "68d61aa9e3888877234db9f3",
      userCode: "F464DE00",
      vehicles: [
        {
          _id: "68d61aa9e3888877234db9f4",
          ownerName: "Nguyen Van A",
          address: "123 Đường ABC, Quận 1, TP.HCM",
          engineNumber: "ENG123456",
          chassisNumber: "CHS123456",
          brand: "Honda",
          modelCode: "Vision 2024",
          color: "Đỏ",
          capacity: 110,
          licensePlate: "51F0-6948",
          firstRegistrationDate: "2004-01-01T00:00:00.000Z",
          issuingAuthority: "Phòng CSGT TP.HCM",
          issuedDate: "2000-01-01T00:00:00.000Z",
          url: [
            "/uploads/vehiclesImage/F464DE00/front_image_1758861993363_g1e3.png",
            "/uploads/vehiclesImage/F464DE00/back_image_1758861993369_l9tt.jpg",
            "/uploads/vehiclesImage/F464DE00/plate_image_1758861993373_a8by.jpg",
          ],
          status: "active",
          registrationDate: "2025-09-26T04:46:33.376Z",

          // Mock thêm cho UI
          inOutHistory: [
            { date: "2025-09-25T08:15:00", action: "Vào" },
            { date: "2025-09-25T12:00:00", action: "Ra" },
            { date: "2025-09-26T09:00:00", action: "Vào" },
          ],
        },
        {
          _id: "68d6250eea62a098c36a486e",
          ownerName: "Tran Thi B",
          address: "456 Đường XYZ, Quận Bình Thạnh, TP.HCM",
          engineNumber: "ENG654321",
          chassisNumber: "CHS654321",
          brand: "Yamaha",
          modelCode: "Sirius FI",
          color: "Xanh",
          capacity: 115,
          licensePlate: "59T1-461.01",
          firstRegistrationDate: "2004-01-01T00:00:00.000Z",
          issuingAuthority: "Phòng CSGT TP.HCM",
          issuedDate: "2025-10-01T00:00:00.000Z",
          url: [
            "/uploads/vehiclesImage/F464DE00/front_image_1758864654850_vh3a.jpg",
            "/uploads/vehiclesImage/F464DE00/back_image_1758864654858_vhvd.jpg",
            "/uploads/vehiclesImage/F464DE00/plate_image_1758864654869_47g5.jpg",
          ],
          status: "active",
          registrationDate: "2025-09-26T05:30:54.879Z",

          // Mock thêm cho UI
          inOutHistory: [
            { date: "2025-09-24T07:45:00", action: "Vào" },
            { date: "2025-09-24T17:20:00", action: "Ra" },
          ],
        },
      ],
      createdAt: "2025-09-26T04:46:33.408Z",
      updatedAt: "2025-09-26T05:30:54.907Z",
      __v: 1,
    },
  ];
  //   const handleGetVehicles = async () => {
  //     try {
  //       setIsLoading(true);

  //       // fake gọi API
  //       const response = { DT: sampleApiResponse };

  //       console.log("data vehicles: ", response.DT);
  //       setData(response.DT[0].vehicles);
  //     } catch (error) {
  //       console.log("khi lấy danh sách phương tiện: ", error);
  //       toast.error("Lỗi khi lấy danh sách phương tiện");
  //     } finally {
  //       setIsLoading(false);
  //     }
  //   };
  const handleGetVehicles = async () => {
    try {
      setIsLoading(true);
      console.log("user in handleGetVehicles: ", user);
      const response = await getAllVehicles(user.userData.userCode);
      console.log("data vehicles: ", response.DT);
      setData(response.DT[0].vehicles);
    } catch (error) {
      console.log("khi lấy danh sách phương tiện: ", error);
      toast.error("Lỗi khi lấy danh sách phương tiện");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    handleGetVehicles();
  }, []);

  const fetchTickets = async () => {
    try {
      console.log("user in fetchTickets:", user);

      const response = await getAllTicketUser(user);
      console.log("response ticket:", response);

      if (response?.EC === 1 && response.DT.length > 0) {
        setTickets(response.DT[0].detailInOut || []);
      } else {
        setTickets([]);
      }
    } catch (error) {
      console.error("Error at fetchTickets in ViewHistory:", error);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const VehicleCard = ({ vehicle, onClick }) => (
    <div
      className="group bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden cursor-pointer 
                 transition-all duration-300 hover:shadow-xl hover:scale-[1.02] hover:border-blue-200"
      onClick={() => onClick(vehicle)}
    >
      {/* Header với brand và status */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div
              className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl 
                            flex items-center justify-center text-white font-bold text-lg shadow-lg"
            >
              {vehicle.brand.charAt(0)}
            </div>
            <div>
              <h3 className="font-bold text-xl text-gray-800 group-hover:text-blue-600 transition-colors">
                {vehicle.brand}
              </h3>
              <p className="text-sm text-gray-500 font-medium">
                Model: {vehicle.modelCode}
              </p>
            </div>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-medium shadow-sm ${
              vehicle.status === "active"
                ? "bg-green-100 text-green-800 border border-green-200"
                : "bg-red-100 text-red-800 border border-red-200"
            }`}
          >
            {vehicle.status === "active" ? "Hoạt động" : "Không hoạt động"}
          </span>
        </div>
      </div>

      {/* Body với thông tin chính */}
      <div className="p-4">
        {/* License plate - prominent */}
        <div className="bg-gray-50 rounded-lg p-3 mb-4">
          <div className="text-center">
            <p className="text-xs text-gray-500 font-medium mb-1">
              BIỂN SỐ ĐĂNG KÝ
            </p>
            <p className="text-2xl font-bold text-gray-800 tracking-wider">
              {vehicle.licensePlate}
            </p>
          </div>
        </div>

        {/* Key information grid */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="space-y-1">
            <p className="text-gray-500 font-medium">Chủ sở hữu</p>
            <p
              className="text-gray-800 font-semibold truncate"
              title={vehicle.ownerName}
            >
              {vehicle.ownerName}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-gray-500 font-medium">Dung tích</p>
            <p className="text-gray-800 font-semibold">{vehicle.capacity} cc</p>
          </div>
          <div className="space-y-1">
            <p className="text-gray-500 font-medium">Màu sắc</p>
            <p className="text-gray-800 font-semibold">{vehicle.color}</p>
          </div>
          <div className="space-y-1">
            <p className="text-gray-500 font-medium">Đăng ký</p>
            <p className="text-gray-800 font-semibold">
              {formatDate(vehicle.registrationDate)}
            </p>
          </div>
        </div>
      </div>

      {/* Footer với action hint */}
      <div className="px-4 pb-4">
        <div className="flex items-center justify-center text-blue-500 text-sm font-medium opacity-0 group-hover:opacity-100 transition-all duration-300">
          <span>Nhấp để xem chi tiết</span>
          <svg
            className="w-4 h-4 ml-1 transform group-hover:translate-x-1 transition-transform"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5l7 7-7 7"
            />
          </svg>
        </div>
      </div>
    </div>
  );

  const LoadingCard = () => (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 animate-pulse">
      <div className="flex items-center space-x-3 mb-4">
        <div className="w-12 h-12 bg-gray-200 rounded-xl"></div>
        <div className="flex-1">
          <div className="h-5 bg-gray-200 rounded-lg mb-2"></div>
          <div className="h-4 bg-gray-200 rounded-lg w-2/3"></div>
        </div>
      </div>
      <div className="space-y-3">
        <div className="h-4 bg-gray-200 rounded-lg"></div>
        <div className="h-4 bg-gray-200 rounded-lg w-3/4"></div>
      </div>
    </div>
  );

  const InfoRow = ({ label, value }) => (
    <div className="flex justify-between items-start">
      <span className="text-gray-600 font-medium">{label}:</span>
      <span className="text-gray-800 text-right ml-4 font-medium">{value}</span>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-4xl font-bold text-gray-800 mb-2">
                Danh sách phương tiện
              </h1>
              <p className="text-gray-600">
                Quản lý và theo dõi các phương tiện của bạn
              </p>
            </div>
            <button
              className="group bg-gradient-to-r from-green-500 to-emerald-600 text-white px-6 py-3 
                         rounded-xl font-medium shadow-lg hover:shadow-xl transform hover:scale-105 
                         transition-all duration-300 flex items-center space-x-2"
              onClick={() => navigate("/user/register-vehicle")}
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              <span>Thêm phương tiện</span>
            </button>
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <LoadingCard key={i} />
            ))}
          </div>
        ) : data && data?.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg
                className="w-12 h-12 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              Chưa có phương tiện nào
            </h3>
            <p className="text-gray-500 mb-6">
              Bắt đầu bằng cách đăng ký phương tiện đầu tiên của bạn
            </p>
            <button
              className="bg-blue-500 text-white px-6 py-3 rounded-xl font-medium hover:bg-blue-600 
                         transition-colors duration-300"
              onClick={() => navigate("/user/register-vehicle")}
            >
              Đăng ký ngay
            </button>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {data.map((vehicle) => (
              <VehicleCard
                key={vehicle._id}
                vehicle={vehicle}
                onClick={setSelectedVehicle}
              />
            ))}
          </div>
        )}

        {/* Modal */}
        {selectedVehicle && (
          <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl max-w-6xl w-full max-h-[95vh] flex flex-col shadow-2xl">
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6 rounded-t-3xl flex-shrink-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-white bg-opacity-20 rounded-2xl flex items-center justify-center text-2xl font-bold">
                      {selectedVehicle.brand.charAt(0)}
                    </div>
                    <div>
                      <h2 className="text-3xl font-bold mb-1">
                        {selectedVehicle.brand}
                      </h2>
                      <p className="text-blue-100 text-lg">
                        {selectedVehicle.licensePlate}
                      </p>
                    </div>
                  </div>
                  <button
                    className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center 
                               hover:bg-opacity-30 transition-all duration-300 hover:scale-110"
                    onClick={() => setSelectedVehicle(null)}
                  >
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Modal Content */}
              <div className="flex-1 overflow-y-auto">
                <div className="p-6">
                  {/* Quick Info Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                    <div className="bg-blue-50 rounded-xl p-4 text-center">
                      <div className="text-2xl font-bold text-blue-600">
                        {selectedVehicle.licensePlate}
                      </div>
                      <div className="text-sm text-blue-500 font-medium">
                        Biển số
                      </div>
                    </div>
                    <div className="bg-purple-50 rounded-xl p-4 text-center">
                      <div className="text-2xl font-bold text-purple-600">
                        {selectedVehicle.capacity} cc
                      </div>
                      <div className="text-sm text-purple-500 font-medium">
                        Dung tích
                      </div>
                    </div>
                    <div className="bg-green-50 rounded-xl p-4 text-center">
                      <div
                        className={`text-2xl font-bold ${
                          selectedVehicle.status === "active"
                            ? "text-green-600"
                            : "text-red-600"
                        }`}
                      >
                        {selectedVehicle.status === "active"
                          ? "Hoạt động"
                          : "Tạm dừng"}
                      </div>
                      <div
                        className={`text-sm font-medium ${
                          selectedVehicle.status === "active"
                            ? "text-green-500"
                            : "text-red-500"
                        }`}
                      >
                        Trạng thái
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                    {/* Left Column - Personal & Technical Info */}
                    <div className="space-y-6">
                      {/* Owner Information */}
                      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                        <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-4">
                          <h3 className="text-lg font-semibold flex items-center">
                            <svg
                              className="w-5 h-5 mr-2"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                              />
                            </svg>
                            Thông tin chủ sở hữu
                          </h3>
                        </div>
                        <div className="p-4 space-y-3">
                          <InfoRow
                            label="Họ và tên"
                            value={selectedVehicle.ownerName}
                          />
                          <InfoRow
                            label="Địa chỉ"
                            value={selectedVehicle.address}
                          />
                        </div>
                      </div>

                      {/* Vehicle Technical Info */}
                      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                        <div className="bg-gradient-to-r from-purple-500 to-purple-600 text-white p-4">
                          <h3 className="text-lg font-semibold flex items-center">
                            <svg
                              className="w-5 h-5 mr-2"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                              />
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                              />
                            </svg>
                            Thông số kỹ thuật
                          </h3>
                        </div>
                        <div className="p-4 space-y-3">
                          <InfoRow
                            label="Nhãn hiệu"
                            value={selectedVehicle.brand}
                          />
                          <InfoRow
                            label="Số loại"
                            value={selectedVehicle.modelCode}
                          />
                          <InfoRow
                            label="Màu sơn"
                            value={selectedVehicle.color}
                          />
                          <InfoRow
                            label="Dung tích xi-lanh"
                            value={`${selectedVehicle.capacity} cc`}
                          />
                          <InfoRow
                            label="Số máy"
                            value={selectedVehicle.engineNumber}
                          />
                          <InfoRow
                            label="Số khung"
                            value={selectedVehicle.chassisNumber}
                          />
                        </div>
                      </div>

                      {/* Lịch sử ra vào của biển số đó*/}
                      {/* Lịch sử ra vào của biển số đó */}
                      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                        {/* Header */}
                        <div className="bg-gradient-to-r from-purple-500 to-purple-600 text-white p-4">
                          <h3 className="text-lg font-semibold flex items-center">
                            <svg
                              className="w-5 h-5 mr-2"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M3 7h18M3 12h18M3 17h18"
                              />
                            </svg>
                            Lịch sử ra vào
                          </h3>
                        </div>

                        {/* Nội dung */}
                        <div className="p-4">
                          <div className="max-h-64 overflow-y-auto">
                            {tickets.length > 0 ? (
                              <>
                                <table className="min-w-full border border-gray-200 rounded-lg overflow-hidden">
                                  <thead className="bg-gray-100">
                                    <tr>
                                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                                        Biển số
                                      </th>
                                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                                        Loại xe
                                      </th>
                                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                                        Thời gian vào
                                      </th>
                                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                                        Thời gian ra
                                      </th>
                                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                                        Vị trí bãi
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody className="bg-white divide-y divide-gray-200">
                                    {tickets
                                      .filter(
                                        (ticket) =>
                                          ticket.vehicle.plate ===
                                          selectedVehicle?.licensePlate
                                      )
                                      .map((ticket, index) => (
                                        <tr
                                          key={index}
                                          className="hover:bg-gray-50"
                                        >
                                          <td className="px-3 py-2 text-sm text-gray-700">
                                            {ticket.vehicle.plate}
                                          </td>
                                          <td className="px-3 py-2 text-sm text-gray-700">
                                            {ticket.vehicle.type}
                                          </td>
                                          <td className="px-3 py-2 text-sm text-gray-500">
                                            {new Date(
                                              ticket.timeIn
                                            ).toLocaleString("vi-VN")}
                                          </td>
                                          <td className="px-3 py-2 text-sm text-gray-500">
                                            {ticket.timeOut
                                              ? new Date(
                                                  ticket.timeOut
                                                ).toLocaleString("vi-VN")
                                              : "Chưa ra"}
                                          </td>
                                          <td className="px-3 py-2 text-sm text-gray-500">
                                            {ticket.stationary
                                              ? ticket.stationary
                                              : "Không có"}
                                          </td>
                                        </tr>
                                      ))}
                                  </tbody>
                                </table>

                                {/* Thêm phần hiển thị vị trí hiện tại */}
                                <div className="mt-4 p-3 border rounded-lg bg-gray-50">
                                  <p className="text-sm text-gray-700">
                                    Xe hiện tại đang ở bãi:{" "}
                                    <span className="font-semibold text-blue-600">
                                      {tickets.find(
                                        (ticket) =>
                                          ticket.vehicle.plate ===
                                            selectedVehicle?.licensePlate &&
                                          !ticket.timeOut
                                      )?.stationary || "Không có"}
                                    </span>
                                  </p>
                                </div>
                              </>
                            ) : (
                              <p className="text-gray-500">
                                Không có lịch sử vé nào.
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right Column - Registration & Images */}
                    <div className="space-y-6">
                      {/* Registration Information */}
                      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                        <div className="bg-gradient-to-r from-green-500 to-green-600 text-white p-4">
                          <h3 className="text-lg font-semibold flex items-center">
                            <svg
                              className="w-5 h-5 mr-2"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                              />
                            </svg>
                            Thông tin đăng ký
                          </h3>
                        </div>
                        <div className="p-4 space-y-3">
                          <InfoRow
                            label="Biển kiểm soát"
                            value={selectedVehicle.licensePlate}
                          />
                          <InfoRow
                            label="Ngày đăng ký lần đầu"
                            value={formatDate(
                              selectedVehicle.firstRegistrationDate
                            )}
                          />
                          <InfoRow
                            label="Ngày đăng ký hiện tại"
                            value={formatDate(selectedVehicle.registrationDate)}
                          />
                          <InfoRow
                            label="Cơ quan cấp"
                            value={selectedVehicle.issuingAuthority}
                          />
                          <InfoRow
                            label="Ngày cấp đăng ký"
                            value={formatDate(selectedVehicle.issuedDate)}
                          />
                        </div>
                      </div>

                      {/* Registration Images */}
                      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                        <div className="bg-gradient-to-r from-orange-500 to-orange-600 text-white p-4">
                          <h3 className="text-lg font-semibold flex items-center">
                            <svg
                              className="w-5 h-5 mr-2"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                              />
                            </svg>
                            Hình ảnh đăng ký ({selectedVehicle.url.length})
                          </h3>
                        </div>
                        <div className="p-4">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {selectedVehicle.url.map((image, index) => (
                              <div
                                key={index}
                                className="group relative overflow-hidden rounded-xl bg-gray-50"
                              >
                                <img
                                  src={image}
                                  alt={`Đăng ký ${index + 1}`}
                                  className="w-full h-32 object-cover transition-all duration-300 group-hover:scale-110"
                                />
                                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 flex items-center justify-center">
                                  <div className="text-white opacity-0 group-hover:opacity-100 transition-opacity">
                                    <svg
                                      className="w-8 h-8"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                                      />
                                    </svg>
                                  </div>
                                </div>
                                <div className="absolute bottom-2 left-2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">
                                  Ảnh {index + 1}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default UserVehicleInfo;
