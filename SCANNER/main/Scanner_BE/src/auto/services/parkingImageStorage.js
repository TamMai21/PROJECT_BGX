const fs = require('fs');
const AWS = require('aws-sdk');

const REGION = process.env.BUCKET_REGION || process.env.AWS_REGION || 'ap-southeast-1';
const BUCKET_NAME = process.env.BUCKET_NAME || process.env.AWS_S3_BUCKET;
const s3 = new AWS.S3({ region: REGION, signatureVersion: 'v4' });

const safeSegment = (value) => String(value || 'unknown')
    .trim()
    .replace(/[^a-zA-Z0-9_.-]/g, '_');

async function uploadParkingImages({ files, stationCode, licensePlate, sessionId, direction, flow = 'auto' }) {
    if (!BUCKET_NAME) {
        throw new Error('BUCKET_NAME (or AWS_S3_BUCKET) is required to store scanner evidence in S3');
    }

    const station = safeSegment(stationCode);
    const flowName = flow === 'scan' ? 'scan' : 'auto';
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
            'bgx', 'stations', station, flowName, 'vehicles', plate, session,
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
        // Store the private S3 object key; the main server creates short lived
        // signed URLs only after checking access to the corresponding history.
        result[field] = key;
    }

    const manifestKey = ['bgx', 'stations', station, flowName, 'sessions', session, 'manifest.json'].join('/');
    let manifest = {
        ref: sessionId,
        stationCode: station,
        flow: flowName,
        licensePlate: plate,
        in: { plate: null, face: null },
        out: { plate: null, face: null },
    };
    if (direction === 'out') {
        const otherFlow = flowName === 'scan' ? 'auto' : 'scan';
        for (const candidateManifestKey of [
            manifestKey,
            ['bgx', 'stations', station, otherFlow, 'sessions', session, 'manifest.json'].join('/'),
        ]) {
            try {
                const existing = await s3.getObject({ Bucket: BUCKET_NAME, Key: candidateManifestKey }).promise();
                const parsed = JSON.parse(existing.Body.toString('utf8'));
                if (parsed) {
                    manifest = {
                        ...manifest,
                        ...parsed,
                        in: parsed.in || manifest.in,
                    };
                    break;
                }
            } catch (error) {
                if (error.code !== 'NoSuchKey' && error.code !== 'NotFound') throw error;
            }
        }
    }
    manifest[direction === 'out' ? 'out' : 'in'] = {
        plate: result.frontImagePath || null,
        face: result.backImagePath || null,
    };
    manifest.status = direction === 'out' ? 'COMPLETED' : 'IN_PROGRESS';
    if (direction === 'out') manifest.processedAt = new Date().toISOString();
    await s3.putObject({
        Bucket: BUCKET_NAME,
        Key: manifestKey,
        Body: JSON.stringify(manifest),
        ContentType: 'application/json',
        ServerSideEncryption: 'AES256',
    }).promise();

    return result;
}

module.exports = { uploadParkingImages };
