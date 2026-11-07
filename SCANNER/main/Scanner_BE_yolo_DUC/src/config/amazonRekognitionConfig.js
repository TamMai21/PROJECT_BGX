require("dotenv").config();
const { RekognitionClient } = require("@aws-sdk/client-rekognition");
const { S3Client } = require("@aws-sdk/client-s3");

const REGION = process.env.AWS_REGION;

const rekognitionClient = new RekognitionClient({ region: REGION });
const s3Client = new S3Client({ region: REGION });

module.exports = { rekognitionClient, s3Client };