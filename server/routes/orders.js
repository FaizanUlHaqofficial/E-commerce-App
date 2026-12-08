const express = require("express")
const mongoose = require("mongoose")
const { createHash } = require("node:crypto")
const Orders = require("../models/orders")
const Products = require("../models/products")
const { getRandomId } = require("../config/global")
const { verifyToken, requireRole } = require("../middlewares/auth")
const { HttpError } = require("../middlewares/errors")
const { choice, minorUnits, orderFields, orderStatuses, text } = require("../validation")

const router = express.Router()
const admin = requireRole("superAdmin")

async function reserveStock(items, session) {
    const updatedProducts = []
    for (const { productId, quantity } of items) {
        const product = await Products.findOneAndUpdate({ id: productId, status: "active", stock: { $gte: quantity } }, {
            $inc: { stock: -quantity },
        }, { returnDocument: "after", session }).select("id price stock")
        if (!product) throw new HttpError(409, "An item is no longer available in the requested quantity")
        updatedProducts.push(product)
    }
    return updatedProducts
}

async function releaseStock(items, session) {
    for (const { productId, quantity } of items) {
        await Products.updateOne({ id: productId }, { $inc: { stock: quantity } }, { session })
    }
}

async function findCompletedCheckout(id, uid, { products, shippingAddress, quotedTotal }, session) {
    const order = await Orders.findOne({ id, uid }).session(session)
    if (!order) return null

    const quantities = new Map(order.products.map(item => [item.productId, item.quantity]))
    if (order.shippingAddress !== shippingAddress || quantities.size !== products.length ||
        products.some(item => quantities.get(item.productId) !== item.quantity) ||
        (quotedTotal !== null && quotedTotal !== minorUnits(order.totalAmount))) {
        throw new HttpError(409, "This checkout was already used for a different order")
    }

    const updatedProducts = await Products.find({ id: { $in: products.map(item => item.productId) }, status: "active" })
        .select("id price stock").session(session)
    return { newOrder: order, updatedProducts, replayed: true }
}

router.post("/create", verifyToken, requireRole("customer"), async (req, res) => {
    const fields = orderFields(req.body || {})
    const { products, shippingAddress, quotedTotal, checkoutId } = fields
    const { uid } = req.user
    // Use the existing unique order ID index to deduplicate a customer's checkout retries.
    const id = checkoutId ? createHash("sha256").update(`${uid}:${checkoutId}`).digest("hex") : getRandomId()

    const placeOrder = async session => {
        if (checkoutId) {
            const completed = await findCompletedCheckout(id, uid, fields, session)
            if (completed) return completed
        }
        const catalog = await Products.find({ id: { $in: products.map(item => item.productId) }, status: "active" })
            .select("id name price stock").session(session)
        const byId = new Map(catalog.map(product => [product.id, product]))
        const currentProducts = catalog.map(({ id, price, stock }) => ({ id, price, stock }))
        let total = 0

        const items = products.map(({ productId, quantity }) => {
            const product = byId.get(productId)
            if (!product || product.stock < quantity) {
                throw new HttpError(409, "An item is no longer available in the requested quantity", { updatedProducts: currentProducts })
            }
            const unitPrice = minorUnits(product.price)
            if (unitPrice === null || !Number.isSafeInteger(total + unitPrice * quantity)) {
                throw new HttpError(409, "The order total could not be calculated")
            }
            total += unitPrice * quantity
            return { productId, name: product.name, price: unitPrice / 100, quantity }
        })

        if (quotedTotal !== null && quotedTotal !== total) {
            throw new HttpError(409, "Prices changed. Review the updated total and try again.", { updatedProducts: currentProducts })
        }
        const updatedProducts = await reserveStock(items, session)
        const [newOrder] = await Orders.create([{
            id, uid, products: items, totalAmount: total / 100, shippingAddress, inventoryTracked: true,
        }], { session })
        return { newOrder, updatedProducts }
    }

    let result
    try {
        result = await mongoose.connection.transaction(placeOrder)
    } catch (error) {
        if (!checkoutId || error.code !== 11000) throw error
        result = await findCompletedCheckout(id, uid, fields, null)
        if (!result) throw error
    }

    const { newOrder, updatedProducts, replayed } = result
    return res.status(replayed ? 200 : 201).json({ message: "Order created successfully", newOrder, updatedProducts })
})

router.get("/all", verifyToken, async (req, res) => {
    const query = req.user.role === "superAdmin" ? {} : { uid: req.user.uid }
    const orders = await Orders.find(query)
    return res.json({ message: "Orders fetched successfully", orders })
})

router.get("/single/:id", verifyToken, async (req, res) => {
    const id = text(req.params.id, "Order ID", 128)
    const query = req.user.role === "superAdmin" ? { id } : { id, uid: req.user.uid }
    const order = await Orders.findOne(query)
    if (!order) throw new HttpError(404, "Order not found")
    return res.json({ message: "Order fetched successfully", order })
})

router.patch("/update/:id", verifyToken, admin, async (req, res) => {
    const id = text(req.params.id, "Order ID", 128)
    const status = choice(req.body?.status, orderStatuses, "order status")

    const updatedOrder = await mongoose.connection.transaction(async session => {
        const order = await Orders.findOne({ id }).session(session)
        if (!order) throw new HttpError(404, "Order not found")
        if (order.status === status) return order

        if (order.inventoryTracked) {
            if (["shipped", "delivered"].includes(order.status) && ["pending", "processing", "cancelled"].includes(status)) {
                throw new HttpError(409, "Fulfilled inventory requires a return before the order can be reopened or cancelled")
            }
            if (status === "cancelled") await releaseStock(order.products, session)
            if (order.status === "cancelled") await reserveStock(order.products, session)
        }
        return Orders.findOneAndUpdate({ id }, { $set: { status } }, { returnDocument: "after", runValidators: true, session })
    })

    return res.json({ message: "Order updated successfully", updatedOrder })
})

router.delete("/delete/:id", verifyToken, admin, async (req, res) => {
    const id = text(req.params.id, "Order ID", 128)
    const deletedOrder = await mongoose.connection.transaction(async session => {
        const order = await Orders.findOneAndDelete({ id }, { session })
        if (!order) throw new HttpError(404, "Order not found")
        if (order.inventoryTracked && ["pending", "processing"].includes(order.status)) {
            await releaseStock(order.products, session)
        }
        return order
    })
    return res.json({ message: "Order deleted successfully", deletedOrder })
})

module.exports = router
