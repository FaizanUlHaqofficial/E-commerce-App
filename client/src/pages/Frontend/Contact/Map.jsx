import Aos from 'aos'
import { useEffect } from 'react'

const Map = () => {
    useEffect(() => {
        Aos.init({
            duration: 900,
            once: true,
            easing: "ease-in-out"
        })
    }, [])

    return (
        <section className="contact-page__map" aria-labelledby="contact-map-heading" data-aos="fade-up">
            <h2 id="contact-map-heading">Visit Our Operations Center</h2>
            <p>Conveniently situated in DHA Lahore for vendor meetings, customer pickups, and dispatch management.</p>
            <div className="contact-page__map-frame">
                <iframe
                    src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3405.089128545836!2d73.08623897469153!3d31.411670352506036!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3922681d444b32e1%3A0xc3887a0e53e91f7!2sSaylani%20Mass%20IT%20Training%20FSD!5e0!3m2!1sen!2s!4v1784019894480!5m2!1sen!2s"
                    width="100%"
                    height="420"
                    allowFullScreen=""
                    loading="lazy"
                    referrerPolicy="strict-origin-when-cross-origin"
                    title="ApexStore Office Location"
                />
            </div>
        </section>
    )
}

export default Map
