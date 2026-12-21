const fs = require('fs');
const { RekognitionClient, CreateCollectionCommand } = require('@aws-sdk/client-rekognition');
const { indexMultiFaces, verifyExitMultiFaces } = require('../multiFaceEngine');

const DEFAULT_SCAN_REGION = process.env.REKOGNITION_REGION || process.env.AWS_REGION || process.env.BUCKET_REGION || 'ap-southeast-2';
const rekognitionCredentials = {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || process.env.ACCESS_KEY,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || process.env.SECRET_KEY,
};
const rekognitionClient = new RekognitionClient({
    region: DEFAULT_SCAN_REGION,
    credentials: rekognitionCredentials,
});
const clientsByRegion = new Map([[DEFAULT_SCAN_REGION, rekognitionClient]]);

const getRekognitionClient = (region) => {
    const targetRegion = region || DEFAULT_SCAN_REGION;
    if (!clientsByRegion.has(targetRegion)) {
        clientsByRegion.set(targetRegion, new RekognitionClient({
            region: targetRegion,
            credentials: rekognitionCredentials,
        }));
    }
    return clientsByRegion.get(targetRegion);
};

const COLLECTION_ID = 'face-recognition-collection';

async function createCollectionIfNotExists(collectionId = COLLECTION_ID, region = DEFAULT_SCAN_REGION) {
    try {
        const client = getRekognitionClient(region);
        await client.send(new CreateCollectionCommand({ CollectionId: collectionId }));
        console.log(`Collection ${collectionId} đã được tạo thành công (${region}).`);
    } catch (error) {
        if (error.name === 'ResourceAlreadyExistsException') {
            console.log(`Collection ${collectionId} đã tồn tại.`);
        } else {
            console.log('⚠️ [AWS Rekognition] Chưa cấu hình AWS Credentials / Bỏ qua train khuôn mặt:', error.message);
            throw error;
        }
    }
}

function readImageFile(imagePath) {
    return fs.readFileSync(imagePath);
}

async function trainFaceFromLocalImage(imagePath, collectionId = COLLECTION_ID, region = DEFAULT_SCAN_REGION) {
    try {
        const client = getRekognitionClient(region);
        console.log(`trainFaceFromLocalImage (multi-face) path: ${imagePath} | collection: ${collectionId} (${region})`);
        return await indexMultiFaces({
            client,
            imagePath,
            collectionId,
            region,
            maxFaces: 3,
        });
    } catch (error) {
        console.log('⚠️ Bỏ qua train khuôn mặt AWS:', error.message);
        return {
            EC: -1,
            success: false,
            message: error.message,
        };
    }
}

async function verifyExitFaces({
    imagePath,
    similarityThreshold = 95,
    collectionId = COLLECTION_ID,
    region = DEFAULT_SCAN_REGION,
    primaryFaceId = null,
    secondaryFaceIds = [],
    autoCleanupOnMatch = false,
}) {
    try {
        const client = getRekognitionClient(region);
        console.log(`🔍 Scan kiểm tra khuôn mặt lúc ra: ${imagePath} | collection: ${collectionId} (${region})`);
        return await verifyExitMultiFaces({
            client,
            imagePath,
            similarityThreshold,
            collectionId,
            region,
            primaryFaceId,
            secondaryFaceIds,
            autoCleanupOnMatch,
        });
    } catch (error) {
        const errorName = error?.name || '';
        const isCredentialError = /Credentials|UnrecognizedClient|InvalidSignature|ExpiredToken/i.test(errorName + ' ' + error?.message);
        if (collectionId !== COLLECTION_ID && !isCredentialError) {
            const message = errorName === 'InvalidParameterException'
                ? 'Không phát hiện khuôn mặt trong ảnh lúc ra'
                : errorName === 'ResourceNotFoundException'
                    ? `Không tìm thấy dữ liệu khuôn mặt lúc vào (${collectionId})`
                    : `Lỗi xác thực khuôn mặt (${error.message})`;
            console.error('❌ [AWS Rekognition Scan] Lỗi so sánh khuôn mặt khi xe RA:', errorName, error.message);
            return {
                EC: -1,
                message,
                DT: {
                    success: false,
                    matchFound: false,
                    faceRemoved: false,
                },
            };
        }
        console.log('⚠️ [AWS Rekognition] Chưa cấu hình AWS Credentials / Bỏ qua so sánh khuôn mặt khi xe RA:', error.message);
        return {
            EC: 1,
            message: 'Bỏ qua so sánh khuôn mặt AWS (chưa cấu hình AWS credentials)',
            DT: {
                success: true,
                matchFound: true,
                faceRemoved: false,
            },
        };
    }
}

async function compareAndRemoveSimilarFace(
    newImagePath,
    similarityThreshold = 95,
    collectionId = COLLECTION_ID,
    region = DEFAULT_SCAN_REGION,
    options = {}
) {
    return verifyExitFaces({
        imagePath: newImagePath,
        similarityThreshold,
        collectionId,
        region,
        primaryFaceId: options.primaryFaceId || null,
        secondaryFaceIds: options.secondaryFaceIds || [],
        autoCleanupOnMatch: options.autoCleanupOnMatch !== undefined ? options.autoCleanupOnMatch : true,
    });
}

module.exports = {
    trainFaceFromLocalImage,
    verifyExitFaces,
    compareAndRemoveSimilarFace,
    DEFAULT_SCAN_REGION,
};
