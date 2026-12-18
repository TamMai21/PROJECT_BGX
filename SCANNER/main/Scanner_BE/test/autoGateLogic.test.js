const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const axios = require("axios");

const servicePath = path.resolve(__dirname, "../src/auto/services/detachServices_plate_recognizer.js");
const sessionApiPath = path.resolve(__dirname, "../src/services/scannerParkingSessionApi.js");
const faceServicePath = path.resolve(__dirname, "../src/auto/services/executor/recognizeFaceServices.js");
const storagePath = path.resolve(__dirname, "../src/auto/services/parkingImageStorage.js");
const executorPath = path.resolve(__dirname, "../src/auto/services/executor/executorServices.js");
const socketPath = path.resolve(__dirname, "../src/config/sockerConfig.js");

const createResStub = () => {
  const out = { statusCode: 200, body: null };
  return {
    out,
    res: {
      status(code) {
        out.statusCode = code;
        return this;
      },
      json(payload) {
        out.body = payload;
        return this;
      },
    },
  };
};

const setupHarness = ({
  ocrBePlate = "12B116888",
  trainFaceResult = { EC: 1, success: true, faceId: "face-a" },
  compareFaceResult = { EC: 1, message: "Khớp", DT: { success: true, matchFound: true, faceRemoved: true } },
  initialRedis = new Map(),
} = {}) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "bgx-auto-test-"));
  const frontImg = path.join(tmpDir, "front.jpg");
  const backImg = path.join(tmpDir, "back.jpg");
  fs.writeFileSync(frontImg, Buffer.from("front"));
  fs.writeFileSync(backImg, Buffer.from("back"));

  const redisActive = new Map(initialRedis);
  const historyCalls = [];
  const slotCalls = [];
  let currentCompareResult = compareFaceResult;
  let currentTrainResult = trainFaceResult;
  let currentOcrBePlate = ocrBePlate;
  let userFoundFlag = true;

  const originalAxiosPost = axios.post;
  axios.post = async (url, payload) => {
    if (String(url).includes("/detect")) {
      return { data: { EC: 1, plate: currentOcrBePlate } };
    }
    if (String(url).includes("/api/user/findByLicensePlate")) {
      if (!userFoundFlag) {
        return { data: { EC: 0, DT: null } };
      }
      return {
        data: {
          EC: 1,
          DT: {
            userData: {
              userCode: "22222231",
              name: "Khôi Nguyên",
              activePackage: {
                packageName: "Gói tiết kiệm",
                status: "ACTIVE",
                expiresAt: "2099-01-01T00:00:00.000Z",
              },
            },
          },
        },
      };
    }
    if (String(url).includes("/api/parking-lot/change-slot")) {
      slotCalls.push(payload);
      return { data: { EC: 1 } };
    }
    if (String(url).includes("/api/employee/handleSaveInOutHistory")) {
      historyCalls.push(payload);
      return { data: { EC: 1, DT: payload } };
    }
    throw new Error(`Unexpected axios.post URL: ${url}`);
  };

  delete require.cache[servicePath];
  require.cache[sessionApiPath] = {
    id: sessionApiPath,
    filename: sessionApiPath,
    loaded: true,
    exports: {
      lookupParkingSession: async ({ stationCode, vehicleKey }) => {
        return redisActive.get(`${stationCode}:${vehicleKey}`) || null;
      },
      saveParkingSession: async ({ stationCode, vehicleKey, session }) => {
        const key = `${stationCode}:${vehicleKey}`;
        if (["COMPLETED", "PROCESSED"].includes(String(session.status || "").toUpperCase())) {
          redisActive.delete(key);
        } else {
          redisActive.set(key, session);
        }
        return { sessionId: session.sessionId, status: session.status };
      },
    },
  };
  require.cache[faceServicePath] = {
    id: faceServicePath,
    filename: faceServicePath,
    loaded: true,
    exports: {
      checkCollectionExists: async () => false,
      checkOrCreateCollection: async () => true,
      trainFaceFromLocalImage: async () => currentTrainResult,
      compareAndRemoveSimilarFace: async () => currentCompareResult,
    },
  };
  require.cache[storagePath] = {
    id: storagePath,
    filename: storagePath,
    loaded: true,
    exports: {
      uploadParkingImages: async ({ direction }) => ({
        frontImagePath: `s3/${direction}/front.jpg`,
        backImagePath: `s3/${direction}/back.jpg`,
      }),
    },
  };
  require.cache[executorPath] = {
    id: executorPath,
    filename: executorPath,
    loaded: true,
    exports: { recognizePlateExecutor: async () => ({}) },
  };
  require.cache[socketPath] = {
    id: socketPath,
    filename: socketPath,
    loaded: true,
    exports: { getLatestRfidData: () => null },
  };

  const { recognizePlate2, isActiveRedisAutoSession, calculateGuestCarFee, _resetAutomaticRequestCache } = require(servicePath);

  const callRecognize = async ({ fePlate = "12B116888", station = "9", hasBack = true, detections = [], vehicleTypes = "" } = {}) => {
    const { out, res } = createResStub();
    const req = {
      headers: {},
      files: {
        imageFront: [{ path: frontImg }],
        ...(hasBack ? { imageBack: [{ path: backImg }] } : {}),
      },
      body: {
        data: JSON.stringify({ stationaryId: station, plateNumber: fePlate, detections, vehicleTypes }),
      },
    };
    await recognizePlate2(req, res);
    return out;
  };

    return {
    redisActive,
    historyCalls,
    slotCalls,
    callRecognize,
    isActiveRedisAutoSession,
    calculateGuestCarFee,
    resetCache: _resetAutomaticRequestCache,
    setCompareResult: (val) => { currentCompareResult = val; },
    setTrainResult: (val) => { currentTrainResult = val; },
    setOcrBePlate: (val) => { currentOcrBePlate = val; },
    setUserFound: (found) => { userFoundFlag = found; },
    cleanup: () => {
      axios.post = originalAxiosPost;
      fs.rmSync(tmpDir, { recursive: true, force: true });
    },
  };
};

test("IN saves Face A in Redis, mismatched Face B blocks OUT without deleting Redis/DB, matched Face A clears Redis and records OUT history", async () => {
  const h = setupHarness();
  try {
    // 1. Person A enters with plate 12B116888 (not in Redis)
    const entryRes = await h.callRecognize({ fePlate: "12B116888", station: "9" });
    assert.equal(entryRes.body.EC, 1);
    assert.equal(entryRes.body.DT.mode, "IN");
    assert.equal(h.redisActive.has("9:12b116888"), true);
    assert.equal(h.historyCalls.length, 1);
    assert.equal(h.historyCalls[0].type, "IN");

    // Simulate >10s elapsed before vehicle arrives at exit gate
    h.resetCache();

    // 2. Person B tries to exit with same plate 12B116888 even when port 5000 misreads 12B1116888
    h.setOcrBePlate("12B1116888");
    h.setCompareResult({ EC: 0, message: "Không tìm thấy khuôn mặt tương đồng", DT: { success: true, matchFound: false } });
    const blockedRes = await h.callRecognize({ fePlate: "12B116888", station: "9" });
    assert.equal(blockedRes.body.EC, -1);
    assert.equal(blockedRes.body.DT.blocked, true);
    assert.equal(blockedRes.body.DT.faceMatch, false);
    // Redis active entry MUST remain and no OUT history recorded
    assert.equal(h.redisActive.has("9:12b116888"), true);
    assert.equal(h.historyCalls.length, 1);

    // 3. Person A immediately retries exit right after Person B was blocked (no 10s lockout!) -> matched Face A
    h.setOcrBePlate("12B116888");
    h.setCompareResult({ EC: 1, message: "Khớp 99%", DT: { success: true, matchFound: true, faceRemoved: true } });
    const exitRes = await h.callRecognize({ fePlate: "12B116888", station: "9" });
    assert.equal(exitRes.body.EC, 1);
    assert.equal(exitRes.body.DT.mode, "OUT");
    assert.equal(exitRes.body.DT.faceMatch, true);
    // Redis active entry is deleted, and MongoDB history records OUT (not deleted)
    assert.equal(h.redisActive.has("9:12b116888"), false);
    assert.equal(h.historyCalls.length, 2);
    assert.equal(h.historyCalls[1].type, "OUT");
  } finally {
    h.cleanup();
  }
});

test("rejects entry when Face A is missing or undetectable, and ignores stale Mongo fallback without collectionId", async () => {
  const initialRedis = new Map([
    ["9:12b116888", { sessionId: "mongo-abc-123", status: "IN_PROGRESS", licensePlate: "12b116888" }],
  ]);
  const h = setupHarness({
    initialRedis,
    trainFaceResult: { EC: 0, success: false, message: "Không tìm thấy khuôn mặt trong ảnh" },
  });
  try {
    assert.equal(h.isActiveRedisAutoSession(initialRedis.get("9:12b116888")), false);
    const resNoFace = await h.callRecognize({ fePlate: "12B116888", station: "9" });
    assert.equal(resNoFace.body.EC, -1);
    assert.equal(resNoFace.body.DT.mode, "IN");
    assert.equal(h.historyCalls.length, 0);
  } finally {
    h.cleanup();
  }
});

test("compareAndRemoveSimilarFace returns EC=-1 (never EC=1) when Rekognition throws", async () => {
  const { RekognitionClient } = require("@aws-sdk/client-rekognition");
  const originalSend = RekognitionClient.prototype.send;
  RekognitionClient.prototype.send = async () => {
    const err = new Error("There are no faces in the image.");
    err.name = "InvalidParameterException";
    throw err;
  };
  const tmpFile = path.join(os.tmpdir(), `bgx-face-err-${Date.now()}.jpg`);
  fs.writeFileSync(tmpFile, Buffer.from("img"));
  try {
    delete require.cache[faceServicePath];
    const { compareAndRemoveSimilarFace } = require(faceServicePath);
    const result = await compareAndRemoveSimilarFace(tmpFile, 90, "test-collection");
    assert.equal(result.EC, -1);
    assert.equal(result.DT.matchFound, false);
  } finally {
    RekognitionClient.prototype.send = originalSend;
    delete require.cache[faceServicePath];
    fs.rmSync(tmpFile, { force: true });
  }
});

test("car detected on camera skips face verification at entry and exit and calculates tiered guest fees", async () => {
  const h = setupHarness({
    ocrBePlate: "59V19379",
    trainFaceResult: { EC: 0, success: false, message: "Không tìm thấy khuôn mặt trong ảnh" },
    compareFaceResult: { EC: 0, message: "Không tìm thấy khuôn mặt tương đồng", DT: { success: true, matchFound: false } },
  });
  h.setUserFound(false);
  try {
    // Tier pricing unit checks
    const now = new Date("2026-12-18T12:00:00.000Z");
    assert.equal(h.calculateGuestCarFee(new Date(now.getTime() - 2 * 3600e3), now).parkingFee, 30000);
    assert.equal(h.calculateGuestCarFee(new Date(now.getTime() - 4 * 3600e3), now).parkingFee, 60000);
    assert.equal(h.calculateGuestCarFee(new Date(now.getTime() - 8 * 3600e3), now).parkingFee, 60000);
    assert.equal(h.calculateGuestCarFee(new Date(now.getTime() - 10 * 3600e3), now).parkingFee, 100000);
    assert.equal(h.calculateGuestCarFee(new Date(now.getTime() - 24 * 3600e3), now).parkingFee, 100000);
    assert.equal(h.calculateGuestCarFee(new Date(now.getTime() - 25.5 * 3600e3), now).parkingFee, 110000);

    // 1. Guest car IN with CarFront detection (no face check required, even without imageBack)
    const entryRes = await h.callRecognize({
      fePlate: "59V19379",
      station: "9",
      hasBack: false,
      detections: [{ class_id: 0, class_name: "CarFront", confidence: 0.79 }],
      vehicleTypes: "Ô tô",
    });
    assert.equal(entryRes.body.EC, 3);
    assert.equal(entryRes.body.DT.mode, "IN");
    assert.equal(entryRes.body.DT.isCar, true);
    assert.equal(entryRes.body.DT.amount, null);
    assert.equal(h.redisActive.has("9:59v19379"), true);

    // Backdate entry timeIn by 5 hours -> should be 60,000 VND on exit
    const session = h.redisActive.get("9:59v19379");
    session.timeIn = new Date(Date.now() - 5 * 3600 * 1000).toISOString();
    h.redisActive.set("9:59v19379", session);
    h.resetCache();

    // 2. Guest car OUT with plate match only (face check skipped)
    const exitRes = await h.callRecognize({
      fePlate: "59V19379",
      station: "9",
      hasBack: true,
      detections: [{ class_id: 0, class_name: "CarFront", confidence: 0.82 }],
      vehicleTypes: "Ô tô",
    });
    assert.equal(exitRes.body.EC, 2);
    assert.equal(exitRes.body.DT.mode, "OUT");
    assert.equal(exitRes.body.DT.isCar, true);
    assert.equal(exitRes.body.DT.faceSkipped, true);
    assert.equal(exitRes.body.DT.parkingFee, 60000);
    assert.equal(h.redisActive.has("9:59v19379"), false);
  } finally {
    h.cleanup();
  }
});
