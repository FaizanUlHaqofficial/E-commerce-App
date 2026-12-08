const mongoose = require("mongoose")

let pendingConnection

async function openConnection() {
    try {
        const uri = process.env.MONGODB_URI?.trim()
        if (!uri) throw new Error("MONGODB_URI is required.")

        const connection = await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
        console.log("MongoDB has been connected successfully")
        return connection
    } catch (error) {
        const details = (error.stack || String(error)).replace(/(mongodb(?:\+srv)?:\/\/)[^/\r\n]*@/gi, "$1[redacted]@")
        const code = error.code ? ` (${error.code})` : ""
        console.error(`MongoDB connection failed${code}:\n${details}`)
        throw error
    }
}

function connectDB() {
    if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose)

    // Concurrent requests share one attempt. A failed attempt clears the slot for a retry.
    pendingConnection ??= openConnection().finally(() => {
        pendingConnection = undefined
    })
    return pendingConnection
}

module.exports = { connectDB }
