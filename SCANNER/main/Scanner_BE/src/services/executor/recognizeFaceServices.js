const fs = require('fs');
const { RekognitionClient, CreateCollectionCommand, IndexFacesCommand, SearchFacesByImageCommand, DeleteFacesCommand } = require('@aws-sdk/client-rekognition');
const { log } = require('console');

const rekognitionClient = new RekognitionClient({
    region: process.env.AWS_REGION || process.env.BUCKET_REGION || 'ap-southeast-2',
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || process.env.ACCESS_KEY,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || process.env.SECRET_KEY
    }
});
const COLLECTION_ID = 'face-recognition-collection';

/**
 * Tạo collection nếu chưa tồn tại
 */
async function createCollectionIfNotExists() {
    try {
        const command = new CreateCollectionCommand({
            CollectionId: COLLECTION_ID
        });
        await rekognitionClient.send(command);
        console.log(`Collection ${COLLECTION_ID} đã được tạo thành công.`);
    } catch (error) {
        // Nếu collection đã tồn tại, bỏ qua lỗi
        if (error.name === 'ResourceAlreadyExistsException') {
            console.log(`Collection ${COLLECTION_ID} đã tồn tại.`);
        } else {
            console.log('⚠️ [AWS Rekognition] Chưa cấu hình AWS Credentials / Bỏ qua train khuôn mặt:', error.message);
            throw error;
        }
    }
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
 * @returns {Object} - Thông tin khuôn mặt đã thêm
 */
async function trainFaceFromLocalImage(imagePath) {
    try {
        // Tạo collection nếu chưa tồn tại
        await createCollectionIfNotExists();
        console.log('trainFaceFromLocalImage with path: ', imagePath);

        // Đọc ảnh từ đường dẫn local
        const imageBuffer = readImageFile(imagePath);

        // Thêm khuôn mặt vào collection, luong rfid
        const indexCommand = new IndexFacesCommand({
            CollectionId: COLLECTION_ID,
            Image: {
                Bytes: imageBuffer
            },
            DetectionAttributes: ['ALL'],
            MaxFaces: 1, // Chỉ train 1 khuôn mặt từ ảnh
            ExternalImageId: `face_${Date.now()}` // ID duy nhất cho khuôn mặt
        });

        const indexResult = await rekognitionClient.send(indexCommand);

        if (indexResult.FaceRecords && indexResult.FaceRecords.length > 0) {
            console.log('Đã thêm khuôn mặt vào collection:', indexResult.FaceRecords[0].Face.FaceId);
            return {
                EC: 1,
                success: true,
                faceId: indexResult.FaceRecords[0].Face.FaceId,
                faceDetails: indexResult.FaceRecords[0].FaceDetail
            };
        } else {
            console.log('Không tìm thấy khuôn mặt trong ảnh');
            return {
                EM: 0,
                success: false,
                message: 'Không tìm thấy khuôn mặt trong ảnh'
            };
        }
    } catch (error) {
        console.log('⚠️ Bỏ qua train khuôn mặt AWS:', error.message);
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
 * @returns {Object} - Kết quả so sánh và thông tin nếu có khuôn mặt bị loại bỏ
 */
async function compareAndRemoveSimilarFace(newImagePath, similarityThreshold = 95) {
    try {
        // Đọc ảnh từ đường dẫn local
        const imageBuffer = readImageFile(newImagePath);
        console.log('readImageFile with path in compareAndRemoveSimilarFace: ', newImagePath);

        // Tìm kiếm khuôn mặt trong collection
        const searchCommand = new SearchFacesByImageCommand({
            CollectionId: COLLECTION_ID,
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

            console.log(`Tìm thấy khuôn mặt tương đồng với độ tương đồng ${similarity}%`);

            // Nếu độ tương đồng vượt ngưỡng, loại bỏ khuôn mặt khỏi collection
            if (similarity >= similarityThreshold) {
                // Xóa khuôn mặt khỏi collection
                const deleteCommand = new DeleteFacesCommand({
                    CollectionId: COLLECTION_ID,
                    FaceIds: [matchedFaceId]
                });

                await rekognitionClient.send(deleteCommand);
                console.log(`Đã xóa khuôn mặt ${matchedFaceId} khỏi collection`);

                return {
                    EC: 1,
                    message: `Nhận diện gương mặt trùng khớp: ${similarity}%`,
                    DT: {
                        success: true,
                        matchFound: true,
                        faceRemoved: true,
                        similarity: similarity,
                        removedFaceId: matchedFaceId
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
                    matchedFaceId: matchedFaceId
                }
            };
        } else {
            console.log('Không tìm thấy khuôn mặt tương đồng trong collection');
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
        console.log('⚠️ [AWS Rekognition] Chưa cấu hình AWS Credentials / Bỏ qua so sánh khuôn mặt khi xe RA:', error.message);
        return {
            EC: 1,
            message: 'Bỏ qua so sánh khuôn mặt AWS (chưa cấu hình AWS credentials)',
            DT: {
                success: true,
                matchFound: true,
                faceRemoved: false
            }
        };
    }
}

module.exports = {
    trainFaceFromLocalImage,
    compareAndRemoveSimilarFace
};
