require("dotenv").config()

const isLocal = process.env.NODE_ENV !== "production" && !process.env.VERCEL
if (isLocal && process.platform === "win32") {
    require("node:dns").setServers(["8.8.8.8", "8.8.4.4"])
}

const express = require("express")
const cors = require("cors")
const { connectDB } = require("./config/db")
const auth = require("./routes/auth")
const products = require("./routes/products")
const orders = require("./routes/orders")
const contact = require("./routes/contact")
const { HttpError, sendError } = require("./middlewares/errors")

const app = express()
app.disable("x-powered-by")
if (process.env.VERCEL) app.set("trust proxy", 1)

// Health check endpoint
app.get("/", (req, res) => {
    res.status(200).json({ status: "ok", message: "E-commerce Backend is running successfully!" })
})

const localOrigins = [
    "http://localhost:5173",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:3000",
]
const configuredOrigins = (process.env.CLIENT_URL || "").split(",")
    .map(url => url.trim().replace(/\/+$/, ""))
    .filter(Boolean)
const allowedOrigins = new Set([...configuredOrigins, ...(isLocal ? localOrigins : [])])

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true)
    return callback(new HttpError(403, "This origin is not allowed"))
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}))

app.use(express.json({ limit: "32kb" }))

async function requireDatabase(req, res, next) {
    try {
        await connectDB()
    } catch {
        return next(new HttpError(503, "Database connection failed. Please check your MongoDB URI and network access."))
    }
    next()
}

app.use("/auth", requireDatabase, auth)
app.use("/products", requireDatabase, products)
app.use("/orders", requireDatabase, orders)
app.use("/contact", requireDatabase, contact)
app.use((req, res) => res.status(404).json({ message: "Route not found", isError: true }))
app.use(sendError)

if (require.main === module && isLocal) {
    const port = Number(process.env.PORT || 8000)
    const server = app.listen(port)

    server.once("listening", async () => {
        console.log(`Server is running on PORT:${server.address().port}`)
        try {
            await connectDB()
        } catch {
            // connectDB logs the cause. The next database request can retry.
        }
    })

    server.once("error", error => {
        console.error(`Could not start the HTTP server on port ${port}:`, error)
        process.exitCode = 1
    })
}

module.exports = app
