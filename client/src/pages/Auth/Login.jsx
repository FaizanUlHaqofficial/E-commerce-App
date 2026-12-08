import { useEffect, useState } from "react"
import { Form, Input, Button, message } from "antd"
import { Link } from "react-router-dom"
import { useAuth } from "@/context/AuthContext"
import { FaEnvelope, FaLock, FaArrowRightToBracket } from "react-icons/fa6"
import axios from "axios"
import { API_URL } from "@/config/api"
import Aos from "aos"
import AuthCard from "@/components/AuthCard/AuthCard"
import { isEmail, passwordError } from "@/utils/validation"
import "@/scss/storefront-forms.scss"

const initialState = { email: "", password: "" }

const Login = () => {
  useEffect(() => {
    Aos.init({
      duration: 800,
      once: true,
      easing: "ease-in-out"
    })
  }, [])

  const [isProcessing, setIsProcessing] = useState(false)
  const [state, setState] = useState(initialState)
  const { readProfile } = useAuth()

  const handleChange = e => setState(s => ({ ...s, [e.target.name]: e.target.value }))
  const handleSubmit = () => {
    if (isProcessing) return
    const { email, password } = state
    if (!isEmail(email)) return message.error("Enter a valid email address")
    const problem = passwordError(password)
    if (problem) return message.error(problem)

    const userData = { email: email.trim().toLowerCase(), password }
    setIsProcessing(true)

    axios.post(`${API_URL}/auth/login`, userData)
      .then((res) => {
        const { status, data } = res
        if (status === 201) {
          localStorage.setItem("token", data.token)
          message.success(data.message)
          readProfile(data.token)
        }
      })
      .catch((error) => {
        if (error.response) {
          const { data } = error.response
          message.error(data?.message || "Failed to login")
        } else {
          message.error("Something went wrong while login")
        }
      })
      .finally(() => {
        setIsProcessing(false)
      })
  }

  return (
    <AuthCard
      title="Welcome Back"
      subtitle="Sign in to manage your orders and account."
      footer={<>Don't have an account? <Link to="/auth/register">Register</Link></>}
    >
      <Form layout="vertical" className="storefront-form" onFinish={handleSubmit}>
        <Form.Item label="Email Address" htmlFor="login-email" required className="storefront-form__field">
          <Input
            id="login-email"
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
        <Form.Item label="Password" htmlFor="login-password" required className="storefront-form__field">
          <Input.Password
            id="login-password"
            size="large"
            placeholder="Enter your password"
            name="password"
            autoComplete="current-password"
            value={state.password}
            onChange={handleChange}
            prefix={<FaLock aria-hidden="true" />}
          />
        </Form.Item>
        <Link to="/auth/forgot-password" className="auth-page__forgot-link">Forgot password?</Link>
        <Button
          size="large"
          type="primary"
          htmlType="submit"
          block
          loading={isProcessing}
          icon={!isProcessing && <FaArrowRightToBracket aria-hidden="true" />}
          className="storefront-form__submit"
        >
          Sign In
        </Button>
      </Form>
    </AuthCard>
  )
}

export default Login
