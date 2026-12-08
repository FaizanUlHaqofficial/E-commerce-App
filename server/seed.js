const { join } = require("node:path")
const mongoose = require("mongoose")
const { connectDB } = require("./config/db")
const { getRandomId } = require("./config/global")
const Products = require("./models/products")

require("dotenv").config({ path: join(__dirname, ".env"), quiet: true })

const catalog = [
    {
        name: "Wireless Over-Ear Headphones",
        category: "Electronics",
        price: 8999,
        stock: 24,
        description: "Bluetooth headphones with cushioned earcups, an adjustable headband, and on-ear playback controls for commutes and desk work.",
        photoId: "1505740420928-5e560c06d30e",
    },
    {
        name: "13-Inch Everyday Laptop",
        category: "Electronics",
        price: 124999,
        stock: 9,
        description: "A slim silver laptop with 16 GB of memory and a 512 GB SSD for coursework, office apps, and video calls.",
        photoId: "1496181133206-80ce9b88a853",
    },
    {
        name: "Unlocked 128 GB Smartphone",
        category: "Electronics",
        price: 63999,
        stock: 12,
        description: "An unlocked smartphone with an edge-to-edge display and 128 GB of storage for photos, streaming, and everyday apps.",
        photoId: "1511707171634-5f897ff02aa9",
    },
    {
        name: "DSLR Camera with Starter Lens",
        category: "Electronics",
        price: 94999,
        stock: 6,
        description: "An interchangeable-lens DSLR with manual exposure controls and a versatile starter zoom for portraits and travel photography.",
        photoId: "1516035069371-29a1b244cc32",
    },
    {
        name: "Red Mesh Running Sneakers",
        category: "Fashion",
        price: 9499,
        stock: 18,
        description: "Lightweight lace-up sneakers with a breathable red mesh upper, a cushioned midsole, and a grippy rubber outsole.",
        photoId: "1542291026-7eec264c27ff",
    },
    {
        name: "Black Square-Frame Sunglasses",
        category: "Fashion",
        price: 2499,
        stock: 30,
        description: "Classic black sunglasses with a square frame and dark lenses that pair with casual and dressed-up outfits.",
        photoId: "1572635196237-14b3f281503f",
    },
    {
        name: "Navy Everyday Backpack",
        category: "Fashion",
        price: 4299,
        stock: 20,
        description: "A streamlined navy backpack with a front zip pocket, padded shoulder straps, and room for daily essentials.",
        photoId: "1553062407-98eeb64c6a62",
    },
    {
        name: "Washed Denim Jacket",
        category: "Fashion",
        price: 5799,
        stock: 14,
        description: "A mid-wash blue denim jacket with a soft collar and an easy fit for layering over tees and knitwear.",
        photoId: "1543076447-215ad9ba6923",
    },
    {
        name: "Natural Wood Counter Stool",
        category: "Home",
        price: 7299,
        stock: 11,
        description: "A compact wooden stool with a square seat and built-in footrest for kitchen counters, breakfast bars, or studio spaces.",
        photoId: "1503602642458-232111445657",
    },
    {
        name: "Adjustable Metal Task Lamp",
        category: "Home",
        price: 4199,
        stock: 17,
        description: "A matte metal task lamp with a tilting shade to direct light over a book, notebook, or workspace.",
        photoId: "1507473885765-e6ed057f782c",
    },
    {
        name: "White Ceramic Coffee Mug",
        category: "Home",
        price: 1199,
        stock: 36,
        description: "A rounded ceramic mug with a smooth white glaze and a comfortable handle for coffee, tea, or hot chocolate.",
        photoId: "1514228742587-6b1558fcca3d",
    },
    {
        name: "Forest Green Three-Seat Sofa",
        category: "Home",
        price: 78999,
        stock: 5,
        description: "A low-profile sofa with forest green upholstery, removable back cushions, and tapered wooden legs.",
        photoId: "1555041469-a586c61ea9bc",
    },
    {
        name: "Size 7 Indoor and Outdoor Basketball",
        category: "Sports",
        price: 3499,
        stock: 22,
        description: "A full-size orange basketball with a textured rubber cover and deep channels for grip during practice and pickup games.",
        photoId: "1552492626-a714155fb6f3",
    },
    {
        name: "Blue Textured Yoga Mat",
        category: "Sports",
        price: 2699,
        stock: 26,
        description: "A roll-up exercise mat with a textured surface and cushioning for yoga, stretching, and bodyweight training.",
        photoId: "1780589093361-ba2561f20c9b",
    },
    {
        name: "Adjustable Dumbbell Kit",
        category: "Sports",
        price: 6999,
        stock: 10,
        description: "A compact strength-training kit with a knurled handle, removable weight plates, and collars to secure the load.",
        photoId: "1697129392091-d08875930fec",
    },
]

async function seed() {
    try {
        await connectDB()
        await Products.init()

        const products = catalog.map(({ photoId, ...product }) => ({
            ...product,
            id: getRandomId(),
            uid: "catalog-seed",
            status: "active",
            imageURL: `https://images.unsplash.com/photo-${photoId}?auto=format&fit=max&w=900&q=85`,
            imagePublicId: `unsplash:${photoId}`,
        }))

        const { deletedCount, insertedCount } = await mongoose.connection.transaction(async session => {
            const { deletedCount } = await Products.deleteMany({}, { session })
            const inserted = await Products.insertMany(products, { session })
            return { deletedCount, insertedCount: inserted.length }
        })

        console.log(`Seed complete. Removed ${deletedCount} existing products and inserted ${insertedCount} products.`)
    } finally {
        await mongoose.disconnect()
    }
}

seed().catch(error => {
    const message = error.message.replace(/(mongodb(?:\+srv)?:\/\/)[^/\r\n]*@/gi, "$1[redacted]@")
    console.error(`Product seed failed: ${message}`)
    process.exitCode = 1
})
