import React, { useState } from "react";

const TicketsTable = ({ data }) => {
  const [selectedTicket, setSelectedTicket] = useState(null);

  // Nếu không truyền data, dùng sampleTickets
  const tickets = data;

  const handleShowDetail = (ticket) => {
    setSelectedTicket(ticket);
  };
  const handleCloseModal = () => {
    setSelectedTicket(null);
  };

  return (
    <>
      <table className="table table-striped table-hover">
        <thead>
          <tr>
            <th>STT</th>
            <th>Biển số</th>
            {/* <th>Chủ xe</th> */}
            {/* <th>Bãi đỗ</th> */}
            <th>Thời gian vào</th>
            <th>Thời gian ra</th>
            <th>Chi tiết</th>
          </tr>
        </thead>
        <tbody>
          {tickets.map((ticket, index) => (
            <tr key={index}>
              <td>{index + 1}</td>
              <td>{ticket.vehicle?.plate}</td>
              {/* <td>{ticket.owner || "-"}</td> */}
              {/* <td>{ticket.parkingLotName}</td> */}
              <td>{new Date(ticket.timeIn).toLocaleString()}</td>
              <td>{ticket.timeOut ? new Date(ticket.timeOut).toLocaleString() : "Đang trong bãi"}</td>
              <td>
                <button
                  type="button"
                  className="btn btn-info"
                  onClick={() => handleShowDetail(ticket)}
                >
                  Xem chi tiết
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <TicketDetailModal ticket={selectedTicket} onClose={handleCloseModal} />
    </>
  );
};

const TicketDetailModal = ({ ticket, onClose }) => {
  if (!ticket) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
    >
      <div
        style={{
          background: "#fff",
          padding: "24px",
          borderRadius: "12px",
          minWidth: "360px",
          maxWidth: "500px",
          width: "90%",
          boxShadow: "0 8px 20px rgba(0,0,0,0.2)",
        }}
      >
        <h4 style={{ marginBottom: "16px" }}>Chi tiết vé</h4>
        <table className="table table-bordered" style={{ marginBottom: "16px" }}>
          <tbody>
            <tr><td>User Code</td><td>{ticket.userCode || "-"}</td></tr>
            <tr><td>Trạm</td><td>{ticket.stationId || "-"}</td></tr>
            <tr><td>Bãi đỗ</td><td>{ticket.parkingLotName || "-"}</td></tr>
            <tr><td>Điểm quét</td><td>{ticket.stationary || "-"}</td></tr>
            <tr><td>Biển số</td><td>{ticket.vehicle?.plate || "-"}</td></tr>
            <tr><td>Loại xe</td><td>{ticket.vehicle?.type || "-"}</td></tr>
            <tr><td>Thời gian vào</td><td>{new Date(ticket.timeIn).toLocaleString()}</td></tr>
            <tr>
              <td>Thời gian ra</td>
              <td>{ticket.timeOut ? new Date(ticket.timeOut).toLocaleString() : "Đang trong bãi"}</td>
            </tr>
            <tr><td>Loại quét</td><td>{ticket.type}</td></tr>
          </tbody>
        </table>
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button className="btn btn-secondary" onClick={onClose}>
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};


const sampleTickets = [

];



export default TicketsTable;
