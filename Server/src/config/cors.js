const configCors = (app) => {

    // const allowedOrigin = [
    //     process.env.SCANNER_URL,
    //     process.env.CLIENT_URL,
    //     process.env.ADMIN_URL,
    //     process.env.MOBILE_URL,
    //     process.env.EMAILJS_URL,
    //     'http://localhost:9386'
    // ]
    const allowedOrigin = [
        process.env.SCANNER_URL,
        process.env.MANAGER_URL,
        process.env.CLIENT_URL,
        process.env.ADMIN_URL,
        process.env.MOBILE_URL,
        process.env.EMAILJS_URL,
        'http://localhost:8386',
        'http://localhost:3000',
        'http://localhost:3002',   // UserVite2
        'http://localhost:5173',   // AdminVite2
        'http://localhost:5174',   // AdminVite2 (alt port)
        'http://127.0.0.1:3002',
        'http://127.0.0.1:3000',
        'http://127.0.0.1:4000',
        'http://127.0.0.1:5173',
    ].filter(Boolean)

    app.use(function (req, res, next) {

        const origin = req.get('origin')
        console.log("Request Origin:", origin)

        if (!origin || allowedOrigin.includes(origin)) {
            // Allow requests with no origin (same-origin, direct access, curl, Postman)
            if (origin) {
                res.setHeader('Access-Control-Allow-Origin', origin)
            }
            res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, PATCH, DELETE')
            res.setHeader('Access-Control-Allow-Headers', 'X-Requested-With,content-type, Authorization')
            res.setHeader('Access-Control-Allow-Credentials', true)
            if (req.method === 'OPTIONS') {
                return res.sendStatus(200)
            }
            next()
        }
        else {
            res.status(403).json({
                error: 'Forbidden error CORS'
            });
        }

    })
}

export default configCors
