import React, { useState } from "react";

const TicketsTable = ({ data, startIndex }) => {
  const [selectedTicket, setSelectedTicket] = useState(null);

  const tickets = data || [];

  return (
    <>
      <table className="table table-striped table-hover">
        <thead>
          <tr>
            <th>STT</th>
            <th>Biển số</th>
            <th>Thời gian vào</th>
            <th>Thời gian ra</th>
            <th>Chi tiết</th>
          </tr>
        </thead>
        <tbody>
          {tickets.map((ticket, index) => (
            <tr key={index}>
              {/* STT phải tính dựa trên startIndex */}
              <td>{startIndex + index + 1}</td>
              <td>{ticket.licensePlate || ticket.vehicle?.plate}</td>
              <td>{ticket.checkInTime || new Date(ticket.timeIn).toLocaleString()}</td>
              <td>
                {ticket?.checkOutTime.toLocaleString() !== "Invalid Date"
                  ? ticket.checkOutTime
                  : ticket.timeOut
                    ? new Date(ticket.timeOut).toLocaleString() !== "Invalid Date"
                      ? new Date(ticket.timeOut).toLocaleString()
                      : "Đang trong bãi"
                    : "Đang trong bãi"}
              </td>

              <td>
                <button
                  type="button"
                  className="btn btn-info"
                  onClick={() => {
                    setSelectedTicket(ticket)
                    console.log("Selected Ticket:", ticket);
                  }}
                >
                  Xem chi tiết
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <TicketDetailModal ticket={selectedTicket} onClose={() => setSelectedTicket(null)} />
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
            <tr><td style={{ width: "150px" }}>Biển số</td><td>{ticket.licensePlate || "-"}</td></tr>
            <tr><td>Mã chủ xe</td><td>{ticket.owner || "-"}</td></tr>
            <tr><td>Bãi đỗ</td><td>{ticket.parkingLot || "-"}</td></tr>
            <tr><td>Thời gian vào</td><td>{ticket.checkInTime || "-"}</td></tr>
            <tr>
              <td>Thời gian ra</td>
              <td>{ticket.checkOutTime.toLocaleString() !== "Invalid Date" ? ticket.checkOutTime.toLocaleString() : "Đang trong bãi"}</td>
            </tr>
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

export default TicketsTable;
