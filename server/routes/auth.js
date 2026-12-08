const express = require("express")
const bcrypt = require("bcrypt")
const mongoose = require("mongoose")
const { createHmac, randomInt } = require("node:crypto")
const Users = require("../models/auth")
const { getRandomId } = require("../config/global")
const { sendMail } = require("../config/mail")
const { verifyToken, requireRole, issueToken } = require("../middlewares/auth")
const { HttpError } = require("../middlewares/errors")
const { limit, limitByIp } = require("../middlewares/rate-limit")
const { accountRoles, accountStatuses, choice, emailAddress, passwordInput, text } = require("../validation")

const router = express.Router()
const admin = requireRole("superAdmin")
const resetWindow = 15 * 60 * 1000
const publicFields = "uid fullName email role status createdAt updatedAt"
const emailCollation = { locale: "en", strength: 2 }
// Keep bcrypt work on the login path even when there is no matching account.
const dummyPasswordHash = "$2b$12$pSA3AJ.e.F1MndeOCJcuuemSv6tsHgo6ca6Sbm4qFDSn/Plmt0q52"

function publicAccount(user) {
    const { _id, uid, fullName, email, role, status, createdAt, updatedAt } = user
    return { _id, uid, fullName, email, role, status, createdAt, updatedAt }
}

function findAccount(email) {
    return Users.findOne({ email }).collation(emailCollation)
}

function accountId(value) {
    if (!mongoose.isObjectIdOrHexString(value)) throw new HttpError(400, "Invalid account ID")
    return value
}

function resetHash(userId, code) {
    if (!process.env.JWT_SECRET) throw new HttpError(503, "Password reset is temporarily unavailable")
    return createHmac("sha256", process.env.JWT_SECRET).update(`reset:${userId}:${code}`).digest("hex")
}

async function findResetAccount(req) {
    const email = emailAddress(req.body?.email)
    const code = req.body?.otp
    if (typeof code !== "string" || !/^\d{6}$/.test(code.trim())) throw new HttpError(400, "Enter the six-digit verification code")
    await limit("reset-verification", email, 10, resetWindow)
    const user = await findAccount(email)
    if (!user || user.status !== "active") throw new HttpError(400, "The code is invalid or expired")

    const match = {
        _id: user._id,
        status: "active",
        resetCodeHash: resetHash(user.uid, code.trim()),
        resetCodeExpiresAt: { $gt: new Date() },
    }
    if (!await Users.exists(match)) throw new HttpError(400, "The code is invalid or expired")
    return match
}

router.post("/register", limitByIp("register", 20, resetWindow), async (req, res) => {
    const fullName = text(req.body?.fullName, "Full name", 100, 3)
    const email = emailAddress(req.body?.email)
    const password = passwordInput(req.body?.password, { minimum: 8 })
    if (await Users.exists({ email }).collation(emailCollation)) throw new HttpError(409, "An account already exists for this email address")

    const hashedPassword = await bcrypt.hash(password, 12)
    const user = await Users.create({ uid: getRandomId(), fullName, email, password: hashedPassword })
    return res.status(201).json({ message: "A new user has been successfully registered", newUser: publicAccount(user) })
})

router.post("/login", limitByIp("login", 60, resetWindow), async (req, res) => {
    const email = emailAddress(req.body?.email)
    const password = passwordInput(req.body?.password)
    await limit("login-account", [req.ip, email], 10, resetWindow)

    const user = await findAccount(email).select("+password +sessionVersion")
    const passwordMatches = await bcrypt.compare(password, user?.password || dummyPasswordHash)
    if (!passwordMatches || user?.status !== "active") {
        throw new HttpError(401, "Invalid email or password")
    }

    res.set("Cache-Control", "no-store")
    return res.status(201).json({ message: "Login successful", token: issueToken(user) })
})

router.post("/forgot-password", limitByIp("reset-request", 20, resetWindow), async (req, res) => {
    const email = emailAddress(req.body?.email)
    await limit("reset-delivery", email, 3, resetWindow)
    if (!process.env.SMTP_URL || !process.env.MAIL_FROM) throw new HttpError(503, "Email service is temporarily unavailable")

    const user = await findAccount(email)
    if (user?.status === "active") {
        const code = String(randomInt(0, 1_000_000)).padStart(6, "0")
        const resetCodeHash = resetHash(user.uid, code)
        const resetCodeExpiresAt = new Date(Date.now() + 10 * 60 * 1000)
        await Users.updateOne({ _id: user._id }, { $set: { resetCodeHash, resetCodeExpiresAt } })
        try {
            await sendMail({
                to: user.email,
                subject: "ApexStore password reset",
                text: `Your ApexStore verification code is ${code}. It expires in 10 minutes. If you did not request it, you can ignore this message.`,
            })
        } catch (error) {
            await Users.updateOne({ _id: user._id, resetCodeHash }, { $unset: { resetCodeHash: 1, resetCodeExpiresAt: 1 } })
            console.error("Password reset email delivery failed", { code: error.code })
        }
    }
    return res.json({ message: "If the account is eligible, a verification code will be emailed to you" })
})

router.post("/verify-otp", limitByIp("reset-verify", 40, resetWindow), async (req, res) => {
    await findResetAccount(req)
    return res.json({ message: "Verification code accepted" })
})

router.post("/reset-password", limitByIp("reset-complete", 30, resetWindow), async (req, res) => {
    const newPassword = passwordInput(req.body?.newPassword, { minimum: 8 })
    const match = await findResetAccount(req)
    const password = await bcrypt.hash(newPassword, 12)
    const result = await Users.updateOne({ ...match, resetCodeExpiresAt: { $gt: new Date() } }, {
        $set: { password },
        $unset: { resetCodeHash: 1, resetCodeExpiresAt: 1 },
        $inc: { sessionVersion: 1 },
    })
    if (result.modifiedCount !== 1) throw new HttpError(400, "The code is invalid or expired")

    return res.json({ message: "Password updated. Sign in with your new password." })
})

router.get("/user", verifyToken, (req, res) => {
    return res.json({ message: "User found", user: publicAccount(req.user) })
})

router.get("/users", verifyToken, admin, async (req, res) => {
    const users = await Users.find().select(publicFields)
    return res.json({ message: "Users found", users })
})

router.get("/single/user/:_id", verifyToken, admin, async (req, res) => {
    const user = await Users.findById(accountId(req.params._id)).select(publicFields)
    if (!user) throw new HttpError(404, "User not found")
    return res.json({ message: "User fetched successfully", singleUser: user })
})

router.delete("/delete-user-by-admin/:_id", verifyToken, admin, async (req, res) => {
    const _id = accountId(req.params._id)
    if (req.user._id.equals(_id)) throw new HttpError(409, "You cannot delete your own administrator account")

    const deletedUser = await Users.deleteOne({ _id })
    if (!deletedUser.deletedCount) throw new HttpError(404, "User not found")
    return res.json({ message: "User deleted successfully", deletedUser })
})

router.patch("/update-user-by-admin/:_id", verifyToken, admin, async (req, res) => {
    const _id = accountId(req.params._id)
    const fullName = text(req.body?.fullName, "Full name", 100, 3)
    const role = choice(req.body?.role, accountRoles, "account role")
    const status = choice(req.body?.status, accountStatuses, "account status")
    const user = await Users.findById(_id).select("role status")
    if (!user) throw new HttpError(404, "User not found")

    const permissionsChanged = user.role !== role || user.status !== status
    if (permissionsChanged && req.user._id.equals(_id)) throw new HttpError(409, "You cannot change your own role or account status")
    const update = { $set: { fullName, role, status } }
    if (permissionsChanged) update.$inc = { sessionVersion: 1 }

    const updatedUser = await Users.findOneAndUpdate({ _id, role: user.role, status: user.status }, update, {
        returnDocument: "after",
        runValidators: true,
    }).select(publicFields)
    if (!updatedUser) throw new HttpError(409, "This account changed. Refresh and try again.")
    return res.json({ message: "User updated successfully", updatedUser })
})

module.exports = router
