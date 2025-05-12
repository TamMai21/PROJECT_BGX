import multer from "multer";
import path from 'path'

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.join(__dirname, '..', 'uploads'))
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname))
    },
})

const dynamicStorage = multer.memoryStorage();


const upload = multer({ storage })
const dynamicUpload = multer({ storage: dynamicStorage })

module.exports = { upload, dynamicUpload }