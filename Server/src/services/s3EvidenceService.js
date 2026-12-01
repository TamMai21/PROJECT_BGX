const crypto = require('crypto');

const encode = (value) => encodeURIComponent(value).replace(/[!'()*]/g, (char) =>
  `%${char.charCodeAt(0).toString(16).toUpperCase()}`
);

const hmac = (key, value, encoding) => crypto.createHmac('sha256', key).update(value).digest(encoding);

function createPresignedEvidenceUrl(objectKey, expiresIn = 900, method = 'GET') {
  const bucket = process.env.BUCKET_NAME || process.env.AWS_S3_BUCKET;
  const region = process.env.BUCKET_REGION || process.env.AWS_REGION || 'ap-southeast-1';
  const accessKey = process.env.AWS_ACCESS_KEY_ID || process.env.ACCESS_KEY;
  const secretKey = process.env.AWS_SECRET_ACCESS_KEY || process.env.SECRET_KEY;
  if (!bucket || !accessKey || !secretKey) {
    throw new Error('S3 evidence credentials or bucket configuration is missing');
  }
  if (!objectKey || typeof objectKey !== 'string' || objectKey.startsWith('/')) {
    throw new Error('Invalid S3 evidence object key');
  }

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const host = `${bucket}.s3.${region}.amazonaws.com`;
  const canonicalUri = `/${objectKey.split('/').map(encode).join('/')}`;
  const scope = `${dateStamp}/${region}/s3/aws4_request`;
  const query = [
    ['X-Amz-Algorithm', 'AWS4-HMAC-SHA256'],
    ['X-Amz-Credential', `${accessKey}/${scope}`],
    ['X-Amz-Date', amzDate],
    ['X-Amz-Expires', String(expiresIn)],
    ['X-Amz-SignedHeaders', 'host'],
  ].map(([key, value]) => [encode(key), encode(value)])
    .sort(([aKey, aValue], [bKey, bValue]) => (aKey < bKey ? -1 : aKey > bKey ? 1 : aValue < bValue ? -1 : aValue > bValue ? 1 : 0));
  const canonicalQuery = query.map(([key, value]) => `${key}=${value}`).join('&');
  const canonicalRequest = [
    method, canonicalUri, canonicalQuery, `host:${host}\n`, 'host', 'UNSIGNED-PAYLOAD',
  ].join('\n');
  const stringToSign = [
    'AWS4-HMAC-SHA256', amzDate, scope,
    crypto.createHash('sha256').update(canonicalRequest).digest('hex'),
  ].join('\n');

  const dateKey = hmac(`AWS4${secretKey}`, dateStamp);
  const regionKey = hmac(dateKey, region);
  const serviceKey = hmac(regionKey, 's3');
  const signingKey = hmac(serviceKey, 'aws4_request');
  const signature = hmac(signingKey, stringToSign, 'hex');
  return `https://${host}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}

async function createStationEvidencePrefixes(stationCode) {
  const station = String(stationCode || '').trim().replace(/[^a-zA-Z0-9_.-]/g, '_');
  if (!station) throw new Error('Parking station code is required');
  for (const flow of ['scan', 'auto']) {
    const objectKey = `bgx/stations/${station}/${flow}/`;
    const url = createPresignedEvidenceUrl(objectKey, 900, 'PUT');
    const response = await fetch(url, { method: 'PUT', body: '' });
    if (!response.ok) throw new Error(`S3 prefix marker creation failed for ${station}/${flow}: ${response.status}`);
  }
}

module.exports = { createPresignedEvidenceUrl, createStationEvidencePrefixes };
