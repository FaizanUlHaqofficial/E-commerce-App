import FAQs from "./FAQs"
import Hero from "./Hero"
import Map from "./Map"
import "@/scss/storefront-forms.scss"
import "./Contact.scss"

const Contact = () => {
    return (
        <main className="contact-page">
            <div className="storefront-container">
                <Hero />
                <FAQs />
                <Map />
            </div>
        </main>
    )
}

export default Contact
