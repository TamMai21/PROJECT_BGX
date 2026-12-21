const fs = require('fs');
const path = require('path');
const {
    RekognitionClient,
    DeleteCollectionCommand,
    ListFacesCommand,
    DeleteFacesCommand,
} = require('@aws-sdk/client-rekognition');

const QUEUE_FILE_PATH = path.resolve(__dirname, '../config/uploads/face_cleanup_queue.json');
const RATE_LIMIT_DELAY_MS = 250;
const SWEEP_INTERVAL_MS = 15000;

const clientsByRegion = new Map();
let customClientFactory = null;
let isDraining = false;
let drainTimer = null;
let sweepTimer = null;

const getRekognitionClient = (region = 'ap-southeast-1') => {
    if (customClientFactory) {
        return customClientFactory(region);
    }
    const targetRegion = region || 'ap-southeast-1';
    if (!clientsByRegion.has(targetRegion)) {
        const credentials = (process.env.AWS_ACCESS_KEY_ID || process.env.ACCESS_KEY) &&
            (process.env.AWS_SECRET_ACCESS_KEY || process.env.SECRET_KEY)
            ? {
                accessKeyId: process.env.AWS_ACCESS_KEY_ID || process.env.ACCESS_KEY,
                secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || process.env.SECRET_KEY,
            }
            : undefined;
        clientsByRegion.set(
            targetRegion,
            new RekognitionClient({
                region: targetRegion,
                ...(credentials ? { credentials } : {}),
            })
        );
    }
    return clientsByRegion.get(targetRegion);
};

let queueFileOverride = null;
const getQueuePath = () => queueFileOverride || QUEUE_FILE_PATH;

const readQueue = () => {
    const filePath = getQueuePath();
    try {
        if (!fs.existsSync(filePath)) return [];
        const raw = fs.readFileSync(filePath, 'utf8');
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
        console.error('⚠️ Lỗi đọc face_cleanup_queue.json:', err.message);
        return [];
    }
};

const writeQueue = (items) => {
    const filePath = getQueuePath();
    const dir = path.dirname(filePath);
    fs.mkdirSync(dir, { recursive: true });
    const tmpPath = `${filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(items, null, 2), 'utf8');
    fs.renameSync(tmpPath, filePath);
};

const deleteAllFacesFallback = async (client, collectionId) => {
    let nextToken = undefined;
    let totalDeleted = 0;
    do {
        const listRes = await client.send(new ListFacesCommand({
            CollectionId: collectionId,
            MaxResults: 1000,
            ...(nextToken ? { NextToken: nextToken } : {}),
        }));
        const faceIds = (listRes?.Faces || []).map((f) => f.FaceId).filter(Boolean);
        if (faceIds.length > 0) {
            await client.send(new DeleteFacesCommand({
                CollectionId: collectionId,
                FaceIds: faceIds,
            }));
            totalDeleted += faceIds.length;
        }
        nextToken = listRes?.NextToken;
    } while (nextToken);

    // Double-check collection is truly empty
    const verifyRes = await client.send(new ListFacesCommand({
        CollectionId: collectionId,
        MaxResults: 10,
    }));
    if ((verifyRes?.Faces || []).length > 0) {
        throw new Error(`Collection ${collectionId} still has remaining faces after DeleteFaces`);
    }
    return totalDeleted;
};

const deleteCollectionAndAllFaces = async (item) => {
    const client = getRekognitionClient(item.region);
    try {
        await client.send(new DeleteCollectionCommand({ CollectionId: item.collectionId }));
        console.log(`🗑️ [FaceCleanupQueue] Đã xóa sạch collection & toàn bộ mặt: "${item.collectionId}" (${item.region})`);
        return { done: true, method: 'DeleteCollection' };
    } catch (error) {
        const errName = error?.name || '';
        if (errName === 'ResourceNotFoundException') {
            return { done: true, method: 'AlreadyDeleted' };
        }
        if (errName === 'AccessDeniedException') {
            const count = await deleteAllFacesFallback(client, item.collectionId);
            console.log(`🗑️ [FaceCleanupQueue] Đã xóa ${count} khuôn mặt trong "${item.collectionId}" (fallback DeleteFaces)`);
            return { done: true, method: 'DeleteFacesFallback' };
        }
        return { done: false, error };
    }
};

const sleep = (ms) => new Promise((resolve) => {
    const t = setTimeout(resolve, ms);
    if (typeof t.unref === 'function') t.unref();
});

async function processCleanupQueueOnce() {
    if (isDraining) return { processed: 0, remaining: readQueue().length };
    isDraining = true;
    let processed = 0;
    try {
        let items = readQueue();
        const now = Date.now();
        const remaining = [];

        for (let i = 0; i < items.length; i += 1) {
            const item = items[i];
            if (!item || !item.collectionId) continue;

            if (item.nextAttemptAt && item.nextAttemptAt > now) {
                remaining.push(item);
                continue;
            }

            if (i > 0) {
                await sleep(RATE_LIMIT_DELAY_MS);
            }

            const result = await deleteCollectionAndAllFaces(item);
            if (result.done) {
                processed += 1;
            } else {
                const attempts = Number(item.attempts || 0) + 1;
                const backoffMs = Math.min(30000, 500 * Math.pow(2, Math.min(attempts, 6)));
                console.warn(
                    `⏳ [FaceCleanupQueue] Sẽ thử lại xóa "${item.collectionId}" lần ${attempts} sau ${backoffMs}ms (${result.error?.name || result.error?.message})`
                );
                remaining.push({
                    ...item,
                    attempts,
                    lastError: result.error?.message || result.error?.name || 'UnknownError',
                    nextAttemptAt: Date.now() + backoffMs,
                });
            }
        }

        // Merge any items enqueued while draining
        const latestDisk = readQueue();
        const seen = new Set(remaining.map((x) => `${x.region || ''}:${x.collectionId}`));
        for (const diskItem of latestDisk) {
            if (!diskItem?.collectionId) continue;
            const diskKey = `${diskItem.region || ''}:${diskItem.collectionId}`;
            const wasInBatch = items.some((b) => `${b.region || ''}:${b.collectionId}` === diskKey);
            if (!wasInBatch && !seen.has(diskKey)) {
                remaining.push(diskItem);
                seen.add(diskKey);
            }
        }

        writeQueue(remaining);
        return { processed, remaining: remaining.length };
    } finally {
        isDraining = false;
    }
}

const scheduleDrain = (delayMs = 0) => {
    if (drainTimer) return;
    drainTimer = setTimeout(async () => {
        drainTimer = null;
        try {
            const res = await processCleanupQueueOnce();
            if (res.remaining > 0) {
                scheduleDrain(2000);
            }
        } catch (err) {
            console.error('⚠️ [FaceCleanupQueue] Worker error:', err.message);
        }
    }, delayMs);
    if (typeof drainTimer.unref === 'function') {
        drainTimer.unref();
    }
};

function enqueueFaceCleanup({ collectionId, region = 'ap-southeast-1', faceIds = [] }) {
    if (!collectionId) return false;
    const items = readQueue();
    const targetRegion = region || 'ap-southeast-1';
    const existingIdx = items.findIndex(
        (item) => item.collectionId === collectionId && (item.region || 'ap-southeast-1') === targetRegion
    );
    const mergedFaceIds = Array.from(new Set((faceIds || []).filter(Boolean)));
    if (existingIdx >= 0) {
        items[existingIdx].faceIds = Array.from(new Set([...(items[existingIdx].faceIds || []), ...mergedFaceIds]));
        items[existingIdx].nextAttemptAt = 0;
    } else {
        items.push({
            collectionId,
            region: targetRegion,
            faceIds: mergedFaceIds,
            enqueuedAt: new Date().toISOString(),
            attempts: 0,
            nextAttemptAt: 0,
        });
    }
    writeQueue(items);
    scheduleDrain(10);
    return true;
}

function startCleanupWorker() {
    if (sweepTimer) return;
    const bootTimer = setTimeout(() => {
        if (readQueue().length > 0) {
            scheduleDrain(0);
        }
    }, 1000);
    if (typeof bootTimer.unref === 'function') bootTimer.unref();

    sweepTimer = setInterval(() => {
        if (readQueue().length > 0) {
            scheduleDrain(0);
        }
    }, SWEEP_INTERVAL_MS);
    if (typeof sweepTimer.unref === 'function') sweepTimer.unref();
}

const getPendingCleanupQueue = () => readQueue();

const _configureCleanupQueueForTest = ({ queuePath = null, clientFactory = null } = {}) => {
    queueFileOverride = queuePath;
    customClientFactory = clientFactory;
};

if (process.env.NODE_ENV !== 'test') {
    startCleanupWorker();
}

module.exports = {
    enqueueFaceCleanup,
    processCleanupQueueOnce,
    getPendingCleanupQueue,
    startCleanupWorker,
    _configureCleanupQueueForTest,
};
