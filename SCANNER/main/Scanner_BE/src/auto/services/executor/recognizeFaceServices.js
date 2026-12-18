const fs = require('fs');
const { RekognitionClient, CreateCollectionCommand, IndexFacesCommand, SearchFacesByImageCommand, DeleteFacesCommand, DescribeCollectionCommand, ListCollectionsCommand } = require('@aws-sdk/client-rekognition');
const { log } = require('console');

const rekognitionClient = new RekognitionClient({ region: 'ap-southeast-1' }); // Thay đổi theo region của bạn
const COLLECTION_ID = 'face-recognition-collection'; // Collection mặc định (legacy)

/**
 * 🆕 Kiểm tra collection có tồn tại trong AWS Rekognition không
 * @param {string} collectionId - ID của collection cần kiểm tra
 * @returns {Promise<boolean>} - true nếu tồn tại, false nếu không
 */
async function checkCollectionExists(collectionId) {
    try {
        const command = new DescribeCollectionCommand({
            CollectionId: collectionId
        });
        await rekognitionClient.send(command);
        return true; // Collection tồn tại
    } catch (error) {
        if (error.name === 'ResourceNotFoundException') {
            return false; // Collection không tồn tại
        }
        // Lỗi khác (network, permission, etc.)
        console.error('❌ Lỗi khi kiểm tra collection:', error);
        throw error;
    }
}

/**
 * 🆕 Tạo collection mới với ID tùy chỉnh
 * @param {string} collectionId - ID của collection cần tạo
 * @returns {Promise<boolean>} - true nếu tạo thành công hoặc đã tồn tại
 */
async function createCollection(collectionId) {
    try {
        const command = new CreateCollectionCommand({
            CollectionId: collectionId
        });
        await rekognitionClient.send(command);
        console.log(`✅ Collection "${collectionId}" đã được tạo thành công.`);
        return true;
    } catch (error) {
        if (error.name === 'ResourceAlreadyExistsException') {
            console.log(`ℹ️ Collection "${collectionId}" đã tồn tại.`);
            return true;
        } else {
            console.error('❌ Lỗi khi tạo collection:', error);
            throw error;
        }
    }
}

/**
 * 🆕 Kiểm tra và tạo collection nếu chưa tồn tại (kết hợp 2 hàm trên)
 * @param {string} collectionId - ID của collection cần kiểm tra/tạo
 * @returns {Promise<boolean>} - true nếu tồn tại hoặc tạo thành công
 */
async function checkOrCreateCollection(collectionId) {
    try {
        const exists = await checkCollectionExists(collectionId);
        if (exists) {
            console.log(`ℹ️ Collection "${collectionId}" đã tồn tại.`);
            return true;
        }
        // Chưa tồn tại → Tạo mới
        return await createCollection(collectionId);
    } catch (error) {
        console.error(`❌ Lỗi khi kiểm tra/tạo collection "${collectionId}":`, error);
        throw error;
    }
}

/**
 * ⚠️ LEGACY: Tạo collection mặc định nếu chưa tồn tại
 * (Giữ lại để tương thích với code cũ)
 */
async function createCollectionIfNotExists() {
    return await createCollection(COLLECTION_ID);
}

/**
 * Đọc dữ liệu ảnh từ đường dẫn local
 * @param {string} imagePath - Đường dẫn tới file ảnh
 * @returns {Buffer} - Dữ liệu ảnh dạng Buffer
 */
function readImageFile(imagePath) {
    try {
        return fs.readFileSync(imagePath);
    } catch (error) {
        console.error(`Lỗi khi đọc file ảnh ${imagePath}:`, error);
        throw error;
    }
}

/**
 * Hàm 1: Train khuôn mặt từ ảnh local
 * Thêm khuôn mặt từ ảnh vào collection
 * @param {string} imagePath - Đường dẫn tới file ảnh local
 * @param {string} collectionId - (Optional) ID của collection, nếu không truyền sẽ dùng collection mặc định
 * @returns {Object} - Thông tin khuôn mặt đã thêm
 */
async function trainFaceFromLocalImage(imagePath, collectionId = COLLECTION_ID) {
    try {
        // Tạo collection nếu chưa tồn tại
        await createCollection(collectionId);
        console.log(`🎯 trainFaceFromLocalImage với collection: "${collectionId}"`);
        console.log('📂 Image path:', imagePath);

        // Đọc ảnh từ đường dẫn local
        const imageBuffer = readImageFile(imagePath);

        // Thêm khuôn mặt vào collection, luong autos
        const indexCommand = new IndexFacesCommand({
            CollectionId: collectionId,
            Image: {
                Bytes: imageBuffer
            },
            DetectionAttributes: ['ALL'],
            MaxFaces: 1, // Chỉ train 1 khuôn mặt từ ảnh
            ExternalImageId: `face_${Date.now()}` // ID duy nhất cho khuôn mặt
        });

        const indexResult = await rekognitionClient.send(indexCommand);

        if (indexResult.FaceRecords && indexResult.FaceRecords.length > 0) {
            console.log('✅ Đã thêm khuôn mặt vào collection:', indexResult.FaceRecords[0].Face.FaceId);
            return {
                EC: 1,
                success: true,
                faceId: indexResult.FaceRecords[0].Face.FaceId,
                faceDetails: indexResult.FaceRecords[0].FaceDetail,
                collectionId: collectionId
            };
        } else {
            console.log('⚠️ Không tìm thấy khuôn mặt trong ảnh');
            return {
                EC: 0,
                EM: 0,
                success: false,
                message: 'Không tìm thấy khuôn mặt trong ảnh'
            };
        }
    } catch (error) {
        console.error('❌ Lỗi khi train khuôn mặt:', error);
        return {
            EC: -1,
            success: false,
            message: error.message
        };
    }
}

/**
 * Hàm 2: So sánh ảnh mới với dataset và loại bỏ nếu trùng khớp
 * @param {string} newImagePath - Đường dẫn tới file ảnh mới cần kiểm tra
 * @param {number} similarityThreshold - Ngưỡng tương đồng (0-100)
 * @param {string} collectionId - (Optional) ID của collection, nếu không truyền sẽ dùng collection mặc định
 * @returns {Object} - Kết quả so sánh và thông tin nếu có khuôn mặt bị loại bỏ
 */
async function compareAndRemoveSimilarFace(newImagePath, similarityThreshold = 95, collectionId = COLLECTION_ID) {
    try {
        // Đọc ảnh từ đường dẫn local
        const imageBuffer = readImageFile(newImagePath);
        console.log(`🔍 So sánh khuôn mặt trong collection: "${collectionId}"`);
        console.log('📂 Image path:', newImagePath);

        // Tìm kiếm khuôn mặt trong collection
        const searchCommand = new SearchFacesByImageCommand({
            CollectionId: collectionId,
            Image: {
                Bytes: imageBuffer
            },
            MaxFaces: 1,
            FaceMatchThreshold: similarityThreshold
        });

        const searchResult = await rekognitionClient.send(searchCommand);

        // Kiểm tra kết quả tìm kiếm
        if (searchResult.FaceMatches && searchResult.FaceMatches.length > 0) {
            const bestMatch = searchResult.FaceMatches[0];
            const matchedFaceId = bestMatch.Face.FaceId;
            const similarity = bestMatch.Similarity;

            console.log(`✅ Tìm thấy khuôn mặt tương đồng với độ tương đồng ${similarity}%`);

            // Nếu độ tương đồng vượt ngưỡng, loại bỏ khuôn mặt khỏi collection
            if (similarity >= similarityThreshold) {
                // Xóa khuôn mặt khỏi collection
                const deleteCommand = new DeleteFacesCommand({
                    CollectionId: collectionId,
                    FaceIds: [matchedFaceId]
                });

                await rekognitionClient.send(deleteCommand);
                console.log(`🗑️ Đã xóa khuôn mặt ${matchedFaceId} khỏi collection "${collectionId}"`);

                return {
                    EC: 1,
                    message: `Nhận diện gương mặt trùng khớp: ${similarity}%`,
                    DT: {
                        success: true,
                        matchFound: true,
                        faceRemoved: true,
                        similarity: similarity,
                        removedFaceId: matchedFaceId,
                        collectionId: collectionId
                    }
                };
            }

            return {
                EC: 0,
                message: `Nhận diện gương mặt không hoàn toàn trùng khớp: ${similarity}%`,
                DT: {
                    success: true,
                    matchFound: true,
                    faceRemoved: false,
                    similarity: similarity,
                    matchedFaceId: matchedFaceId,
                    collectionId: collectionId
                }
            };
        } else {
            console.log('⚠️ Không tìm thấy khuôn mặt tương đồng trong collection');
            return {
                EC: 0,
                message: 'Không tìm thấy khuôn mặt tương đồng',
                DT: {
                    success: true,
                    matchFound: false
                }
            };
        }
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
                errorCode: errorName
            }
        };
    }
}

module.exports = {
    checkCollectionExists,
    createCollection,
    checkOrCreateCollection,
    trainFaceFromLocalImage,
    compareAndRemoveSimilarFace
};
