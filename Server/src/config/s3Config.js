import { S3Client } from "@aws-sdk/client-s3";
require("dotenv").config();

const bucketName = process.env.BUCKET_NAME
const bucketRegion = process.env.BUCKET_REGION
const accessKey = process.env.ACCESS_KEY
const secretAccessKey = process.env.SECRET_KEY

const s3 = new S3Client({
    region: bucketRegion, // Vùng của bucket S3
    credentials: {
        accessKeyId: accessKey, // ID khóa truy cập AWS
        secretAccessKey: secretAccessKey, // Khóa bí mật AWS
    },
})

export { s3 }