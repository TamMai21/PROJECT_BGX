import multer from "multer";
import path from 'path';
import fs from 'fs';

// Correct upload directory: /app/uploads (exists in Docker, not /app/src/uploads)
const UPLOAD_DIR = path.join(process.cwd(), 'uploads');

// Ensure directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, UPLOAD_DIR);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    },
});

const dynamicStorage = multer.memoryStorage();

const upload = multer({ storage });
const dynamicUpload = multer({ storage: dynamicStorage });

module.exports = { upload, dynamicUpload };