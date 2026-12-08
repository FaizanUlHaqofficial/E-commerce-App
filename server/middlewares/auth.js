const jwt = require("jsonwebtoken")
const Users = require("../models/auth")
const { HttpError } = require("./errors")

function signingSecret() {
    const secret = process.env.JWT_SECRET
    if (!secret) throw new HttpError(503, "Authentication is temporarily unavailable")
    return secret
}

function issueToken(user) {
    return jwt.sign({ uid: user.uid, sessionVersion: user.sessionVersion ?? 0 }, signingSecret(), {
        algorithm: "HS256",
        expiresIn: "1d",
    })
}

async function verifyToken(req, res, next) {
    res.set("Cache-Control", "no-store")
    const token = req.get("authorization")?.match(/^Bearer ([^\s]+)$/i)?.[1]
    if (!token) throw new HttpError(401, "Sign in to continue")

    const secret = signingSecret()
    let claims
    try {
        claims = jwt.verify(token, secret, { algorithms: ["HS256"] })
    } catch {
        throw new HttpError(401, "Your session is invalid or expired")
    }

    if (typeof claims?.uid !== "string" || !claims.uid || typeof claims.exp !== "number") {
        throw new HttpError(401, "Your session is invalid or expired")
    }
    const user = await Users.findOne({ uid: claims.uid }).select("+sessionVersion")
    if (!user || user.status !== "active" || (claims.sessionVersion ?? 0) !== (user.sessionVersion ?? 0)) {
        throw new HttpError(401, "Your session is invalid or expired")
    }

    req.user = user
    next()
}

const requireRole = role => (req, res, next) => {
    if (req.user?.role !== role) throw new HttpError(403, "You do not have permission to perform this action")
    next()
}

module.exports = { verifyToken, requireRole, issueToken }
