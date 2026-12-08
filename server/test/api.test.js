const assert = require("node:assert/strict")
const { test } = require("node:test")
const bcrypt = require("bcrypt")
const express = require("express")
const mongoose = require("mongoose")
const nodemailer = require("nodemailer")
const Users = require("../models/auth")
const Products = require("../models/products")
const Orders = require("../models/orders")
const auth = require("../routes/auth")
const products = require("../routes/products")
const orders = require("../routes/orders")
const { issueToken } = require("../middlewares/auth")
const { sendError } = require("../middlewares/errors")
const { orderFields, productFields, passwordInput, emailAddress } = require("../validation")

function query(value) {
    const result = {
        select: () => result,
        session: () => result,
        collation: () => result,
        then: (resolve, reject) => Promise.resolve(value).then(resolve, reject),
    }
    return result
}

async function api(t) {
    process.env.JWT_SECRET = "locally-generated-fixture-secret-used-only-for-tests"
    const app = express()
    app.use(express.json())
    app.use("/auth", auth)
    app.use("/products", products)
    app.use("/orders", orders)
    app.use(sendError)
    const server = await new Promise(resolve => {
        const listener = app.listen(0, "127.0.0.1", () => resolve(listener))
    })
    t.after(() => new Promise(resolve => server.close(resolve)))
    const origin = `http://127.0.0.1:${server.address().port}`

    return async (path, { method = "GET", body, user, token } = {}) => {
        const headers = { "Content-Type": "application/json" }
        if (user) headers.Authorization = `Bearer ${issueToken(user)}`
        if (token) headers.Authorization = `Bearer ${token}`
        const response = await fetch(origin + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
        return { status: response.status, body: await response.json() }
    }
}

test("validates order lines, credentials, and product fields", () => {
    const fields = { shippingAddress: "Test delivery address", products: [{ productId: "fixture-product", quantity: 2 }] }
    assert.equal(orderFields(fields).products[0].quantity, 2)
    assert.throws(() => orderFields({ ...fields, products: [] }), { status: 400 })
    for (const quantity of [-1, 0, 1.5]) {
        assert.throws(() => orderFields({ ...fields, products: [{ productId: "fixture-product", quantity }] }), { status: 400 })
    }
    assert.throws(() => passwordInput("short12", { minimum: 8 }), { status: 400 })
    assert.equal(emailAddress(" QA+shop@Example.com "), "qa+shop@example.com")
    assert.throws(() => emailAddress("qa..shop@example.com"), { status: 400 })
    assert.throws(() => emailAddress("qa@example"), { status: 400 })
    assert.throws(() => productFields({ name: "Lamp", price: 10.123, stock: 2 }), { status: 400 })
})

test("serves the active catalog with imageURL on both public product routes", async t => {
    const request = await api(t)
    const product = { id: "fixture-lamp", name: "Lamp", price: 1200, stock: 3, imageURL: "https://example.test/lamp.jpg" }
    t.mock.method(Products, "find", filter => {
        assert.deepEqual(filter, { status: "active" })
        return {
            select(fields) {
                assert.match(fields, /\bimageURL\b/)
                return { lean: async () => [product] }
            },
        }
    })

    const root = await request("/products")
    assert.equal(root.status, 200)
    assert.deepEqual(root.body.products, [product])
    assert.deepEqual(await request("/products/public-all"), root)
    assert.equal((await request("/products/all")).status, 401)
})

test("returns safe account responses and enforces active sessions and admin checks", async t => {
    const request = await api(t)
    const password = "FixturePassword123"
    const hash = await bcrypt.hash(password, 4)
    const customer = { uid: "fixture-customer", fullName: "Test Customer", email: "customer@example.test", role: "customer", status: "active", password: hash, sessionVersion: 0 }
    const admin = { uid: "fixture-admin", role: "superAdmin", status: "active", sessionVersion: 0 }
    const users = new Map([[customer.uid, customer], [admin.uid, admin]])
    t.mock.method(Users, "findOne", filter => query(filter.uid ? users.get(filter.uid) : customer))
    t.mock.method(Users, "find", () => query([{ uid: customer.uid, email: customer.email }]))
    t.mock.method(mongoose.model("rateLimits"), "findOneAndUpdate", async () => ({ count: 1 }))

    const login = await request("/auth/login", { method: "POST", body: { email: customer.email, password } })
    assert.equal(login.status, 201)
    assert.equal(typeof login.body.token, "string")
    assert.equal((await request("/auth/user")).status, 401)
    const profile = await request("/auth/user", { user: customer })
    assert.equal(profile.status, 200)
    assert.equal(profile.body.user.email, customer.email)
    assert.equal("password" in profile.body.user, false)
    assert.equal("sessionVersion" in profile.body.user, false)

    for (const path of ["/auth/users", "/products/all", "/products/single/fixture-product"]) {
        assert.equal((await request(path, { user: customer })).status, 403)
    }
    for (const [method, path] of [
        ["POST", "/products/create"], ["PATCH", "/products/update/fixture-product"], ["DELETE", "/products/delete/fixture-product"],
        ["PATCH", "/orders/update/fixture-order"], ["DELETE", "/orders/delete/fixture-order"],
        ["PATCH", "/auth/update-user-by-admin/fixture-user"], ["DELETE", "/auth/delete-user-by-admin/fixture-user"],
    ]) {
        assert.equal((await request(path, { method, user: customer })).status, 403)
    }
    assert.equal((await request("/auth/users", { user: admin })).status, 200)
    assert.equal((await request("/auth/user", { user: { ...customer, sessionVersion: 2 } })).status, 401)
    customer.status = "inactive"
    assert.equal((await request("/auth/user", { user: customer })).status, 401)
})

test("hashes new passwords and invalidates existing sessions after a one-time reset", async t => {
    const request = await api(t)
    t.mock.method(mongoose.model("rateLimits"), "findOneAndUpdate", async () => ({ count: 1 }))
    const originalPassword = "Shop123!"
    const newPassword = "Reset42!"
    const email = "customer@example.test"
    let customer
    let code

    t.mock.method(Users, "findOne", filter => {
        const matches = filter.uid ? customer?.uid === filter.uid : customer?.email === filter.email
        return query(matches ? customer : null)
    })
    t.mock.method(Users, "exists", filter => {
        if (filter.email) return query(customer?.email === filter.email)
        return query(filter.resetCodeHash === customer?.resetCodeHash && filter.resetCodeExpiresAt.$gt < customer?.resetCodeExpiresAt)
    })
    t.mock.method(Users, "create", async fields => {
        customer = { ...fields, _id: new mongoose.Types.ObjectId(), role: "customer", status: "active", sessionVersion: 0 }
        return customer
    })
    t.mock.method(Users, "updateOne", async (filter, update) => {
        if (filter.resetCodeHash && filter.resetCodeHash !== customer.resetCodeHash) return { modifiedCount: 0 }
        Object.assign(customer, update.$set)
        for (const key of Object.keys(update.$unset || {})) delete customer[key]
        customer.sessionVersion += update.$inc?.sessionVersion || 0
        return { modifiedCount: 1 }
    })
    t.mock.method(nodemailer, "createTransport", () => ({
        sendMail: async ({ to, text }) => {
            assert.equal(to, email)
            code = text.match(/\b\d{6}\b/)?.[0]
        },
    }))
    const previousSmtpUrl = process.env.SMTP_URL
    const previousMailFrom = process.env.MAIL_FROM
    process.env.SMTP_URL = "smtp://fixture.example.test"
    process.env.MAIL_FROM = "store@example.test"
    t.after(() => {
        if (previousSmtpUrl === undefined) delete process.env.SMTP_URL
        else process.env.SMTP_URL = previousSmtpUrl
        if (previousMailFrom === undefined) delete process.env.MAIL_FROM
        else process.env.MAIL_FROM = previousMailFrom
    })

    const register = await request("/auth/register", { method: "POST", body: { fullName: "Test Shopper", email: email.toUpperCase(), password: originalPassword } })
    assert.equal(register.status, 201)
    assert.equal(register.body.newUser.email, email)
    assert.equal("password" in register.body.newUser, false)
    assert.equal(bcrypt.getRounds(customer.password), 12)
    assert.equal(await bcrypt.compare(originalPassword, customer.password), true)
    const originalToken = issueToken(customer)

    assert.equal((await request("/auth/forgot-password", { method: "POST", body: { email } })).status, 200)
    assert.match(code, /^\d{6}$/)
    assert.notEqual(customer.resetCodeHash, code)
    const auth = { email, otp: code }
    assert.equal((await request("/auth/verify-otp", { method: "POST", body: auth })).status, 200)
    assert.equal((await request("/auth/reset-password", { method: "POST", body: { ...auth, newPassword } })).status, 200)
    assert.equal((await request("/auth/user", { token: originalToken })).status, 401)
    assert.equal((await request("/auth/verify-otp", { method: "POST", body: auth })).status, 400)
    assert.equal(await bcrypt.compare(newPassword, customer.password), true)
})

test("creates orders using catalog prices and reserves stock inside the order transaction", async t => {
    const request = await api(t)
    const customer = { uid: "fixture-customer", role: "customer", status: "active", sessionVersion: 0 }
    const product = { id: "fixture-product", name: "Lamp", price: 12.35, stock: 5 }
    const session = {}
    t.mock.method(Users, "findOne", () => query(customer))
    t.mock.method(mongoose.connection, "transaction", handler => handler(session))
    t.mock.method(Products, "find", () => query([product]))
    const reserve = t.mock.method(Products, "findOneAndUpdate", (filter, update, options) => {
        assert.equal(options.session, session)
        assert.equal(filter.stock.$gte, 2)
        assert.equal(update.$inc.stock, -2)
        return query({ ...product, stock: 3 })
    })
    const create = t.mock.method(Orders, "create", ([order], options) => {
        assert.equal(options.session, session)
        return [order]
    })
    const body = { products: [{ productId: product.id, quantity: 2 }], shippingAddress: "Test address" }
    const stale = await request("/orders/create", { method: "POST", user: customer, body: { ...body, totalAmount: 24 } })
    assert.equal(stale.status, 409)
    assert.equal(reserve.mock.callCount(), 0)
    assert.equal(create.mock.callCount(), 0)

    const order = await request("/orders/create", { method: "POST", user: customer, body: { ...body, totalAmount: 24.7 } })
    assert.equal(order.status, 201)
    assert.equal(order.body.newOrder.totalAmount, 24.7)
    assert.deepEqual(order.body.newOrder.products, [{ productId: product.id, name: product.name, price: product.price, quantity: 2 }])
    assert.equal(order.body.updatedProducts[0].stock, 3)
})

test("returns the original order on a repeated checkout without reserving stock twice", async t => {
    const request = await api(t)
    const customer = { uid: "fixture-customer", role: "customer", status: "active", sessionVersion: 0 }
    const product = { id: "fixture-product", name: "Lamp", price: 12.35, stock: 2 }
    let savedOrder
    t.mock.method(Users, "findOne", () => query(customer))
    t.mock.method(mongoose.connection, "transaction", handler => handler({}))
    t.mock.method(Orders, "findOne", ({ id, uid }) => query(savedOrder?.id === id && savedOrder.uid === uid ? savedOrder : null))
    t.mock.method(Orders, "create", ([order]) => [savedOrder = order])
    t.mock.method(Products, "find", () => query([product]))
    const reserve = t.mock.method(Products, "findOneAndUpdate", () => {
        product.stock--
        return query(product)
    })

    const body = { products: [{ productId: product.id, quantity: 1 }], shippingAddress: "Test address", totalAmount: 12.35, checkoutId: "a".repeat(32) }
    const submit = body => request("/orders/create", { method: "POST", user: customer, body })
    const original = await submit(body)
    const retry = await submit(body)
    assert.equal(original.status, 201)
    assert.equal(retry.status, 200)
    assert.equal(retry.body.newOrder.id, original.body.newOrder.id)
    assert.equal((await submit({ ...body, shippingAddress: "Different test address" })).status, 409)
    assert.equal(reserve.mock.callCount(), 1)
})

test("customer order lookups are scoped to their account", async t => {
    const request = await api(t)
    const customer = { uid: "fixture-customer", role: "customer", status: "active" }
    t.mock.method(Users, "findOne", () => query(customer))
    t.mock.method(Orders, "findOne", filter => {
        assert.equal(filter.uid, customer.uid)
        return query(filter.id === "owned-order" ? { id: filter.id, uid: customer.uid } : null)
    })
    assert.equal((await request("/orders/single/owned-order", { user: customer })).status, 200)
    assert.equal((await request("/orders/single/unknown-order", { user: customer })).status, 404)
})

test("editing catalog details preserves inventory reserved while the form was open", async t => {
    const request = await api(t)
    const user = { uid: "fixture-admin", role: "superAdmin", status: "active" }
    const product = { id: "fixture-product", name: "Lamp", description: "Desk lamp", category: "electronics", stock: 3, price: 12.35, status: "active" }
    t.mock.method(Users, "findOne", () => query(user))
    t.mock.method(Products, "exists", () => query(true))
    t.mock.method(Products, "findOneAndUpdate", (filter, { $set }) => {
        if (filter.stock !== undefined && filter.stock !== product.stock) return query(null)
        return query({ ...product, ...$set })
    })

    const body = { ...product, name: "Edited lamp", stock: 5, expectedStock: 5 }
    const update = body => request(`/products/update/${product.id}`, { user, method: "PATCH", body })
    const metadataChange = await update(body)
    assert.equal(metadataChange.status, 200)
    assert.equal(metadataChange.body.updatedProduct.stock, 3)
    assert.equal((await update({ ...body, stock: 9 })).status, 409)
})
