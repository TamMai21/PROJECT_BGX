import React from "react";

const TicketsTable = ({ data }) => {
  return (
    <table className="table table-striped table-hover">
      <thead>
        <tr>
          <th>Mã phiếu</th>
          <th>Biển số</th>
          <th>Chủ xe</th>
          <th>Bãi đỗ</th>
          <th>Thời gian vào</th>
          <th>Thời gian ra</th>
        </tr>
      </thead>
      <tbody>
        {data.map((ticket, index) => (
          <tr key={index}>
            <td>{ticket.id}</td>
            <td>{ticket.licensePlate}</td>
            <td>{ticket.owner}</td>
            <td>{ticket.parkingLot}</td>
            <td>{ticket.checkInTime}</td>
            <td>{ticket.checkOutTime || "Đang trong bãi"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export default TicketsTable;
