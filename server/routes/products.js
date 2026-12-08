const express = require("express")
const multer = require("multer")
const { verifyToken, requireRole } = require("../middlewares/auth")
const { HttpError } = require("../middlewares/errors")
const { getRandomId } = require("../config/global")
const Products = require("../models/products")
const cloudinary = require("../config/cloudinary")
const { productFields, text } = require("../validation")

const router = express.Router()
const admin = requireRole("superAdmin")
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 5, fieldSize: 16 * 1024, parts: 7 },
})

function validateImage(file) {
    if (!file?.buffer?.length) throw new HttpError(400, "A product image is required")
    const { buffer, mimetype } = file
    const signature = buffer.subarray(0, 8).toString("hex")
    const valid = (mimetype === "image/png" && signature === "89504e470d0a1a0a") ||
        (mimetype === "image/jpeg" && signature.startsWith("ffd8ff")) ||
        (mimetype === "image/webp" && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP")
    if (!valid) throw new HttpError(400, "Choose a JPG, PNG, or WEBP image")
    return buffer
}

function uploadImage(buffer) {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({ folder: "mystore/products/images/", resource_type: "image" }, (error, result) => {
            if (error) reject(error)
            else resolve(result)
        })
        stream.once("error", reject)
        stream.end(buffer)
    })
}

async function removeImage(publicId) {
    if (!publicId || publicId.startsWith("unsplash:")) return
    try {
        await cloudinary.uploader.destroy(publicId)
    } catch (error) {
        console.error("Product image cleanup failed", { publicId, code: error.code })
    }
}

router.post("/create", verifyToken, admin, upload.single("image"), async (req, res) => {
    const fields = productFields(req.body || {})
    const buffer = validateImage(req.file)
    let image
    try {
        image = await uploadImage(buffer)
        const newProduct = await Products.create({
            ...fields, id: getRandomId(), uid: req.user.uid, imageURL: image.secure_url, imagePublicId: image.public_id,
        })
        return res.status(201).json({ message: "A new product has been created successfully", newProduct })
    } catch (error) {
        await removeImage(image?.public_id)
        throw error
    }
})

router.get("/all", verifyToken, admin, async (req, res) => {
    const products = await Products.find()
    return res.json({ message: "Products fetched successfully", products })
})

router.get(["/", "/public-all"], async (req, res) => {
    const products = await Products.find({ status: "active" })
        .select("-_id id name price stock description category imageURL")
        .lean()
    return res.json({ message: "Public Products fetched successfully", products })
})

router.delete("/delete/:id", verifyToken, admin, async (req, res) => {
    const id = text(req.params.id, "Product ID", 128)
    const deletedProduct = await Products.findOneAndDelete({ id })
    if (!deletedProduct) throw new HttpError(404, "Product not found")
    await removeImage(deletedProduct.imagePublicId)
    return res.json({ message: "Product deleted successfully", deletedProduct })
})

router.get("/single/:id", verifyToken, admin, async (req, res) => {
    const id = text(req.params.id, "Product ID", 128)
    const product = await Products.findOne({ id })
    if (!product) throw new HttpError(404, "Product not found")
    return res.json({ message: "Product fetched successfully", product })
})

router.patch("/update/:id", verifyToken, admin, async (req, res) => {
    const id = text(req.params.id, "Product ID", 128)
    const fields = productFields(req.body || {}, { update: true })
    const { expectedStock } = req.body
    const filter = { id }
    if (expectedStock !== undefined) {
        if (!Number.isSafeInteger(expectedStock) || expectedStock < 0) throw new HttpError(400, "Invalid expected stock")
        if (fields.stock === expectedStock) delete fields.stock
        else filter.stock = expectedStock
    }
    const updatedProduct = await Products.findOneAndUpdate(filter, { $set: fields }, { returnDocument: "after", runValidators: true })
    if (!updatedProduct) {
        if (filter.stock !== undefined && await Products.exists({ id })) {
            throw new HttpError(409, "The stock changed while you were editing. Reopen the product before updating stock.")
        }
        throw new HttpError(404, "Product not found")
    }
    return res.json({ message: "Product updated successfully", updatedProduct })
})

module.exports = router
