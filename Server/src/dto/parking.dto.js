const { asPlainObject, compact, asId } = require("./dtoUtils");

const toParkingLotDto = (source) => {
  const lot = asPlainObject(source);
  return compact({
    id: asId(lot.parkingLotId || lot.id),
    name: lot.parkingLotName || lot.name,
    capacity: lot.capacity,
    availableSlots: lot.availableSlots,
    status: lot.status,
    description: lot.description,
  });
};

module.exports = { toParkingLotDto };
