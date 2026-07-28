import express from "express";
import path from "path";
import initApiRoutes from "./routes/apiRoute";
import bodyParser from "body-parser"
import connection from './config/connectDB'
import configCors from './config/cors'
import { createJWT, verifyToken } from './middleware/jwtConfig'
import cookieParser from 'cookie-parser'
import connectMongo from "./config/connectMongo";

require("dotenv").config()


const app = express()
const port = process.env.PORT || 1000

configCors(app)

app.use(bodyParser.json({ limit: "10mb" }))
app.use(bodyParser.urlencoded({ limit: "10mb", extended: true }))

// Serve static files from uploads directory (vehicle images, user images, etc.)
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')))

//config cookie parser
app.use(cookieParser())


//test connection to db
connection()
connectMongo()

initApiRoutes(app)

app.use((req, res) => {
    return res.send(`404 Not Found`)
})

app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`)
})