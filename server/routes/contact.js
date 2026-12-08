const express = require("express")
const { sendMail } = require("../config/mail")
const { HttpError } = require("../middlewares/errors")
const { limitByIp } = require("../middlewares/rate-limit")
const { emailAddress, text } = require("../validation")

const router = express.Router()

router.post("/", limitByIp("contact", 10, 60 * 60 * 1000), async (req, res) => {
    const name = text(req.body?.fullName, "Full name", 100, 3)
    const phone = text(req.body?.phone, "Phone number", 32, 7)
    const digits = phone.replace(/\D/g, "")
    if (digits.length < 7 || digits.length > 15 || !/^[+\d().\s-]+$/.test(phone)) {
        throw new HttpError(400, "Enter a valid phone number")
    }
    const email = emailAddress(req.body?.email)
    const subject = text(req.body?.subject, "Subject", 160)
    const message = text(req.body?.message, "Message", 5000)
    if (!process.env.CONTACT_EMAIL) throw new HttpError(503, "The contact form is temporarily unavailable")

    await sendMail({
        to: process.env.CONTACT_EMAIL,
        replyTo: email,
        subject: "New ApexStore contact inquiry",
        text: `From: ${name}\nEmail: ${email}\nPhone: ${phone}\nSubject: ${subject}\n\n${message}`,
    })
    return res.json({ message: "Your message has been sent" })
})

module.exports = router
