const fs = require('fs');
const sharp = require('sharp');
const {
    CreateCollectionCommand,
    IndexFacesCommand,
    SearchFacesByImageCommand,
    DetectFacesCommand,
} = require('@aws-sdk/client-rekognition');
const { enqueueFaceCleanup } = require('./faceCleanupQueue');

const prepareFaceBuffer = async (imagePath) => {
    const rawBuffer = fs.readFileSync(imagePath);
    try {
        return await sharp(rawBuffer)
            .rotate()
            .resize({ width: 640, withoutEnlargement: true })
            .jpeg({ quality: 88 })
            .toBuffer();
    } catch (_) {
        // Fallback for non-image test buffers
        return rawBuffer;
    }
};

const getBboxArea = (box) => Math.max(0, Number(box?.Width || 0)) * Math.max(0, Number(box?.Height || 0));

const cropFaceFromBuffer = async (imageBuffer, bbox) => {
    const meta = await sharp(imageBuffer).metadata();
    const imgW = meta?.width || 0;
    const imgH = meta?.height || 0;
    if (!imgW || !imgH || !bbox) return null;

    const rawW = Math.max(1, Math.round((bbox.Width || 0) * imgW));
    const rawH = Math.max(1, Math.round((bbox.Height || 0) * imgH));
    const rawLeft = Math.round((bbox.Left || 0) * imgW);
    const rawTop = Math.round((bbox.Top || 0) * imgH);

    const padX = Math.round(rawW * 0.15);
    const padY = Math.round(rawH * 0.15);

    const left = Math.max(0, rawLeft - padX);
    const top = Math.max(0, rawTop - padY);
    const right = Math.min(imgW, rawLeft + rawW + padX);
    const bottom = Math.min(imgH, rawTop + rawH + padY);
    const width = right - left;
    const height = bottom - top;
    if (width < 16 || height < 16) return null;

    return sharp(imageBuffer)
        .extract({ left, top, width, height })
        .jpeg({ quality: 90 })
        .toBuffer();
};

async function indexMultiFaces({ client, imagePath, collectionId, region, maxFaces = 3 }) {
    try {
        await client.send(new CreateCollectionCommand({ CollectionId: collectionId }));
        console.log(`✅ Collection "${collectionId}" đã sẵn sàng (${region}).`);
    } catch (error) {
        if (error.name !== 'ResourceAlreadyExistsException') {
            throw error;
        }
    }

    const imageBuffer = await prepareFaceBuffer(imagePath);
    const indexResult = await client.send(new IndexFacesCommand({
        CollectionId: collectionId,
        Image: { Bytes: imageBuffer },
        DetectionAttributes: ['DEFAULT'],
        MaxFaces: maxFaces,
        ExternalImageId: `face_${Date.now()}`,
    }));

    const records = Array.isArray(indexResult?.FaceRecords) ? indexResult.FaceRecords : [];
    if (records.length === 0) {
        enqueueFaceCleanup({ collectionId, region, faceIds: [] });
        return {
            EC: 0,
            EM: 0,
            success: false,
            message: 'Không tìm thấy khuôn mặt trong ảnh',
        };
    }

    const sorted = [...records].sort(
        (a, b) => getBboxArea(b?.Face?.BoundingBox) - getBboxArea(a?.Face?.BoundingBox)
    );
    const allFaceIds = sorted.map((r) => r?.Face?.FaceId).filter(Boolean);
    const primaryFaceId = allFaceIds[0] || null;
    const secondaryFaceIds = allFaceIds.slice(1);

    console.log(
        `✅ Đã lưu ${allFaceIds.length} khuôn mặt vào "${collectionId}": chính=${primaryFaceId}, phụ=[${secondaryFaceIds.join(', ')}]`
    );

    return {
        EC: 1,
        success: true,
        faceId: primaryFaceId,
        primaryFaceId,
        secondaryFaceIds,
        allFaceIds,
        faceCount: allFaceIds.length,
        faceDetails: sorted[0]?.FaceDetail || null,
        collectionId,
        collectionRegion: region,
    };
}

async function verifyExitMultiFaces({
    client,
    imagePath,
    similarityThreshold = 90,
    collectionId,
    region,
    primaryFaceId = null,
    secondaryFaceIds = [],
    autoCleanupOnMatch = false,
}) {
    const imageBuffer = await prepareFaceBuffer(imagePath);
    const allKnownFaceIds = Array.from(new Set([primaryFaceId, ...(secondaryFaceIds || [])].filter(Boolean)));

    // Tầng 1: 1 call SearchFacesByImage — AWS tự dùng mặt to nhất (chính) lúc ra so với toàn bộ mặt đã lưu
    const searchResult = await client.send(new SearchFacesByImageCommand({
        CollectionId: collectionId,
        Image: { Bytes: imageBuffer },
        MaxFaces: 3,
        FaceMatchThreshold: similarityThreshold,
    }));

    const matches = (searchResult?.FaceMatches || []).filter(
        (m) => Number(m?.Similarity || 0) >= similarityThreshold
    );

    if (matches.length > 0) {
        const primaryMatch = primaryFaceId
            ? matches.find((m) => m?.Face?.FaceId === primaryFaceId)
            : matches[0];

        if (primaryMatch || !primaryFaceId) {
            const chosen = primaryMatch || matches[0];
            if (autoCleanupOnMatch) {
                enqueueFaceCleanup({ collectionId, region, faceIds: allKnownFaceIds });
            }
            return {
                EC: 1,
                message: `Nhận diện gương mặt chính trùng khớp: ${Number(chosen.Similarity).toFixed(1)}%`,
                DT: {
                    success: true,
                    matchFound: true,
                    matchType: 'PRIMARY_TO_PRIMARY',
                    warningConfirm: false,
                    faceRemoved: autoCleanupOnMatch,
                    similarity: chosen.Similarity,
                    matchedFaceId: chosen?.Face?.FaceId || primaryFaceId,
                    removedFaceId: autoCleanupOnMatch ? chosen?.Face?.FaceId : null,
                    collectionId,
                    collectionRegion: region,
                },
            };
        }

        // Mặt chính lúc ra khớp với mặt phụ lúc vào (đổi người lái)
        const secMatch = matches[0];
        return {
            EC: 2,
            message: `Cảnh báo: Người lái lúc ra khớp với người đi cùng lúc vào (${Number(secMatch.Similarity).toFixed(1)}%). Vui lòng xác nhận cho xe ra!`,
            DT: {
                success: true,
                matchFound: true,
                matchType: 'PRIMARY_TO_SECONDARY',
                warningConfirm: true,
                faceRemoved: false,
                similarity: secMatch.Similarity,
                matchedFaceId: secMatch?.Face?.FaceId,
                collectionId,
                collectionRegion: region,
            },
        };
    }

    // Tầng 2: Chỉ chạy khi Tầng 1 miss — kiểm tra xem lúc ra có >= 2 người (vd người lạ chở người quen ngồi sau)
    let detectedFaces = [];
    try {
        const detectRes = await client.send(new DetectFacesCommand({
            Image: { Bytes: imageBuffer },
            Attributes: ['DEFAULT'],
        }));
        detectedFaces = Array.isArray(detectRes?.FaceDetails) ? detectRes.FaceDetails : [];
    } catch (_) {
        detectedFaces = [];
    }

    if (detectedFaces.length >= 2) {
        const sortedExitFaces = [...detectedFaces].sort(
            (a, b) => getBboxArea(b?.BoundingBox) - getBboxArea(a?.BoundingBox)
        );
        const secondaryExitBoxes = sortedExitFaces.slice(1, 3);
        const croppedBuffers = (
            await Promise.all(
                secondaryExitBoxes.map((face) => cropFaceFromBuffer(imageBuffer, face?.BoundingBox).catch(() => null))
            )
        ).filter(Boolean);

        if (croppedBuffers.length > 0) {
            const secondarySearches = await Promise.all(
                croppedBuffers.map((cropBuf) =>
                    client.send(new SearchFacesByImageCommand({
                        CollectionId: collectionId,
                        Image: { Bytes: cropBuf },
                        MaxFaces: 3,
                        FaceMatchThreshold: similarityThreshold,
                    })).catch(() => null)
                )
            );

            for (const secRes of secondarySearches) {
                const secMatches = (secRes?.FaceMatches || []).filter(
                    (m) => Number(m?.Similarity || 0) >= similarityThreshold
                );
                if (secMatches.length > 0) {
                    const bestSec = secMatches[0];
                    const matchedId = bestSec?.Face?.FaceId;
                    const matchType = (primaryFaceId && matchedId === primaryFaceId)
                        ? 'SECONDARY_TO_PRIMARY'
                        : 'SECONDARY_TO_SECONDARY';
                    return {
                        EC: 2,
                        message: `Cảnh báo: Phát hiện người ngồi sau lúc ra khớp với dữ liệu lúc vào (${Number(bestSec.Similarity).toFixed(1)}%), nhưng người lái đã thay đổi. Vui lòng xác nhận cho xe ra!`,
                        DT: {
                            success: true,
                            matchFound: true,
                            matchType,
                            warningConfirm: true,
                            faceRemoved: false,
                            similarity: bestSec.Similarity,
                            matchedFaceId: matchedId,
                            collectionId,
                            collectionRegion: region,
                        },
                    };
                }
            }
        }
    }

    return {
        EC: 0,
        message: 'Không tìm thấy khuôn mặt tương đồng',
        DT: {
            success: true,
            matchFound: false,
            warningConfirm: false,
        },
    };
}

module.exports = {
    prepareFaceBuffer,
    indexMultiFaces,
    verifyExitMultiFaces,
};
