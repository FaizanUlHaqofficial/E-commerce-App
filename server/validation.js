const { HttpError } = require("./middlewares/errors")

const orderStatuses = ["pending", "processing", "shipped", "delivered", "cancelled"]
const accountRoles = ["customer", "superAdmin"]
const accountStatuses = ["active", "inactive"]
const maxAddressLength = 1000

function text(value, label, maximum, minimum = 1) {
    if (typeof value !== "string" || value.trim().length < minimum || value.trim().length > maximum) {
        throw new HttpError(400, `${label} must be ${minimum} to ${maximum} characters`)
    }
    return value.trim()
}

function emailAddress(value) {
    const email = text(value, "Email address", 254).toLowerCase()
    const [local, domain, extra] = email.split("@")
    const validLocal = local.length <= 64 && local.split(".").every(part => /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+$/.test(part))
    const validDomain = domain?.includes(".") && domain.split(".").every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))
    if (extra !== undefined || !validLocal || !validDomain) throw new HttpError(400, "Enter a valid email address")
    return email
}

function passwordInput(value, { minimum = 1 } = {}) {
    if (typeof value !== "string" || value.length < minimum || Buffer.byteLength(value, "utf8") > 72) {
        throw new HttpError(400, `Password must be at least ${minimum} characters and at most 72 bytes`)
    }
    return value
}

function choice(value, allowed, label) {
    if (!allowed.includes(value)) throw new HttpError(400, `Invalid ${label}`)
    return value
}

function numberInput(value, label, maximum) {
    if (typeof value !== "number" && (typeof value !== "string" || !/^\d+(?:\.\d+)?$/.test(value.trim()))) {
        throw new HttpError(400, `Enter a valid ${label}`)
    }
    const number = Number(value)
    if (!Number.isFinite(number) || number < 0 || number > maximum) throw new HttpError(400, `Enter a valid ${label}`)
    return number
}

function minorUnits(value) {
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null
    const rounded = Math.round(value * 100)
    return Number.isSafeInteger(rounded) && Math.abs(rounded - value * 100) < 0.0001 ? rounded : null
}

function productFields(body, { update = false } = {}) {
    const price = numberInput(body.price, "price", 1_000_000_000)
    if (minorUnits(price) === null) throw new HttpError(400, "Price can have at most two decimal places")
    const stock = numberInput(body.stock, "stock quantity", 1_000_000)
    if (!Number.isSafeInteger(stock)) throw new HttpError(400, "Stock must be a whole number")

    const product = {
        name: text(body.name, "Product name", 160),
        price,
        stock,
        category: text(body.category, "Category", 80),
        description: text(body.description, "Product description", 3000),
    }
    if (update) product.status = choice(body.status, ["active", "inactive"], "product status")
    return product
}

function orderFields(body) {
    const shippingAddress = text(body.shippingAddress, "Shipping address", maxAddressLength)
    if (!Array.isArray(body.products) || body.products.length < 1 || body.products.length > 100) {
        throw new HttpError(400, "An order must contain between 1 and 100 items")
    }

    const seen = new Set()
    const products = body.products.map(item => {
        const productId = text(item?.productId, "Product ID", 128)
        const { quantity } = item
        if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 1_000_000) {
            throw new HttpError(400, "Order quantities must be positive whole numbers")
        }
        if (seen.has(productId)) throw new HttpError(400, "List each product only once")
        seen.add(productId)
        return { productId, quantity }
    })
    const quotedTotal = minorUnits(body.totalAmount)
    if (body.totalAmount !== undefined && quotedTotal === null) throw new HttpError(400, "Invalid quoted total")
    const { checkoutId } = body
    if (checkoutId !== undefined && (typeof checkoutId !== "string" || !/^[a-f0-9]{32}$/.test(checkoutId))) {
        throw new HttpError(400, "Invalid checkout ID")
    }
    return { products, shippingAddress, quotedTotal, checkoutId }
}

module.exports = { accountRoles, accountStatuses, emailAddress, passwordInput, text, choice, minorUnits, productFields, orderFields, orderStatuses }
