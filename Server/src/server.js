import express from "express";
import path from "path";
import initApiRoutes from "./routes/apiRoute";
import bodyParser from "body-parser"
import connection from './config/connectDB'
import configCors from './config/cors'
import { createJWT, verifyToken } from './middleware/jwtConfig'
import cookieParser from 'cookie-parser'
import connectMongo from "./config/connectMongo";
import http from "http";
import { apiResponseCompatibility } from "./middleware/apiResponse";

const notificationRoutes = require("./routes/notificationRoute");
const vnpayRoutes = require("./routes/vnpayRoute");
const { setupSocket, userSockets } = require("./socket/notificationSocket");

require("dotenv").config()


const app = express()
app.set('trust proxy', 1)
const port = process.env.PORT || 1000
const notificationSocketPort = Number(process.env.NOTIFICATION_SOCKET_PORT || 3001)
const notificationHttpServer = http.createServer()
const notificationIo = require('socket.io')(notificationHttpServer, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST', 'PUT'],
        credentials: true,
    }
})
app.set('socketio', notificationIo)

configCors(app)

// Lightweight Kubernetes liveness/readiness endpoint. Keep this route public
// and independent from external integrations so probes only restart the pod
// when the Node.js process itself is unhealthy.
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok' })
})

app.use(bodyParser.json({ limit: "10mb" }))
app.use(bodyParser.urlencoded({ limit: "10mb", extended: true }))

// Serve static files from uploads directory (vehicle images, user images, etc.)
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')))

//config cookie parser
app.use(cookieParser())

// Notification REST và VNPay dùng chung HTTP port với API chính.
// Hai route này được mount trước middleware JWT vì Scanner/VNPay callback không có JWT.
app.use((req, res, next) => {
    req.userSockets = userSockets
    req.io = notificationIo
    next()
})
app.use('/api', apiResponseCompatibility)
app.use('/api/notifications', notificationRoutes)
app.use('/order', vnpayRoutes)


//test connection to db
if (String(process.env.DATA_STORE || 'mongodb').toLowerCase() !== 'mongodb') connection()
connectMongo()

// Socket.IO vẫn giữ cổng 3001 để tương thích các client realtime hiện tại,
// nhưng được khởi động trong cùng tiến trình Server.
setupSocket(notificationIo)

initApiRoutes(app)

app.use((req, res) => {
    return res.send(`404 Not Found`)
})

app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`)
})

notificationHttpServer.listen(notificationSocketPort, () => {
    console.log(`Notification Socket.IO is running on http://localhost:${notificationSocketPort}`)
})
