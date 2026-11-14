require('dotenv').config();
const { MongoClient } = require('mongodb');
const { createStationEvidencePrefixes } = require('../src/services/s3EvidenceService');

function mongoUri() {
  if (process.env.DBADMIN) return process.env.DBADMIN;
  const username = encodeURIComponent(process.env.MONGO_ROOT_USERNAME || 'root');
  const password = encodeURIComponent(process.env.MONGO_ROOT_PASSWORD || '');
  const host = process.env.MONGO_HOST || 'localhost';
  const port = process.env.MONGO_PORT || '27017';
  const database = process.env.MONGO_DATABASE || 'DatabaseParking2';
  return `mongodb://${username}:${password}@${host}:${port}/${database}?authSource=admin`;
}

async function main() {
  const client = new MongoClient(mongoUri());
  await client.connect();
  try {
    const database = client.db(process.env.MONGO_DATABASE || 'DatabaseParking2');
    const stations = await database.collection('parkingLots').find({}, { projection: { code: 1 } }).toArray();
    let created = 0;
    const failures = [];
    for (const station of stations) {
      try {
        await createStationEvidencePrefixes(station.code);
        created += 1;
        console.log(`Provisioned scan/auto evidence prefixes for ${station.code}`);
      } catch (error) {
        failures.push({ station: station.code, error: error.message });
        console.error(`Failed to provision evidence prefixes for ${station.code}: ${error.message}`);
      }
    }
    console.log(JSON.stringify({ total: stations.length, created, failures }, null, 2));
    if (failures.length) process.exitCode = 1;
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error('Station evidence prefix backfill failed:', error.message);
  process.exitCode = 1;
});
