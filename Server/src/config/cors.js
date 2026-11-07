const configCors = (app) => {

    const allowedOrigin = [
        process.env.SCANNER_URL,
        process.env.MANAGER_URL,
        process.env.CLIENT_URL,
        process.env.ADMIN_URL,
        process.env.MOBILE_URL,
        process.env.EMAILJS_URL,
        'http://localhost:8386',
        'http://localhost:9386',
        'http://localhost:3000',
        'http://localhost:3002',   // UserVite2
        'http://localhost:4000',   // Admin UI
        'http://localhost:5173',   // AdminVite2
        'http://localhost:5174',   // AdminVite2 (alt port)
        'http://localhost:8081',   // Expo web (React Native)
        'http://localhost:19006',  // Expo web alternative port
        'http://127.0.0.1:8081',
        'http://127.0.0.1:19006',
        'http://127.0.0.1:3002',
        'http://127.0.0.1:3000',
        'http://127.0.0.1:4000',
        'http://127.0.0.1:5173',
    ].filter(Boolean)

    const isOriginAllowed = (origin) => {
        if (!origin) return true; // Direct access, curl, Postman, native mobile requests
        if (allowedOrigin.includes(origin)) return true;
        // Allow any localhost / 127.0.0.1 port in dev
        if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
        // Allow any private LAN network IP (e.g. Expo dev on 192.168.x.x, 10.x.x.x)
        if (/^http:\/\/(192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/.test(origin)) return true;
        return false;
    }

    app.use(function (req, res, next) {
        const origin = req.get('origin')
        console.log("Request Origin:", origin)

        if (isOriginAllowed(origin)) {
            if (origin) {
                res.setHeader('Access-Control-Allow-Origin', origin)
            }
            res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, PATCH, DELETE')
            res.setHeader('Access-Control-Allow-Headers', 'X-Requested-With, content-type, Authorization, Accept, Origin, Access-Control-Request-Method, Access-Control-Request-Headers')
            res.setHeader('Access-Control-Allow-Credentials', 'true')
            if (req.method === 'OPTIONS') {
                return res.sendStatus(200)
            }
            next()
        }
        else {
            console.warn(`[CORS] Blocked origin: ${origin}`);
            res.status(403).json({
                error: 'Forbidden error CORS'
            });
        }
    })
}

export default configCors
