require("dotenv").config();
const { RekognitionClient } = require("@aws-sdk/client-rekognition");
const { S3Client } = require("@aws-sdk/client-s3");

const REGION = process.env.AWS_REGION || process.env.BUCKET_REGION || 'ap-southeast-1';
const accessKeyId = process.env.AWS_ACCESS_KEY_ID || process.env.ACCESS_KEY;
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY || process.env.SECRET_KEY;

const awsConfig = {
    region: REGION,
    ...(accessKeyId && secretAccessKey ? {
        credentials: { accessKeyId, secretAccessKey }
    } : {})
};

const rekognitionClient = new RekognitionClient(awsConfig);
const s3Client = new S3Client(awsConfig);

module.exports = { rekognitionClient, s3Client };