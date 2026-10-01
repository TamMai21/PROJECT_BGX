const { asPlainObject, compact, asId, asIsoDate } = require("./dtoUtils");
const { toUserProfileDto } = require("./user.dto");
const { toParkingLotDto } = require("./parking.dto");

const toEmployeeDto = (source) => {
  const employee = asPlainObject(source);
  return compact({
    ...toUserProfileDto(employee),
    employeeId: asId(employee.employeeId),
    hiredAt: asIsoDate(employee.hiredAt),
    assignedParkingLot: employee.ParkingLot || employee.parkingLot
      ? toParkingLotDto(employee.ParkingLot || employee.parkingLot)
      : undefined,
  });
};

module.exports = { toEmployeeDto };
