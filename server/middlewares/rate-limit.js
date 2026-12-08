const { createHash } = require("node:crypto")
const mongoose = require("mongoose")
const { HttpError } = require("./errors")

const schema = new mongoose.Schema({
    _id: String,
    count: Number,
    expiresAt: { type: Date, expires: 0 },
}, { versionKey: false })
const Attempt = mongoose.model("rateLimits", schema)

async function limit(scope, identity, maximum, windowMs) {
    const now = Date.now()
    const bucket = Math.floor(now / windowMs)
    const _id = createHash("sha256").update(JSON.stringify([scope, identity, bucket])).digest("hex")
    const expiresAt = new Date((bucket + 1) * windowMs)
    const query = { _id }
    const update = { $inc: { count: 1 }, $setOnInsert: { expiresAt } }
    let attempt

    try {
        attempt = await Attempt.findOneAndUpdate(query, update, { upsert: true, returnDocument: "after" })
    } catch (error) {
        if (error.code !== 11000) throw error
        attempt = await Attempt.findOneAndUpdate(query, update, { returnDocument: "after" })
    }
    if (attempt.count > maximum) throw new HttpError(429, "Too many requests. Please try again later.")
}

const limitByIp = (scope, maximum, windowMs) => async (req, res, next) => {
    await limit(scope, req.ip, maximum, windowMs)
    next()
}

module.exports = { limit, limitByIp }
