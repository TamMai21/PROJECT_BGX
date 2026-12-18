// chuan hoa bien so xe tren server chinh
const normalizeLicensePlate = (licensePlate = "") => {
  if (!licensePlate) return "";
  return String(licensePlate)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
};

const areLicensePlatesEqual = (plateA, plateB) => {
  const normalizedA = normalizeLicensePlate(plateA);
  const normalizedB = normalizeLicensePlate(plateB);
  return Boolean(normalizedA) && normalizedA === normalizedB;
};

const buildNormalizedPlateRegex = (licensePlate) => {
  const normalized = normalizeLicensePlate(licensePlate);
  if (!normalized) return null;
  const pattern = normalized.split("").join("[^a-z0-9]*");
  return new RegExp(`^[^a-z0-9]*${pattern}[^a-z0-9]*$`, "i");
};

module.exports = {
  normalizeLicensePlate,
  areLicensePlatesEqual,
  buildNormalizedPlateRegex,
};
