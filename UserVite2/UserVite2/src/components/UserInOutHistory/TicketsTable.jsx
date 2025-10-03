import React from "react";

const TicketsTable = ({ data }) => {
  return (
    <table className="table table-striped table-hover">
      <thead>
        <tr>
          <th>STT</th>
          <th>Biển số</th>
          <th>Bãi đỗ</th>
          <th>Thời gian vào</th>
          <th>Thời gian ra</th>
          <th>Chi phí</th>
        </tr>
      </thead>
      <tbody>
        {data.map((ticket, index) => (
          <tr key={index}>
            <td>{index + 1}</td>
            <td>{ticket.licensePlate}</td>
            <td>{ticket.parkingLot}</td>
            <td>{ticket.checkInTime}</td>
            <td>{ticket.checkOutTime || "Đang trong bãi"}</td>
            <td>{ticket.price}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export default TicketsTable;
