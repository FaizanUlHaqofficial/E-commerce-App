const { randomUUID } = require("node:crypto")

const getRandomId = () => randomUUID()

module.exports = { getRandomId }
