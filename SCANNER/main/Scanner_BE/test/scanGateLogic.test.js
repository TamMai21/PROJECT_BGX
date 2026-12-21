const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const axios = require("axios");

const scanServicePath = path.resolve(__dirname, "../src/services/detachServices_plate_recognizer.js");
const autoServicePath = path.resolve(__dirname, "../src/auto/services/detachServices_plate_recognizer.js");
const sessionApiPath = path.resolve(__dirname, "../src/services/scannerParkingSessionApi.js");
const scanFacePath = path.resolve(__dirname, "../src/services/executor/recognizeFaceServices.js");
const autoFacePath = path.resolve(__dirname, "../src/auto/services/executor/recognizeFaceServices.js");
const storagePath = path.resolve(__dirname, "../src/auto/services/parkingImageStorage.js");
const executorPath = path.resolve(__dirname, "../src/services/executor/executorServices.js");
const autoExecutorPath = path.resolve(__dirname, "../src/auto/services/executor/executorServices.js");
const socketPath = path.resolve(__dirname, "../src/config/sockerConfig.js");
const cleanupQueuePath = path.resolve(__dirname, "../src/services/faceCleanupQueue.js");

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

const setupCrossLaneHarness = () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "bgx-cross-test-"));
  const frontImg = path.join(tmpDir, "front.jpg");
  const backImg = path.join(tmpDir, "back.jpg");
  fs.writeFileSync(frontImg, Buffer.from("front"));
  fs.writeFileSync(backImg, Buffer.from("back"));

  const redisStore = new Map(); // `${flow}:${stationCode}:${vehicleKey.toLowerCase()}`
  const faceCalls = [];
  const cleanupCalls = [];
  let rfidCardUser = {
    userCode: "22222231",
    name: "Khôi Nguyên",
    role: "Sinh viên",
    rfidCard: "CARD_A",
    activePackage: {
      packageName: "Gói tiết kiệm",
      status: "ACTIVE",
      expiresAt: "2099-01-01T00:00:00.000Z",
    },
  };
  let userVehicles = [{ licensePlate: "12B116888", type: "Xe máy" }];
  let plateFromOcr = "12B116888";
  let faceMatchOk = true;
  let faceWarningMode = false;

  const originalAxiosPost = axios.post;
  const originalAxiosGet = axios.get;

  axios.get = async (url) => {
    if (String(url).includes("/api/user/vehicles-by-usercode")) {
      return { data: { EC: 1, DT: userVehicles } };
    }
    if (String(url).includes("/api/parking-lot/")) {
      return { data: { EC: 1, DT: { parkingLotName: "Bãi T" } } };
    }
    throw new Error(`Unexpected axios.get URL: ${url}`);
  };

  axios.post = async (url) => {
    if (String(url).includes("/detect")) {
      return { data: { EC: 1, plate: plateFromOcr, vehicle: { type: "Xe máy", score: 0.9 } } };
    }
    if (String(url).includes("/api/user/infomation")) {
      return { data: { EC: 1, DT: rfidCardUser } };
    }
    if (String(url).includes("/api/user/findByLicensePlate")) {
      if (plateFromOcr.toLowerCase() === "12b116888") {
        return { data: { EC: 1, DT: { userData: rfidCardUser, vehicleData: userVehicles[0] } } };
      }
      return { data: { EC: 0, DT: null } };
    }
    if (String(url).includes("/api/employee/handleSaveInOutHistory")) {
      return { data: { EC: 1, DT: {} } };
    }
    if (String(url).includes("/api/parking-lot/change-slot")) {
      return { data: { EC: 1 } };
    }
    throw new Error(`Unexpected axios.post URL: ${url}`);
  };

  delete require.cache[scanServicePath];
  delete require.cache[autoServicePath];

  require.cache[sessionApiPath] = {
    id: sessionApiPath,
    filename: sessionApiPath,
    loaded: true,
    exports: {
      lookupParkingSession: async ({ flow, stationCode, vehicleKey }) => {
        const norm = String(vehicleKey || "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
        const own = redisStore.get(`${flow}:${stationCode}:${norm}`);
        if (own) return own;
        const otherFlow = flow === "auto" ? "scan" : "auto";
        const cross = redisStore.get(`${otherFlow}:${stationCode}:${norm}`);
        if (cross && cross.isRegisteredUser && !cross.isGuest && cross.status !== "COMPLETED") {
          return cross;
        }
        return null;
      },
      saveParkingSession: async ({ flow, stationCode, vehicleKey, session }) => {
        const norm = String(vehicleKey || "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
        if (["COMPLETED", "PROCESSED"].includes(String(session.status || "").toUpperCase())) {
          redisStore.delete(`${flow}:${stationCode}:${norm}`);
          for (const k of [norm, session.licensePlate, session.uid].filter(Boolean)) {
            const kn = String(k).replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
            redisStore.delete(`auto:${stationCode}:${kn}`);
            redisStore.delete(`scan:${stationCode}:${kn}`);
          }
        } else {
          redisStore.set(`${flow}:${stationCode}:${norm}`, { ...session, flow, stationCode });
        }
        return { sessionId: session.sessionId, status: session.status };
      },
    },
  };

  const makeFaceMock = (regionDefault) => ({
    DEFAULT_SCAN_REGION: regionDefault,
    checkCollectionExists: async () => false,
    checkOrCreateCollection: async () => true,
    trainFaceFromLocalImage: async (_path, collectionId, region = regionDefault) => {
      faceCalls.push({ op: "train", collectionId, region });
      return {
        EC: 1,
        success: true,
        faceId: "face-driver",
        primaryFaceId: "face-driver",
        secondaryFaceIds: ["face-passenger"],
        allFaceIds: ["face-driver", "face-passenger"],
        faceCount: 2,
        collectionId,
        collectionRegion: region,
      };
    },
    verifyExitFaces: async ({ similarityThreshold, collectionId, region = regionDefault }) => {
      faceCalls.push({ op: "compare", threshold: similarityThreshold, collectionId, region });
      if (faceWarningMode) {
        return {
          EC: 2,
          message: "Cảnh báo: Người lái lúc ra khớp với người đi cùng lúc vào (94.0%).",
          DT: { success: true, matchFound: true, matchType: "PRIMARY_TO_SECONDARY", warningConfirm: true, similarity: 94.0 },
        };
      }
      return faceMatchOk
        ? { EC: 1, message: "Khớp 99%", DT: { success: true, matchFound: true, matchType: "PRIMARY_TO_PRIMARY", warningConfirm: false } }
        : { EC: 0, message: "Không khớp", DT: { success: true, matchFound: false, warningConfirm: false } };
    },
    compareAndRemoveSimilarFace: async (_path, threshold, collectionId, region = regionDefault) => {
      faceCalls.push({ op: "compare", threshold, collectionId, region });
      return faceMatchOk
        ? { EC: 1, message: "Khớp 99%", DT: { success: true, matchFound: true, faceRemoved: true } }
        : { EC: 0, message: "Không khớp", DT: { success: true, matchFound: false } };
    },
  });

  require.cache[cleanupQueuePath] = {
    id: cleanupQueuePath,
    filename: cleanupQueuePath,
    loaded: true,
    exports: {
      enqueueFaceCleanup: (payload) => {
        cleanupCalls.push(payload);
        return true;
      },
    },
  };
  require.cache[scanFacePath] = { id: scanFacePath, filename: scanFacePath, loaded: true, exports: makeFaceMock("ap-southeast-2") };
  require.cache[autoFacePath] = { id: autoFacePath, filename: autoFacePath, loaded: true, exports: makeFaceMock("ap-southeast-1") };
  require.cache[storagePath] = {
    id: storagePath,
    filename: storagePath,
    loaded: true,
    exports: { uploadParkingImages: async ({ direction }) => ({ frontImagePath: `s3/${direction}/f.jpg`, backImagePath: `s3/${direction}/b.jpg` }) },
  };
  require.cache[executorPath] = { id: executorPath, filename: executorPath, loaded: true, exports: { recognizePlateExecutor: async () => ({}) } };
  require.cache[autoExecutorPath] = { id: autoExecutorPath, filename: autoExecutorPath, loaded: true, exports: { recognizePlateExecutor: async () => ({}) } };
  require.cache[socketPath] = { id: socketPath, filename: socketPath, loaded: true, exports: { getLatestRfidData: () => null } };

  const { recognizePlate: scanRecognizePlate, confirmScanExit } = require(scanServicePath);
  const { recognizePlate2: autoRecognizePlate, confirmAutoExit, _resetAutomaticRequestCache } = require(autoServicePath);

  const callScan = async ({ uid = "CARD_A", mode = "IN", stationCode = "9" } = {}) => {
    const { out, res } = createResStub();
    await scanRecognizePlate({
      headers: {},
      files: { imageFront: [{ path: frontImg }], imageBack: [{ path: backImg }] },
      body: { stationCode, cardData: JSON.stringify({ uid, mode }) },
    }, res);
    return out;
  };

  const callAuto = async ({ fePlate = "12B116888", station = "9" } = {}) => {
    const { out, res } = createResStub();
    await autoRecognizePlate({
      headers: {},
      files: { imageFront: [{ path: frontImg }], imageBack: [{ path: backImg }] },
      body: { data: JSON.stringify({ stationaryId: station, plateNumber: fePlate }) },
    }, res);
    return out;
  };

  const callConfirmAuto = async ({ confirmToken, approve }) => {
    const { out, res } = createResStub();
    await confirmAutoExit({ body: { confirmToken, approve } }, res);
    return out;
  };

  const callConfirmScan = async ({ confirmToken, approve }) => {
    const { out, res } = createResStub();
    await confirmScanExit({ body: { confirmToken, approve } }, res);
    return out;
  };

  return {
    redisStore,
    faceCalls,
    cleanupCalls,
    callScan,
    callAuto,
    callConfirmAuto,
    callConfirmScan,
    resetAutoCache: _resetAutomaticRequestCache,
    setPlate: (p) => { plateFromOcr = p; },
    setCardUser: (u) => { rfidCardUser = u; },
    setFaceMatch: (ok) => { faceMatchOk = ok; },
    setFaceWarning: (w) => { faceWarningMode = w; },
    cleanup: () => {
      axios.post = originalAxiosPost;
      axios.get = originalAxiosGet;
      fs.rmSync(tmpDir, { recursive: true, force: true });
    },
  };
};

test("scan IN blocks lost/account card when plate is not registered on that card", async () => {
  const h = setupCrossLaneHarness();
  try {
    h.setPlate("99Z99999");
    const res = await h.callScan({ uid: "CARD_A", mode: "IN" });
    assert.equal(res.body.EC, -1);
    assert.equal(res.body.EM, "Phương tiện chưa được đăng ký trên thẻ này");
    assert.equal(h.redisStore.size, 0);
    assert.equal(h.faceCalls.length, 0);
  } finally {
    h.cleanup();
  }
});

test("registered user: Auto IN -> Scan OUT and Scan IN -> Auto OUT both verify face+plate using shared collection & region", async () => {
  const h = setupCrossLaneHarness();
  try {
    // 1. Auto IN -> Scan OUT
    const autoIn = await h.callAuto({ fePlate: "12B116888" });
    assert.equal(autoIn.body.EC, 1);
    assert.equal(autoIn.body.DT.mode, "IN");

    const scanOut = await h.callScan({ uid: "CARD_A", mode: "OUT" });
    assert.equal(scanOut.body.EC, 1);
    assert.equal(scanOut.body.EM, "Cho phép xe ra!");
    assert.equal(h.redisStore.size, 0);
    const compare1 = h.faceCalls.filter(c => c.op === "compare").at(-1);
    assert.equal(compare1.region, "ap-southeast-1");
    assert.ok(compare1.collectionId.includes("12b116888"));

    h.resetAutoCache();

    // 2. Scan IN -> Auto OUT
    const scanIn = await h.callScan({ uid: "CARD_A", mode: "IN" });
    assert.equal(scanIn.body.EC, 1);
    assert.equal(h.redisStore.size, 2); // stored under CARD_A and 12b116888

    const autoOut = await h.callAuto({ fePlate: "12B116888" });
    assert.equal(autoOut.body.EC, 1);
    assert.equal(autoOut.body.DT.mode, "OUT");
    assert.equal(h.redisStore.size, 0); // both CARD_A and 12b116888 keys cleared
    const compare2 = h.faceCalls.filter(c => c.op === "compare").at(-1);
    assert.equal(compare2.region, "ap-southeast-2");
    assert.ok(compare2.collectionId.startsWith("scan_"));
  } finally {
    h.cleanup();
  }
});

test("driver-mismatch warning returns EC=4, waits for confirmation, rejects without deleting faces, and cleans all faces on approve", async () => {
  const h = setupCrossLaneHarness();
  try {
    await h.callAuto({ fePlate: "12B116888" });
    h.resetAutoCache();
    h.setFaceWarning(true);

    const warnRes = await h.callAuto({ fePlate: "12B116888" });
    assert.equal(warnRes.body.EC, 4);
    assert.equal(warnRes.body.DT.requireManualConfirm, true);
    assert.equal(warnRes.body.DT.faceWarning, true);
    assert.equal(h.redisStore.size, 1);
    assert.equal(h.cleanupCalls.length, 0);

    // Reject keeps Redis and faces intact
    const rejectRes = await h.callConfirmAuto({ confirmToken: warnRes.body.DT.confirmToken, approve: false });
    assert.equal(rejectRes.body.EC, -1);
    assert.equal(h.redisStore.size, 1);
    assert.equal(h.cleanupCalls.length, 0);

    // Retry & approve -> closes Redis AND enqueues cleanup for ALL faces in collection
    const warnRes2 = await h.callAuto({ fePlate: "12B116888" });
    assert.equal(warnRes2.body.EC, 4);
    const approveRes = await h.callConfirmAuto({ confirmToken: warnRes2.body.DT.confirmToken, approve: true });
    assert.equal(approveRes.body.EC, 1);
    assert.equal(h.redisStore.size, 0);
    assert.equal(h.cleanupCalls.length, 1);
    assert.deepEqual(h.cleanupCalls[0].faceIds, ["face-driver", "face-passenger"]);
  } finally {
    h.cleanup();
  }
});
