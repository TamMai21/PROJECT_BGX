const { createClient } = require('redis');

let client;

async function getParkingEvidenceRedis() {
  if (!client) {
    client = createClient({
      socket: {
        host: process.env.REDIS_HOST || 'localhost',
        port: Number(process.env.REDIS_PORT || 6379),
      },
      password: process.env.REDIS_PASSWORD || undefined,
      database: Number(process.env.REDIS_DB || 0),
    });
    client.on('error', (error) => console.error('Parking evidence Redis error:', error.message));
  }

  if (!client.isOpen) await client.connect();
  return client;
}

module.exports = { getParkingEvidenceRedis };
