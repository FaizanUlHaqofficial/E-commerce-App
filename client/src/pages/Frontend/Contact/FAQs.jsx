import { useEffect, useState } from 'react'
import { Form, Input, Button, message } from 'antd'
import { FaLocationDot, FaPhone, FaEnvelope, FaComments, FaPaperPlane } from "react-icons/fa6"
import Aos from 'aos'
import axios from 'axios'
import { API_URL } from '@/config/api'
import { isEmail } from '@/utils/validation'

const FAQs = () => {
    const [form] = Form.useForm()
    const [isSending, setIsSending] = useState(false)
    useEffect(() => {
        Aos.init({
            duration: 900,
            once: true,
            easing: "ease-in-out"
        })
    }, [])

    const handleSend = async (values) => {
        if (isSending) return
        setIsSending(true)
        try {
            const { data } = await axios.post(`${API_URL}/contact`, values)
            message.success(data.message)
            form.resetFields()
        } catch (error) {
            message.error(error.response?.data?.message || 'Could not send your message. Please try again.')
        } finally {
            setIsSending(false)
        }
    }

    return (
        <div className="contact-page__grid">
            <section className="contact-page__info" aria-labelledby="contact-info-heading" data-aos="fade-up">
                <h2 id="contact-info-heading">Contact Information</h2>
                <address>
                    <ul className="contact-page__details" role="list">
                        <li>
                            <span className="contact-page__icon"><FaPhone aria-hidden="true" /></span>
                            <div>
                                <span className="contact-page__detail-label">Phone</span>
                                <a href="tel:+923000000000">+92 300 000 0000</a>
                            </div>
                        </li>
                        <li>
                            <span className="contact-page__icon"><FaEnvelope aria-hidden="true" /></span>
                            <div>
                                <span className="contact-page__detail-label">Email</span>
                                <a href="mailto:support@apexstore.pk">support@apexstore.pk</a>
                            </div>
                        </li>
                        <li>
                            <span className="contact-page__icon"><FaLocationDot aria-hidden="true" /></span>
                            <div>
                                <span className="contact-page__detail-label">Location</span>
                                <span>Plot 14, DHA Phase 6, Lahore, Pakistan</span>
                            </div>
                        </li>
                    </ul>
                </address>

                <div className="contact-page__hours">
                    <h3>Operating Hours</h3>
                    <dl>
                        <div><dt>Monday – Saturday</dt><dd>9:00 AM – 9:00 PM</dd></div>
                        <div><dt>Sunday</dt><dd>10:00 AM – 6:00 PM</dd></div>
                        <div><dt>Public Holidays</dt><dd>12:00 PM – 5:00 PM</dd></div>
                    </dl>
                </div>

                <Button className="contact-page__live-chat" icon={<FaComments aria-hidden="true" />} href="mailto:support@apexstore.pk">
                    Email Support
                </Button>
            </section>

            <section className="contact-page__form-card" aria-labelledby="contact-form-heading" data-aos="fade-up">
                <h2 id="contact-form-heading">Send Us a Message</h2>
                <p>Tell us how we can help.</p>

                <Form name="contact" form={form} onFinish={handleSend} layout="vertical" className="storefront-form contact-page__form">
                    <Form.Item name="fullName" label="Full Name" htmlFor="contact-name" rules={[{ required: true, whitespace: true, min: 3, max: 100, message: 'Enter your full name' }]} className="storefront-form__field">
                        <Input id="contact-name" type="text" placeholder="Your full name" size="large" autoComplete="name" />
                    </Form.Item>
                    <Form.Item name="phone" label="Phone Number" htmlFor="contact-phone" rules={[{ required: true, message: 'Enter your phone number' }, { pattern: /^(?:[+().\s-]*\d){7,15}[().\s-]*$/, message: 'Enter a valid phone number' }]} className="storefront-form__field">
                        <Input id="contact-phone" type="text" placeholder="03XX - XXXXXXX" size="large" inputMode="tel" autoComplete="tel" />
                    </Form.Item>
                    <Form.Item name="email" label="Email Address" htmlFor="contact-email" rules={[{
                        required: true,
                        validator: (_, value) => isEmail(value) ? Promise.resolve() : Promise.reject(new Error('Enter a valid email address')),
                    }]} className="storefront-form__field contact-page__full-field">
                        <Input id="contact-email" type="email" placeholder="name@example.com" size="large" autoComplete="email" />
                    </Form.Item>
                    <Form.Item name="subject" label="Subject" htmlFor="contact-subject" rules={[{ required: true, whitespace: true, max: 160, message: 'Enter a subject up to 160 characters' }]} className="storefront-form__field contact-page__full-field">
                        <Input id="contact-subject" type="text" placeholder="Order query, return, product question" size="large" />
                    </Form.Item>
                    <Form.Item name="message" label="Message Content" htmlFor="contact-message" rules={[{ required: true, whitespace: true, max: 5000, message: 'Enter a message up to 5000 characters' }]} className="storefront-form__field contact-page__full-field">
                        <Input.TextArea id="contact-message" rows={5} placeholder="Describe your inquiry in detail..." />
                    </Form.Item>
                    <Button
                        type="primary"
                        size="large"
                        htmlType="submit"
                        loading={isSending}
                        className="storefront-form__submit contact-page__full-field"
                        icon={<FaPaperPlane aria-hidden="true" />}
                    >
                        Send Message
                    </Button>
                </Form>
            </section>
        </div>
    )
}

export default FAQs
