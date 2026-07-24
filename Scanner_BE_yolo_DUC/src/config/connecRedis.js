// connectRedis.js
const Redis = require('ioredis');

const redis = new Redis({
    host: 'localhost', // redis-server if in docker environment
    port: 6379,
    // password: 'your_password_if_any',
    db: 0,
});

redis.on('connect', () => {
    console.log('✅ Redis connected');
});

redis.on('error', (err) => {
    console.error('❌ Redis error:', err);
});

module.exports = redis;
