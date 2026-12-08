import { useEffect } from 'react'
import Aos from 'aos'

const Hero = () => {
    useEffect(() => {
        Aos.init({
            duration: 900,
            once: true,
            easing: "ease-in-out"
        })
    }, [])

    return (
        <header className="contact-page__intro" data-aos="fade-up">
            <p className="contact-page__badge">Customer Support</p>
            <h1>Get In Touch</h1>
            <p className="contact-page__subtitle">
                Have a question about an order, a partnership, or a technical issue? Our support team can help.
            </p>
        </header>
    )
}

export default Hero
