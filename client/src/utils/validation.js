export function isEmail(value) {
    if (typeof value !== "string" || value.trim().length > 254) return false
    const [local, domain, extra] = value.trim().toLowerCase().split("@")
    const validLocal = local.length <= 64 && local.split(".").every(part => /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+$/.test(part))
    const validDomain = domain?.includes(".") && domain.split(".").every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))
    return extra === undefined && validLocal && Boolean(validDomain)
}

export const passwordError = (value, minimum = 1) => {
    if (typeof value !== "string" || value.length < minimum) {
        return minimum === 1 ? "Enter your password" : `Use at least ${minimum} characters for your password`
    }
    if (new TextEncoder().encode(value).length > 72) return "Use a password of at most 72 bytes"
    return null
}

export const isQuantity = value => Number.isSafeInteger(value) && value > 0 && value <= 1_000_000
export const lineTotal = (price, quantity) => Math.round(Number(price) * 100) * quantity / 100

export function checkoutAttempt(previous, order) {
    const contents = JSON.stringify(order)
    if (previous?.contents === contents) return previous

    const bytes = crypto.getRandomValues(new Uint8Array(16))
    const id = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("")
    return { contents, id }
}

const validText = (value, maximum) => typeof value === "string" && value.trim().length > 0 && value.trim().length <= maximum

export const productError = ({ name, price, stock, category, description }) => {
    if (!validText(name, 160)) return "Enter a product name up to 160 characters"
    if (!String(price ?? "").trim() || !Number.isFinite(Number(price)) || Number(price) < 0 || Number(price) > 1_000_000_000 || Math.abs(Number(price) * 100 - Math.round(Number(price) * 100)) >= 0.0001) {
        return "Enter a nonnegative price with at most two decimal places"
    }
    if (!String(stock ?? "").trim() || !Number.isSafeInteger(Number(stock)) || Number(stock) < 0 || Number(stock) > 1_000_000) return "Enter a nonnegative whole stock quantity"
    if (!validText(category, 80)) return "Select a valid category"
    if (!validText(description, 3000)) return "Enter a description up to 3000 characters"
    return null
}
