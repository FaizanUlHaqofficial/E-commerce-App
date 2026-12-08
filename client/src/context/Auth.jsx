import { message } from "antd"
import axios from "axios"
import { API_URL } from "@/config/api"
import { useCallback, useEffect, useReducer, useRef, useState } from "react"
import { AuthContext } from "./AuthContext"
import { isQuantity } from "@/utils/validation"

const initialState = { isAuth: false, user: {}, cart: [], cartStorageUpdate: null }

const readSavedCart = (userId) => {
    if (!userId) return []

    try {
        const savedCart = JSON.parse(localStorage.getItem(`cart_${userId}`))
        return Array.isArray(savedCart) ? savedCart.filter(item => (
            typeof item?.id === "string" && typeof item.name === "string" &&
            Number.isFinite(item.price) && item.price >= 0 &&
            Number.isSafeInteger(item.stock) && item.stock >= 0 && isQuantity(item.quantity)
        )).map(item => ({ ...item, quantity: Math.min(item.quantity, Math.max(1, item.stock)) })) : []
    } catch {
        return []
    }
}

const reducer = (state, { type, payload }) => {

    switch (type) {
        case "SET_LOGIN":
            if (state.isAuth && state.user?.uid === payload.user?.uid) {
                return { ...state, user: payload.user }
            }
            return { ...initialState, isAuth: true, user: payload.user, cart: payload.cart }
        case "SET_LOGOUT":
            return initialState
        case "SET_CART":
            if (!state.isAuth || state.user?.uid !== payload.userId) return state
            return { ...state, cart: payload.update(state.cart), cartStorageUpdate: payload.storageUpdate }
        default:
            return state
    }
}

const Auth = ({ children }) => {
    const [isAppLoading, setIsAppLoading] = useState(true)
    const [state, dispatchSession] = useReducer(reducer, initialState)
    const profileRequest = useRef(null)
    const { isAuth, user, cart, cartStorageUpdate } = state
    const userId = user?.uid

    const dispatch = useCallback((action) => {
        if (action.type === "SET_LOGIN") {
            const { user } = action.payload
            dispatchSession({ type: "SET_LOGIN", payload: { user, cart: readSavedCart(user?.uid) } })
            return
        }
        dispatchSession(action)
    }, [])

    useEffect(() => {
        if (!userId || !cartStorageUpdate) return

        const key = `cart_${userId}`
        try {
            if (cartStorageUpdate === "remove") localStorage.removeItem(key)
            else localStorage.setItem(key, JSON.stringify(cart))
        } catch {
            message.warning("Your browser could not save the cart")
        }
    }, [cart, cartStorageUpdate, userId])

    const readProfile = useCallback((token) => {
        profileRequest.current?.abort()
        const jwt = token || localStorage.getItem("token")
        if (!jwt) return

        const request = new AbortController()
        profileRequest.current = request

        return axios.get(`${API_URL}/auth/user`, {
            headers: { Authorization: `Bearer ${jwt}` }, signal: request.signal, timeout: 10000,
        })
            .then((res) => {
                const { status, data } = res
                if (!request.signal.aborted && status === 200) {
                    dispatch({ type: "SET_LOGIN", payload: { user: data.user } })
                }
            })
            .catch((error) => {
                if (request.signal.aborted) return
                message.error(error.response?.data?.message || "Could not load your account")
            })
    }, [dispatch])

    useEffect(() => {
        const interceptor = axios.interceptors.response.use(undefined, error => {
            const token = localStorage.getItem("token")
            const authHeader = error.config?.headers?.get?.("Authorization") ?? error.config?.headers?.Authorization
            if (error.response?.status === 401 && token && authHeader === `Bearer ${token}`) {
                profileRequest.current?.abort()
                localStorage.removeItem("token")
                dispatch({ type: "SET_LOGOUT" })
            }
            return Promise.reject(error)
        })
        return () => axios.interceptors.response.eject(interceptor)
    }, [dispatch])

    useEffect(() => {
        let active = true
        let timeout
        const minimumLoading = new Promise(resolve => { timeout = setTimeout(resolve, 2000) })
        Promise.all([readProfile(), minimumLoading]).then(() => {
            if (active) setIsAppLoading(false)
        })
        return () => {
            active = false
            clearTimeout(timeout)
            profileRequest.current?.abort()
        }
    }, [readProfile])

    const handleLogout = () => {
        profileRequest.current?.abort()
        localStorage.removeItem("token")
        dispatch({ type: "SET_LOGOUT" })
        message.success("Logout successful")
    }

    const updateCart = (update, storageUpdate = "save") => {
        dispatchSession({ type: "SET_CART", payload: { update, storageUpdate, userId } })
    }

    const addToCart = (product) => {
        if (!isAuth) {
            message.error("Please login to add items to cart")
            return false
        }
        if (user?.role !== "customer") {
            message.error("Only customers can add items to cart")
            return false
        }
        const inCart = cart.find(item => item.id === product.id)
        if (!isQuantity(product.stock) || (inCart && inCart.quantity >= product.stock)) {
            message.warning("No more units are available for this product")
            return false
        }

        updateCart(previousCart => {
            const existingIndex = previousCart.findIndex(item => item.id === product.id)
            if (existingIndex === -1) return [...previousCart, { ...product, quantity: 1 }]

            return previousCart.map((item, index) => (
                index === existingIndex ? { ...item, ...product, quantity: Math.min(item.quantity + 1, product.stock) } : item
            ))
        })
        message.success(`${product.name} added to cart`)
        return true
    }

    const removeFromCart = (productId) => {
        if (!isAuth || !userId) return
        updateCart(previousCart => previousCart.filter(item => item.id !== productId))
        message.success("Item removed from cart")
    }

    const updateQuantity = (productId, newQty) => {
        if (!isAuth || !userId) return
        const qty = Number(newQty)
        if (!isQuantity(qty)) return
        const product = cart.find(item => item.id === productId)
        if (!product || product.stock < 1) return
        if (qty > product.stock) {
            message.warning(`Quantity cannot exceed available stock (${product.stock})`)
        }
        updateCart(previousCart => previousCart.map(item => (
            item.id === productId && item.stock > 0 ? { ...item, quantity: Math.min(qty, item.stock) } : item
        )))
    }

    const clearCart = () => {
        if (!userId) return
        updateCart(() => [], "remove")
    }

    const reconcileCartProducts = (products, orderedItem) => {
        if (!isAuth || !userId) return
        const catalog = new Map(products.map(product => [product.id, product]))
        updateCart(previousCart => previousCart.flatMap(item => {
            const product = catalog.get(item.id)
            const ordered = orderedItem?.productId === item.id ? orderedItem.quantity : 0
            if (!product && !ordered) return [item]
            const stock = product?.stock ?? Math.max(0, item.stock - ordered)
            const remaining = item.quantity - ordered
            if (remaining <= 0 || (ordered && stock === 0)) return []
            return [{ ...item, stock, price: product?.price ?? item.price, quantity: Math.min(remaining, Math.max(1, stock)) }]
        }))
    }

    return (
        <AuthContext.Provider value={{ isAuth, user, isAppLoading, dispatch, readProfile, handleLogout, cart, addToCart, removeFromCart, updateQuantity, clearCart, reconcileCartProducts }}>
            {children}
        </AuthContext.Provider >
    )
}

export default Auth
