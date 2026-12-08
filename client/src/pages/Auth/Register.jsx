import { useEffect, useState } from "react"
import { Form, Input, Button, message } from "antd"
import { Link, useNavigate } from "react-router-dom"
import { FaUser, FaEnvelope, FaLock, FaShieldHalved, FaUserPlus } from "react-icons/fa6"
import axios from "axios"
import { API_URL } from "@/config/api"
import Aos from "aos"
import AuthCard from "@/components/AuthCard/AuthCard"
import { isEmail, passwordError } from "@/utils/validation"
import "@/scss/storefront-forms.scss"

const initialState = { fullName: "", email: "", password: "", confirmPassword: "" }

const Register = () => {
    useEffect(() => {
        Aos.init({
            duration: 800,
            once: true,
            easing: "ease-in-out"
        })
    }, [])

    const [isProcessing, setIsProcessing] = useState(false)
    const [state, setState] = useState(initialState)
    const navigate = useNavigate()

    const handleChange = e => setState(s => ({ ...s, [e.target.name]: e.target.value }))

    const handleSubmit = () => {
        if (isProcessing) return
        const { fullName, email, password, confirmPassword } = state
        if (fullName.trim().length < 3 || fullName.trim().length > 100) return message.error("Enter your full name, between 3 and 100 characters")
        if (!isEmail(email)) return message.error("Enter a valid email address")
        const problem = passwordError(password, 8)
        if (problem) return message.error(problem)
        if (password !== confirmPassword) { return message.error("Password does not match") }

        const formData = { fullName: fullName.trim(), email: email.trim().toLowerCase(), password }
        setIsProcessing(true)

        axios.post(`${API_URL}/auth/register`, formData)
            .then((res) => {
                const { status, data } = res
                if (status === 201) {
                    message.success(data.message)
                    navigate("/auth/login")
                }
            })
            .catch((error) => {
                if (error.response) {
                    const { data } = error.response
                    message.error(data?.message || "Failed to register")
                } else {
                    message.error("Something went wrong while creating a new user")
                }
            })
            .finally(() => {
                setIsProcessing(false)
            })
    }

    return (
        <AuthCard
            title="Create an Account"
            subtitle="Save your details and keep track of your orders."
            footer={<>Already have an account? <Link to="/auth/login">Sign in</Link></>}
        >
            <Form layout="vertical" className="storefront-form" onFinish={handleSubmit}>
                <Form.Item label="Full Name" htmlFor="register-name" required className="storefront-form__field">
                    <Input
                        id="register-name"
                        size="large"
                        placeholder="Jane Doe"
                        name="fullName"
                        autoComplete="name"
                        value={state.fullName}
                        onChange={handleChange}
                        prefix={<FaUser aria-hidden="true" />}
                    />
                </Form.Item>
                <Form.Item label="Email Address" htmlFor="register-email" required className="storefront-form__field">
                    <Input
                        id="register-email"
                        size="large"
                        placeholder="name@example.com"
                        name="email"
                        inputMode="email"
                        autoComplete="email"
                        value={state.email}
                        onChange={handleChange}
                        prefix={<FaEnvelope aria-hidden="true" />}
                    />
                </Form.Item>
                <Form.Item label="Password" htmlFor="register-password" required className="storefront-form__field">
                    <Input.Password
                        id="register-password"
                        size="large"
                        placeholder="At least 8 characters"
                        name="password"
                        autoComplete="new-password"
                        value={state.password}
                        onChange={handleChange}
                        prefix={<FaLock aria-hidden="true" />}
                    />
                </Form.Item>
                <Form.Item label="Confirm Password" htmlFor="register-confirm-password" required className="storefront-form__field">
                    <Input.Password
                        id="register-confirm-password"
                        size="large"
                        placeholder="Re-enter your password"
                        name="confirmPassword"
                        autoComplete="new-password"
                        value={state.confirmPassword}
                        onChange={handleChange}
                        prefix={<FaShieldHalved aria-hidden="true" />}
                    />
                </Form.Item>
                <Button
                    size="large"
                    type="primary"
                    htmlType="submit"
                    block
                    loading={isProcessing}
                    icon={!isProcessing && <FaUserPlus aria-hidden="true" />}
                    className="storefront-form__submit"
                >
                    Create Free Account
                </Button>
            </Form>
        </AuthCard>
    )
}

export default Register
