const fs = require('fs');
const path = require('path');
const multer = require('multer');
const sharp = require('sharp');

// Thư mục uploads gốc
const uploadsRootDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsRootDir)) {
    fs.mkdirSync(uploadsRootDir);
}

// Hàm tạo thư mục con theo định dạng ngày tháng năm giờ phút giây
const createDateTimeFolder = () => {
    const now = new Date();

    // Lấy ngày, tháng, năm
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();

    // Lấy giờ, phút, giây
    let hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');

    // Xác định AM/PM
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // Chuyển 0 giờ thành 12 giờ
    const hoursStr = String(hours).padStart(2, '0');

    // Lấy múi giờ
    const timezoneOffset = -now.getTimezoneOffset();
    const timezoneHours = Math.floor(Math.abs(timezoneOffset) / 60);
    const timezoneMinutes = Math.abs(timezoneOffset) % 60;
    const timezoneStr = `GMT${timezoneOffset >= 0 ? '+' : '-'}${String(timezoneHours).padStart(2, '0')}${String(timezoneMinutes).padStart(2, '0')}`;

    // Tạo tên thư mục
    const folderName = `${day}${month}${year}_${hoursStr}${minutes}${seconds}_${ampm}_${timezoneStr}`;
    const folderPath = path.join(uploadsRootDir, folderName);

    if (!fs.existsSync(folderPath)) {
        fs.mkdirSync(folderPath);
    }

    return {
        folderName,
        folderPath
    };
};

// Multer storage với thư mục động theo thời gian
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        // Tạo thư mục theo thời gian nếu chưa được tạo trong request này
        if (!req.uploadFolder) {
            req.uploadFolder = createDateTimeFolder();
        }
        cb(null, req.uploadFolder.folderPath);
    },
    filename: function (req, file, cb) {
        const timestamp = Date.now();
        const ext = path.extname(file.originalname);
        const filename = `plate-${timestamp}${ext}`;
        cb(null, filename);
    }
});

// Multer init
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 30 * 1024 * 1024, // 30MB
    }
});

// Middleware xử lý sharp: lưu ảnh JPG vào cùng thư mục với ảnh gốc
const processImagesToJpg = async (req, res, next) => {
    if (!req.files) {
        return next(new Error("Không có file nào được upload."));
    }

    // Đảm bảo đã có thông tin thư mục upload
    if (!req.uploadFolder) {
        return next(new Error("Không tìm thấy thông tin thư mục upload."));
    }

    const processedImages = {};

    for (const field of ['imageFront', 'imageBack']) {
        const file = req.files[field]?.[0];
        if (file) {
            const fileExtension = path.extname(file.filename).toLowerCase();

            // Nếu file đã là .jpg hoặc .jpeg, không cần convert
            if (fileExtension === '.jpg' || fileExtension === '.jpeg') {
                processedImages[field] = {
                    originalPath: file.path,
                    originalFilename: file.filename,
                    jpgPath: file.path,  // Dùng luôn file gốc
                    jpgFilename: file.filename,
                    folderName: req.uploadFolder.folderName
                };
                console.log(`✅ File ${field} đã là JPG, không cần convert`);
            } else {
                // Cần convert sang JPG
                const baseName = path.basename(file.filename, fileExtension);
                const outputFilename = `${baseName}_converted.jpg`; // Thêm suffix để tránh trùng tên
                const outputPath = path.join(req.uploadFolder.folderPath, outputFilename);

                try {
                    console.log(`🔄 Converting ${field}: ${file.path} -> ${outputPath}`);
                    await sharp(file.path)
                        .jpeg({ quality: 90 })
                        .toFile(outputPath);

                    // Xóa file gốc sau khi convert thành công (tùy chọn)
                    // fs.unlinkSync(file.path);

                    processedImages[field] = {
                        originalPath: file.path,
                        originalFilename: file.filename,
                        jpgPath: outputPath,
                        jpgFilename: outputFilename,
                        folderName: req.uploadFolder.folderName
                    };
                    console.log(`✅ Convert ${field} thành công`);
                } catch (err) {
                    console.error(`❌ Lỗi xử lý ảnh ${field}:`, err);
                    return next(err);
                }
            }
        }
    }

    req.processedImages = processedImages;
    next();
};

module.exports = {
    upload,
    uploadsRootDir,
    processImagesToJpg
};