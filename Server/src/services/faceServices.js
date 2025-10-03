import axios from "axios";
import { FaceData } from "../modelsMongo/FaceData.js";
const PYTHON_AI_SERVICE_URL = process.env.PYTHON_AI_SERVICE_URL || 'http://localhost:8000';

const registerFace = async (data) => {
    try {
        const { name, images, registeredAt } = data;

        if (!name || !images || images.length === 0) {
            return {
                EC: -1,
                EM: "Tên và ảnh khuôn mặt là bắt buộc",
                DT: null
            };
        }

        // Generate unique userId
        const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        // Prepare data for Python AI service
        const trainingData = {
            userId: userId,
            name: name.trim(),
            images: images.map(img => ({
                image: img.image,
                step: img.step,
                timestamp: img.timestamp
            }))
        };

        // Send to Python AI service for training
        console.log('Sending data to Python AI service for training...');
        const aiResponse = await axios.post(`${PYTHON_AI_SERVICE_URL}/train-face`, trainingData, {
            timeout: 30000, // 30 second timeout
            headers: {
                'Content-Type': 'application/json'
            }
        });

        if (aiResponse.data.success) {
            // Save to MongoDB
            const faceData = new FaceData({
                userId: userId,
                name: name.trim(),
                registeredAt: registeredAt || new Date().toISOString(),
                trainingImages: images,
                faceEmbeddings: aiResponse.data.embeddings || [],
                isActive: true
            });

            await faceData.save();

            console.log(`Face registered successfully for user: ${name}`);

            return {
                EC: 1,
                EM: `Đăng ký khuôn mặt thành công cho ${name}`,
                DT: {
                    userId: userId,
                    name: name,
                    registeredAt: registeredAt,
                    embeddingsCount: aiResponse.data.embeddings?.length || 0
                }
            };
        } else {
            return {
                EC: -1,
                EM: "Lỗi từ AI service: " + aiResponse.data.message,
                DT: null
            };
        }

    } catch (error) {
        console.error('Error in registerFace service:', error);

        if (error.code === 'ECONNREFUSED') {
            return {
                EC: -1,
                EM: "Không thể kết nối đến AI service. Vui lòng kiểm tra Python service.",
                DT: null
            };
        }

        return {
            EC: -1,
            EM: error.response?.data?.message || error.message || "Lỗi đăng ký khuôn mặt",
            DT: null
        };
    }
};

const recognizeFace = async (data) => {
    try {
        const { image, timestamp } = data;

        if (!image) {
            return {
                EC: -1,
                EM: "Ảnh không được để trống",
                DT: { matches: [] }
            };
        }

        // Send to Python AI service for recognition
        console.log('Sending image to Python AI service for recognition...');
        const aiResponse = await axios.post(`${PYTHON_AI_SERVICE_URL}/recognize-face`, {
            image: image,
            timestamp: timestamp
        }, {
            timeout: 10000, // 10 second timeout
            headers: {
                'Content-Type': 'application/json'
            }
        });

        if (aiResponse.data.success && aiResponse.data.matches.length > 0) {
            // Get user details from MongoDB
            const matches = await Promise.all(
                aiResponse.data.matches.map(async (match) => {
                    const userData = await FaceData.findOne({ userId: match.userId });
                    return {
                        userId: match.userId,
                        name: userData ? userData.name : 'Unknown',
                        confidence: match.confidence,
                        recognizedAt: new Date().toISOString()
                    };
                })
            );

            return {
                EC: 1,
                EM: "Nhận diện thành công",
                DT: {
                    matches: matches.filter(match => match.confidence > 0.7) // Only return high confidence matches
                }
            };
        } else {
            return {
                EC: 1,
                EM: "Không tìm thấy khuôn mặt nào khớp",
                DT: { matches: [] }
            };
        }

    } catch (error) {
        console.error('Error in recognizeFace service:', error);

        if (error.code === 'ECONNREFUSED') {
            return {
                EC: -1,
                EM: "Không thể kết nối đến AI service",
                DT: { matches: [] }
            };
        }

        return {
            EC: -1,
            EM: error.response?.data?.message || error.message || "Lỗi nhận diện khuôn mặt",
            DT: { matches: [] }
        };
    }
};

const clearFaceDatabase = async () => {
    try {
        // Clear MongoDB data
        await FaceData.deleteMany({});

        // Clear Python AI service data
        try {
            await axios.delete(`${PYTHON_AI_SERVICE_URL}/clear-database`, {
                timeout: 10000
            });
        } catch (aiError) {
            console.warn('Warning: Could not clear AI service database:', aiError.message);
        }

        return {
            EC: 1,
            EM: "Đã xóa toàn bộ database khuôn mặt",
            DT: null
        };
    } catch (error) {
        console.error('Error in clearFaceDatabase service:', error);
        return {
            EC: -1,
            EM: error.message || "Lỗi xóa database",
            DT: null
        };
    }
};

const listFaceUsers = async () => {
    try {
        const users = await FaceData.find({ isActive: true })
            .select('userId name registeredAt')
            .sort({ registeredAt: -1 });

        return {
            EC: 1,
            EM: "Lấy danh sách người dùng thành công",
            DT: users
        };
    } catch (error) {
        console.error('Error in listFaceUsers service:', error);
        return {
            EC: -1,
            EM: error.message || "Lỗi lấy danh sách người dùng",
            DT: []
        };
    }
};

export default {
    registerFace,
    recognizeFace,
    clearFaceDatabase,
    listFaceUsers,
};