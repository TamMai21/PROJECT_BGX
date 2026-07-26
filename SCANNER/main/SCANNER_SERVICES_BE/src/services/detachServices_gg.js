const vision = require('@google-cloud/vision');
const fs = require('fs');
const path = require('path');
const configGoogleFile = require('../config/google-credentials.json');


// Hàm xử lý nhận diện biển số xe từ Google Cloud Vision API
const recognizePlateFromImage = async (imagePath) => {
    try {
        const vision = require('@google-cloud/vision');
        const client = new vision.ImageAnnotatorClient({ credentials: configGoogleFile });

        // Đọc file hình ảnh
        const imageContent = fs.readFileSync(imagePath);

        // Thực hiện nhiều loại nhận dạng cùng lúc để tăng độ chính xác
        const [result] = await client.annotateImage({
            image: {
                content: imageContent
            },
            features: [
                { type: 'TEXT_DETECTION' },
                { type: 'DOCUMENT_TEXT_DETECTION' }
            ]
        });

        // Sử dụng kết quả từ TEXT_DETECTION (tối ưu cho text trong hình ảnh)
        const textDetection = result.textAnnotations;
        const detections = textDetection;

        if (!detections || detections.length === 0) {
            return {
                success: false,
                message: 'Không tìm thấy văn bản trong hình ảnh',
                processing_time_ms: 0
            };
        }

        // Lấy tất cả văn bản được phát hiện
        const allText = detections[0].description;

        // Logic xử lý để trích xuất biển số xe từ văn bản phát hiện được
        // Biển số xe Việt Nam có thể có dạng: 
        // - 2 số, 1 chữ, 5 số (VD: 51F-12345)
        // - 2 số, 1 chữ, 6 số (VD: 51F-123456)
        // - Biển số xe đặc biệt (VD: 80A-1234)
        // - Biển số xe điện tử (VD: MĐ-12345)
        // - Và các dạng khác
        const platePatterns = [
            /\d{2}[A-Z]-\d{5}/g, // 51F-12345
            /\d{2}[A-Z]\s*\d{5}/g, // 51F 12345
            /\d{2}[A-Z]-\d{6}/g, // 51F-123456
            /\d{2}[A-Z]\s*\d{6}/g, // 51F 123456
            /\d{2}[A-Z]\d{5}/g, // 51F12345
            /\d{2}[A-Z]\d{6}/g, // 51F123456


            // Biển số xe máy
            /\d{2}-[A-Z]\d\s*\d{4}/g, // 29-Y1 1234
            /\d{2}[A-Z]\d\s*\d{4}/g, // 29Y1 1234
            // Biển số xe điện tử
            /MĐ-\d{5}/g, // MĐ-12345
            /MĐ\s*\d{5}/g, // MĐ 12345
            // Các biển số xe đặc biệt khác
            /\d{2}[A-Z]-\d{3}\.\d{2}/g, // 51F-123.45
            /\d{2}[A-Z]-\n\d{3}\.\d{2}/g, // 51F\n-123.45
            /\d{2}[A-Z]\d{3}\.\d{2}/g, // 51F123.45
            /\d{2}[A-Z]\n\d{3}\.\d{2}/g, // 51F\n123.45
            /\d{2}-[A-Z]\n\d{3}\.\d{2}/g  // 51-F\n123.45
        ];

        // Tìm kiếm các chuỗi khớp với mẫu biển số
        let plates = [];
        for (const pattern of platePatterns) {
            const matches = allText.match(pattern);
            if (matches) {
                plates = plates.concat(matches);
            }
        }

        // Loại bỏ các kết quả trùng lặp
        plates = [...new Set(plates)];

        // Tạo mảng candidates với thông tin về độ tin cậy
        const candidates = plates.map(plate => {
            let confidence = 0.5; // Giá trị mặc định: 0,9

            // Điều chỉnh độ tin cậy dựa trên định dạng biển số
            // Biển số chuẩn có độ tin cậy cao hơn
            if (/\d{2}[A-Z]-\d{5}/.test(plate)) {
                confidence = 0.5;  //0,95
            }
            // Biển số không có dấu gạch ngang có độ tin cậy thấp hơn
            else if (/\d{2}[A-Z]\d{5}/.test(plate)) {
                confidence = 0.5;   //0,85
            }

            return {
                plate: plate.replace(/\s+/g, '').replace(/(-)+/g, '-'), // Chuẩn hóa định dạng
                confidence: confidence
            };
        });

        // Nếu không có kết quả khớp, có thể là không đọc được hoàn toàn
        if (candidates.length === 0) {
            // Lọc ra các dòng văn bản có thể là biển số (các dòng ngắn có chứa số và chữ)
            const lines = allText.split('\n');
            const potentialPlates = lines.filter(line => {
                // Lọc các dòng có độ dài từ 5-10 ký tự, chứa cả số và chữ
                return line.length >= 5 && line.length <= 10 &&
                    /\d/.test(line) && /[A-Z]/.test(line);
            });

            for (const potentialPlate of potentialPlates) {
                candidates.push({
                    plate: potentialPlate.replace(/\s+/g, ''),
                    confidence: 0.5 // Độ tin cậy thấp hơn vì không khớp với mẫu chuẩn 0,7
                });
            }
        }

        // Sắp xếp candidates theo độ tin cậy từ cao đến thấp
        candidates.sort((a, b) => b.confidence - a.confidence);

        // Trả về kết quả
        return {
            success: candidates.length > 0,
            processing_time_ms: 0, // Trong thực tế, nên đo thời gian xử lý
            results: candidates.length > 0 ? [{
                plate: candidates[0].plate,
                confidence: candidates[0].confidence,
                candidates: candidates
            }] : []
        };
    } catch (error) {
        console.error('Lỗi trong quá trình nhận dạng biển số:', error);
        return {
            success: false,
            message: `Lỗi xử lý: ${error.message}`,
            processing_time_ms: 0
        };
    }
};

const recognizePlate = async (req, res) => {
    // Kiểm tra xem có file được upload không
    if (!req.files || !req.files['imageFront'] || !req.files['imageBack']) {
        return res.status(400).json({
            success: false,
            message: 'Không có hình ảnh được upload hoặc thiếu hình ảnh mặt trước/sau'
        });
    }

    try {
        console.log('frontImagePath: ', req.files['imageFront'][0].path);
        console.log('backImagePath: ', req.files['imageBack'][0].path);

        const frontImagePath = path.resolve(req.files['imageFront'][0].path);
        const backImagePath = path.resolve(req.files['imageBack'][0].path);

        // Bắt đầu tính thời gian xử lý
        const startTime = Date.now();

        // Ưu tiên nhận dạng hình ảnh mặt trước
        const frontResult = await recognizePlateFromImage(frontImagePath);
        console.log('frontResult after recognize: ', frontResult);

        // Nếu không tìm thấy biển số ở hình mặt trước, thử với hình mặt sau
        let finalResult = frontResult;
        if (!frontResult.success || frontResult.results.length === 0) {
            const backResult = await recognizePlateFromImage(backImagePath);
            console.log('backResult after recognize: ', backResult);
            finalResult = backResult;
        }

        // Tính tổng thời gian xử lý
        const processingTime = Date.now() - startTime;

        // Cập nhật thời gian xử lý vào kết quả
        finalResult.processing_time_ms = processingTime;

        // Xử lý kết quả và trả về response
        if (finalResult.success && finalResult.results && finalResult.results.length > 0) {
            // Lấy biển số có độ tin cậy cao nhất
            const bestMatch = finalResult.results[0];

            return res.json({
                success: true,
                plate: bestMatch.plate,
                confidence: bestMatch.confidence,
                processing_time_ms: finalResult.processing_time_ms,
                filename: {
                    front: req.files['imageFront'][0].filename,
                    back: req.files['imageBack'][0].filename
                },
                image_path: {
                    front: req.files['imageFront'][0].path,
                    back: req.files['imageBack'][0].path
                },
                candidates: bestMatch.candidates.slice(0, 5) // Lấy top 5 kết quả
            });
        } else {
            return res.json({
                success: false,
                message: 'Không tìm thấy biển số trong hình ảnh',
                processing_time_ms: finalResult.processing_time_ms,
                filename: {
                    front: req.files['imageFront'][0].filename,
                    back: req.files['imageBack'][0].filename
                },
                image_path: {
                    front: req.files['imageFront'][0].path,
                    back: req.files['imageBack'][0].path
                }
            });
        }
    } catch (error) {
        console.error('Lỗi khi nhận diện biển số:', error);
        return res.status(500).json({
            success: false,
            message: `Lỗi khi nhận diện biển số: ${error.message}`
        });
    }
};

// Thêm một utility function để xác thực biển số
const validateLicensePlate = (plate) => {
    // Chuẩn hóa biển số (loại bỏ khoảng trắng)
    const normalizedPlate = plate.replace(/\s+/g, '');

    // Mẫu biển số xe cơ bản của Việt Nam
    const standardPatterns = [
        /^\d{2}[A-Z]-\d{5}$/, // 51F-12345
        /^\d{2}[A-Z]-\d{6}$/, // 51F-123456
        /^\d{2}[A-Z]\d{5}$/, // 51F12345
        /^\d{2}[A-Z]\d{6}$/, // 51F123456
        /^\d{2}-[A-Z]\d\d{4}$/, // 29-Y1 1234
        /^MĐ-\d{5}$/, // MĐ-12345
    ];

    // Kiểm tra xem biển số có khớp với các mẫu tiêu chuẩn không
    for (const pattern of standardPatterns) {
        if (pattern.test(normalizedPlate)) {
            return true;
        }
    }

    return false;
};

module.exports = {
    recognizePlate,
    recognizePlateFromImage, // Export để có thể sử dụng riêng trong các phần khác nếu cần
    validateLicensePlate // Export hàm xác thực biển số
};