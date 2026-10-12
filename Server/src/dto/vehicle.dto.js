const { asPlainObject, compact, asId } = require("./dtoUtils");

const toVehicleDto = (source) => {
  const vehicle = asPlainObject(source);
  return compact({
    id: asId(vehicle.vehicleId || vehicle.id || vehicle._id),
    ownerUserCode: vehicle.userCode || vehicle.ownerUserCode,
    licensePlate: vehicle.licensePlate || vehicle.license_plate || vehicle.plate,
    type: vehicle.type || vehicle.vehicleType || vehicle.role,
    model: vehicle.model,
    manufacturer: vehicle.manufacturer || vehicle.manufacture,
    year: vehicle.year,
    color: vehicle.color,
    status: vehicle.status,
    images: vehicle.images,
  });
};

module.exports = { toVehicleDto };
