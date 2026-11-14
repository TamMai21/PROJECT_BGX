const fs = require('fs');
const AWS = require('aws-sdk');

const REGION = process.env.BUCKET_REGION || process.env.AWS_REGION || 'ap-southeast-1';
const BUCKET_NAME = process.env.BUCKET_NAME || process.env.AWS_S3_BUCKET;
const s3 = new AWS.S3({ region: REGION, signatureVersion: 'v4' });

const safeSegment = (value) => String(value || 'unknown')
    .trim()
    .replace(/[^a-zA-Z0-9_.-]/g, '_');

async function uploadParkingImages({ files, stationCode, licensePlate, sessionId, direction }) {
    if (!BUCKET_NAME) {
        throw new Error('BUCKET_NAME (or AWS_S3_BUCKET) is required to store scanner evidence in S3');
    }

    const station = safeSegment(stationCode);
    const plate = safeSegment(licensePlate);
    const session = safeSegment(sessionId);
    const result = {};

    for (const [field, uploadField, suffix] of [
        ['frontImagePath', 'imageFront', 'plate'],
        ['backImagePath', 'imageBack', 'face']
    ]) {
        const file = files[uploadField];
        if (!file) {
            result[field] = null;
            continue;
        }

        const key = [
            'bgx', 'stations', station, 'vehicles', plate, session,
            `${direction}-${suffix}.jpg`
        ].join('/');

        const uploaded = await s3.upload({
            Bucket: BUCKET_NAME,
            Key: key,
            Body: fs.createReadStream(file.path),
            ContentType: file.mimetype || 'image/jpeg',
            ServerSideEncryption: 'AES256',
            Metadata: {
                station: safeSegment(stationCode),
                plate: safeSegment(licensePlate),
                session: safeSegment(sessionId),
                direction: String(direction || '')
            }
        }).promise();

        // S3 URL stays private by default; applications should access it through AWS credentials.
        result[field] = uploaded.Location;
    }

    return result;
}

module.exports = { uploadParkingImages };
