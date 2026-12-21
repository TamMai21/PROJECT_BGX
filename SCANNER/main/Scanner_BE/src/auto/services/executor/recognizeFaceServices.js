const fs = require('fs');
const { RekognitionClient, CreateCollectionCommand, DescribeCollectionCommand } = require('@aws-sdk/client-rekognition');
const { indexMultiFaces, verifyExitMultiFaces } = require('../../../services/multiFaceEngine');

const DEFAULT_AUTO_REGION = process.env.AUTO_REKOGNITION_REGION || 'ap-southeast-1';
const rekognitionClient = new RekognitionClient({ region: DEFAULT_AUTO_REGION });
const clientsByRegion = new Map([[DEFAULT_AUTO_REGION, rekognitionClient]]);

const getRekognitionClient = (region) => {
    const targetRegion = region || DEFAULT_AUTO_REGION;
    if (!clientsByRegion.has(targetRegion)) {
        clientsByRegion.set(targetRegion, new RekognitionClient({ region: targetRegion }));
    }
    return clientsByRegion.get(targetRegion);
};

const COLLECTION_ID = 'face-recognition-collection';

async function checkCollectionExists(collectionId) {
    try {
        await rekognitionClient.send(new DescribeCollectionCommand({ CollectionId: collectionId }));
        return true;
    } catch (error) {
        if (error.name === 'ResourceNotFoundException') {
            return false;
        }
        console.error('❌ Lỗi khi kiểm tra collection:', error);
        throw error;
    }
}

async function createCollection(collectionId) {
    try {
        await rekognitionClient.send(new CreateCollectionCommand({ CollectionId: collectionId }));
        console.log(`✅ Collection "${collectionId}" đã được tạo thành công.`);
        return true;
    } catch (error) {
        if (error.name === 'ResourceAlreadyExistsException') {
            console.log(`ℹ️ Collection "${collectionId}" đã tồn tại.`);
            return true;
        }
        console.error('❌ Lỗi khi tạo collection:', error);
        throw error;
    }
}

async function checkOrCreateCollection(collectionId) {
    try {
        const exists = await checkCollectionExists(collectionId);
        if (exists) {
            return true;
        }
        return await createCollection(collectionId);
    } catch (error) {
        console.error(`❌ Lỗi khi kiểm tra/tạo collection "${collectionId}":`, error);
        throw error;
    }
}

async function createCollectionIfNotExists() {
    return createCollection(COLLECTION_ID);
}

function readImageFile(imagePath) {
    return fs.readFileSync(imagePath);
}

async function trainFaceFromLocalImage(imagePath, collectionId = COLLECTION_ID, region = DEFAULT_AUTO_REGION) {
    try {
        const client = getRekognitionClient(region);
        console.log(`🎯 trainFaceFromLocalImage (multi-face) với collection: "${collectionId}"`);
        return await indexMultiFaces({
            client,
            imagePath,
            collectionId,
            region,
            maxFaces: 3,
        });
    } catch (error) {
        console.error('❌ Lỗi khi train khuôn mặt:', error);
        return {
            EC: -1,
            success: false,
            message: error.message,
        };
    }
}

async function verifyExitFaces({
    imagePath,
    similarityThreshold = 90,
    collectionId = COLLECTION_ID,
    region = DEFAULT_AUTO_REGION,
    primaryFaceId = null,
    secondaryFaceIds = [],
    autoCleanupOnMatch = false,
}) {
    try {
        const client = getRekognitionClient(region);
        console.log(`🔍 Kiểm tra khuôn mặt lúc ra trong collection "${collectionId}" (${region || DEFAULT_AUTO_REGION})`);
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
        const errorName = error?.name || 'RekognitionError';
        const message = errorName === 'InvalidParameterException'
            ? 'Không phát hiện khuôn mặt trong ảnh lúc ra'
            : errorName === 'ResourceNotFoundException'
                ? `Không tìm thấy dữ liệu khuôn mặt lúc vào (${collectionId})`
                : `Lỗi xác thực khuôn mặt (${error.message})`;
        console.error('❌ [AWS Rekognition Auto] Lỗi so sánh khuôn mặt khi xe RA:', errorName, error.message);
        return {
            EC: -1,
            message,
            DT: {
                success: false,
                matchFound: false,
                faceRemoved: false,
                errorName,
                errorMessage: error.message,
            },
        };
    }
}

async function compareAndRemoveSimilarFace(
    newImagePath,
    similarityThreshold = 95,
    collectionId = COLLECTION_ID,
    region = DEFAULT_AUTO_REGION,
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
    checkCollectionExists,
    createCollection,
    checkOrCreateCollection,
    createCollectionIfNotExists,
    trainFaceFromLocalImage,
    verifyExitFaces,
    compareAndRemoveSimilarFace,
    readImageFile,
};
