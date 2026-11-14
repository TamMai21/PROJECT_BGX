const axios = require("axios");

const serverUrl = (process.env.MAIN_SERVER_URL || "https://smartpark.cellvany.id.vn").replace(/\/$/, "");
const endpoint = `${serverUrl}/api/internal/scanner/parking-sessions`;

const getHeaders = () => {
  const apiKey = process.env.SCANNER_EVIDENCE_API_KEY;
  if (!apiKey) throw new Error("SCANNER_EVIDENCE_API_KEY is required for scanner session storage");
  return { "x-scanner-api-key": apiKey, "Content-Type": "application/json" };
};

async function lookupParkingSession({ flow, stationCode, vehicleKey }) {
  const response = await axios.post(`${endpoint}/lookup`, {
    flow, stationCode, vehicleKey,
    // Backward compatibility with the first deployed Auto endpoint contract.
    ...(flow === "auto" ? { licensePlate: vehicleKey } : {}),
  }, {
    headers: getHeaders(), timeout: 10000
  });
  if (response.data?.EC !== 1) throw new Error(response.data?.EM || "Parking session lookup failed");
  return response.data.DT?.record || null;
}

async function saveParkingSession({ flow, stationCode, vehicleKey, session }) {
  const response = await axios.put(endpoint, {
    flow, stationCode, vehicleKey, session,
    ...(flow === "auto" ? { licensePlate: vehicleKey } : {}),
  }, {
    headers: getHeaders(), timeout: 10000
  });
  if (response.data?.EC !== 1) throw new Error(response.data?.EM || "Parking session save failed");
  return response.data.DT;
}

module.exports = { lookupParkingSession, saveParkingSession };
