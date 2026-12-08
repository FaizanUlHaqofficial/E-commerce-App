const nodemailer = require("nodemailer")
const { HttpError } = require("../middlewares/errors")

let transport

async function sendMail(message) {
    if (!process.env.SMTP_URL || !process.env.MAIL_FROM) {
        throw new HttpError(503, "Email service is temporarily unavailable")
    }
    transport ??= nodemailer.createTransport(process.env.SMTP_URL)
    await transport.sendMail({ from: process.env.MAIL_FROM, ...message })
}

module.exports = { sendMail }
