const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');
const redis = require('../../config/connecRedis');


// Plate Recognizer https://app.platerecognizer.com/start/?welcome
const recognizePlateExecutor = async (data) => {
    try {
        const { frontImagePath, backImagePath } = data;

        // Kiểm tra xem có đủ 2 tệp ảnh mặt trước / sau không
        if (!backImagePath) {
            return {
                EM: 'Không tìm thấy ảnh mặt sau',
                EC: 0,
                DT: []
            };
        }

        // console.log('Đường dẫn ảnh mặt trước:', frontImagePath);
        // console.log('Đường dẫn ảnh mặt sau:', backImagePath);

        // *****   Nhận diện backImage: nhận diện biển số

        const formData = new FormData();

        // Đọc file ảnh mặt sau và thêm vào form data
        const backImageFile = fs.createReadStream(backImagePath);
        formData.append('upload', backImageFile);
        formData.append('regions', 'vn'); // Đặt region là Vietnam
        formData.append('camera_id', 'camera1'); // ID camera (tùy chọn)

        const API_KEY = process.env.PLATE_RECOGNIZER_API_KEY || '7ad953c9e95cfa36a7ca8bc7cf03642a7d92ab74';
        console.log('🌐 Gọi Plate Recognizer API với Token:', API_KEY.substring(0, 8) + '...');

        const response = await axios({
            method: 'post',
            url: 'https://api.platerecognizer.com/v1/plate-reader/',
            data: formData,
            headers: {
                ...formData.getHeaders(),
                'Authorization': `Token ${API_KEY}`
            }
        });

        console.log('🌐 API Response:', JSON.stringify(response.data));

        // Xử lý kết quả
        if (response.data && response.data.results && response.data.results.length > 0) {
            const plateResults = response.data.results.map(result => {
                return {
                    plate: result.plate,
                    confidence: result.score,
                    region: result.region,
                    vehicle: {
                        type: result.vehicle?.type || 'unknown',
                        score: result.vehicle?.score || 0
                    },
                    box: result.box,
                    timestamp: new Date().toISOString()
                };
            });

            return {
                EM: 'Cho phép xe vào',
                EC: 1,
                DT: {
                    results: plateResults,
                    faceImage: frontImagePath,
                    processingTime: response.data.processing_time,
                    rawResponse: response.data
                }
            };

            // let responseDetachLicensePlate = {
            //     results: plateResults,
            //     processingTime: response.data.processing_time,
            //     rawResponse: response.data
            // }

            // // *** nhận diện frontImage: nhận diện khuôn mặt 

            // //

        } else {
            return {
                EM: 'Không nhận diện được biển số',
                EC: 1,
                DT: {
                    results: [],
                    faceImage: frontImagePath,
                    processingTime: response.data.processing_time,
                    rawResponse: response.data
                }
            };
        }
    } catch (error) {
        console.error('Lỗi khi nhận diện biển số xe:', error);

        // Kiểm tra nếu lỗi liên quan đến API
        if (error.response) {
            return {
                EM: 'Lỗi từ Plate Recognizer API',
                EC: 0,
                DT: error.response.data
            };
        }

        return {
            EM: 'Đã xảy ra lỗi khi xử lý yêu cầu',
            EC: 0,
            DT: { error: error.message }
        };
    }
};



const savingFaceInfo = async (data) => {

}

const handleSaveData = async (data) => {
    try {
        // Tạo key duy nhất dựa trên timestamp và một random string
        const timestamp = Date.now();
        const randomString = Math.random().toString(36).substring(2, 8);
        const redisKey = `plate_recognition:${timestamp}:${randomString}`;

        // Chuyển đổi dữ liệu thành chuỗi JSON để lưu vào Redis
        const jsonData = JSON.stringify(data);

        // Lưu dữ liệu vào Redis mà không có thời gian hết hạn
        await redis.set(redisKey, jsonData); // Sử dụng set thay vì setex

        console.log(`✅ Data saved to Redis with key: ${redisKey}`);
        return redisKey;
    } catch (error) {
        console.error('❌ Error saving data to Redis:', error);
        throw error;
    }
};




module.exports = { recognizePlateExecutor, savingFaceInfo, handleSaveData };