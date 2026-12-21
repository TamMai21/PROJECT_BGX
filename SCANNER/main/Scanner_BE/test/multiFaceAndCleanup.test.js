const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const sharp = require("sharp");

const queueModulePath = path.resolve(__dirname, "../src/services/faceCleanupQueue.js");
const engineModulePath = path.resolve(__dirname, "../src/services/multiFaceEngine.js");

test("faceCleanupQueue handles DeleteCollection, Throttling retry, AccessDenied DeleteFaces fallback, and ResourceNotFound", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "bgx-cleanup-test-"));
  const queueFile = path.join(tmpDir, "queue.json");
  delete require.cache[queueModulePath];
  const queueMod = require(queueModulePath);

  const calls = [];
  let mode = "throttle_once";
  let throttled = false;

  queueMod._configureCleanupQueueForTest({
    queuePath: queueFile,
    clientFactory: () => ({
      async send(cmd) {
        const name = cmd.constructor?.name;
        calls.push(name);
        if (name === "DeleteCollectionCommand") {
          if (mode === "throttle_once" && !throttled) {
            throttled = true;
            const err = new Error("Rate exceeded");
            err.name = "ThrottlingException";
            throw err;
          }
          if (mode === "access_denied") {
            const err = new Error("Not authorized for DeleteCollection");
            err.name = "AccessDeniedException";
            throw err;
          }
          if (mode === "not_found") {
            const err = new Error("Collection missing");
            err.name = "ResourceNotFoundException";
            throw err;
          }
          return {};
        }
        if (name === "ListFacesCommand") {
          // Return 2 faces on first ListFaces, then empty after DeleteFaces
          const deletedAlready = calls.includes("DeleteFacesCommand");
          return { Faces: deletedAlready ? [] : [{ FaceId: "f1" }, { FaceId: "f2" }] };
        }
        if (name === "DeleteFacesCommand") {
          assert.deepEqual(cmd.input.FaceIds, ["f1", "f2"]);
          return { DeletedFaces: ["f1", "f2"] };
        }
        return {};
      },
    }),
  });

  try {
    // 1. Throttling keeps item in queue, then retry succeeds
    queueMod.enqueueFaceCleanup({ collectionId: "col-throttle", region: "ap-southeast-1", faceIds: ["f1", "f2"] });
    const res1 = await queueMod.processCleanupQueueOnce();
    assert.equal(res1.remaining, 1);
    assert.equal(queueMod.getPendingCleanupQueue()[0].attempts, 1);

    // Force immediate retry readiness & drain again
    const disk = JSON.parse(fs.readFileSync(queueFile, "utf8"));
    disk[0].nextAttemptAt = 0;
    fs.writeFileSync(queueFile, JSON.stringify(disk));
    const res2 = await queueMod.processCleanupQueueOnce();
    assert.equal(res2.remaining, 0);

    // 2. AccessDeniedException falls back to ListFaces + DeleteFaces until empty
    mode = "access_denied";
    calls.length = 0;
    queueMod.enqueueFaceCleanup({ collectionId: "col-fallback", region: "ap-southeast-2", faceIds: ["f1", "f2"] });
    const res3 = await queueMod.processCleanupQueueOnce();
    assert.equal(res3.remaining, 0);
    assert.ok(calls.includes("DeleteFacesCommand"));
    assert.equal(calls.filter((c) => c === "ListFacesCommand").length, 2);

    // 3. ResourceNotFoundException removes cleanly
    mode = "not_found";
    queueMod.enqueueFaceCleanup({ collectionId: "col-missing", region: "ap-southeast-1" });
    const res4 = await queueMod.processCleanupQueueOnce();
    assert.equal(res4.remaining, 0);
  } finally {
    queueMod._configureCleanupQueueForTest({ queuePath: null, clientFactory: null });
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("multiFaceEngine assigns largest face as primary, warns on primary-to-secondary or secondary-to-primary (with 2 exit faces), and blocks single stranger", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "bgx-multiface-test-"));
  const sampleImg = path.join(tmpDir, "two_faces.jpg");
  await sharp({
    create: { width: 400, height: 300, channels: 3, background: { r: 200, g: 200, b: 200 } },
  }).jpeg().toFile(sampleImg);

  delete require.cache[engineModulePath];
  const { indexMultiFaces, verifyExitMultiFaces } = require(engineModulePath);

  try {
    // 1. Entry with 2 faces: smaller returned first, larger returned second -> primary must be larger face
    const entryClient = {
      async send(cmd) {
        if (cmd.constructor.name === "CreateCollectionCommand") return {};
        if (cmd.constructor.name === "IndexFacesCommand") {
          return {
            FaceRecords: [
              { Face: { FaceId: "face-passenger-B", BoundingBox: { Left: 0.55, Top: 0.2, Width: 0.15, Height: 0.2 } } },
              { Face: { FaceId: "face-driver-A", BoundingBox: { Left: 0.15, Top: 0.15, Width: 0.30, Height: 0.40 } } },
            ],
          };
        }
        return {};
      },
    };
    const idxRes = await indexMultiFaces({
      client: entryClient,
      imagePath: sampleImg,
      collectionId: "col-1",
      region: "ap-southeast-1",
    });
    assert.equal(idxRes.EC, 1);
    assert.equal(idxRes.primaryFaceId, "face-driver-A");
    assert.deepEqual(idxRes.secondaryFaceIds, ["face-passenger-B"]);

    // 2. Exit Tier 1: Primary-to-Primary (1 call only -> immediate allow)
    let tier1Calls = 0;
    const resP2P = await verifyExitMultiFaces({
      client: {
        async send() {
          tier1Calls += 1;
          return { FaceMatches: [{ Face: { FaceId: "face-driver-A" }, Similarity: 98.5 }] };
        },
      },
      imagePath: sampleImg,
      similarityThreshold: 90,
      collectionId: "col-1",
      region: "ap-southeast-1",
      primaryFaceId: "face-driver-A",
      secondaryFaceIds: ["face-passenger-B"],
    });
    assert.equal(tier1Calls, 1);
    assert.equal(resP2P.EC, 1);
    assert.equal(resP2P.DT.matchType, "PRIMARY_TO_PRIMARY");
    assert.equal(resP2P.DT.warningConfirm, false);

    // 3. Exit Tier 1: Primary-to-Secondary (B drives out alone -> 1 call only -> yellow warning)
    const resP2S = await verifyExitMultiFaces({
      client: {
        async send() {
          return { FaceMatches: [{ Face: { FaceId: "face-passenger-B" }, Similarity: 95.2 }] };
        },
      },
      imagePath: sampleImg,
      similarityThreshold: 90,
      collectionId: "col-1",
      region: "ap-southeast-1",
      primaryFaceId: "face-driver-A",
      secondaryFaceIds: ["face-passenger-B"],
    });
    assert.equal(resP2S.EC, 2);
    assert.equal(resP2S.DT.matchType, "PRIMARY_TO_SECONDARY");
    assert.equal(resP2S.DT.warningConfirm, true);

    // 4. Exit Tier 2: Stranger C drives with A sitting behind -> Tier 1 misses -> DetectFaces (2 faces) -> crop & match A
    let searchIdx = 0;
    const resCwithA = await verifyExitMultiFaces({
      client: {
        async send(cmd) {
          if (cmd.constructor.name === "SearchFacesByImageCommand") {
            searchIdx += 1;
            if (searchIdx === 1) return { FaceMatches: [] }; // Driver C does not match
            return { FaceMatches: [{ Face: { FaceId: "face-driver-A" }, Similarity: 94.0 }] }; // Passenger A matches!
          }
          if (cmd.constructor.name === "DetectFacesCommand") {
            return {
              FaceDetails: [
                { BoundingBox: { Left: 0.1, Top: 0.1, Width: 0.3, Height: 0.4 } },
                { BoundingBox: { Left: 0.6, Top: 0.2, Width: 0.2, Height: 0.25 } },
              ],
            };
          }
          return {};
        },
      },
      imagePath: sampleImg,
      similarityThreshold: 90,
      collectionId: "col-1",
      region: "ap-southeast-1",
      primaryFaceId: "face-driver-A",
      secondaryFaceIds: ["face-passenger-B"],
    });
    assert.equal(resCwithA.EC, 2);
    assert.equal(resCwithA.DT.matchType, "SECONDARY_TO_PRIMARY");
    assert.equal(resCwithA.DT.warningConfirm, true);

    // 5. Exit Tier 2: Single stranger -> DetectFaces returns 1 face -> red block without 2nd SearchFaces
    let strangerSearchCount = 0;
    const resStranger = await verifyExitMultiFaces({
      client: {
        async send(cmd) {
          if (cmd.constructor.name === "SearchFacesByImageCommand") {
            strangerSearchCount += 1;
            return { FaceMatches: [] };
          }
          if (cmd.constructor.name === "DetectFacesCommand") {
            return { FaceDetails: [{ BoundingBox: { Left: 0.2, Top: 0.2, Width: 0.3, Height: 0.4 } }] };
          }
          return {};
        },
      },
      imagePath: sampleImg,
      similarityThreshold: 90,
      collectionId: "col-1",
      region: "ap-southeast-1",
      primaryFaceId: "face-driver-A",
      secondaryFaceIds: ["face-passenger-B"],
    });
    assert.equal(strangerSearchCount, 1);
    assert.equal(resStranger.EC, 0);
    assert.equal(resStranger.DT.matchFound, false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
