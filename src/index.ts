import express from "express"
import cors from "cors"
import helmet from "helmet"
import rateLimit from "express-rate-limit"
import { eventStoreRoutes } from "./routes/eventStore"
import { healthRoutes } from "./routes/health"
import { errorHandler } from "./middleware/errorHandler"

const app = express()
const port = process.env.PORT || 3000

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: "Too many requests from this IP, please try again later.",
})

app.use(helmet())
app.use(cors())
app.use(express.json({ limit: "10mb" }))
//app.use(limiter)

app.use("/health", healthRoutes)
app.use(eventStoreRoutes)

app.use(errorHandler)

app.listen(port, () => {
  console.log(`DCB Event Store HTTP API listening on port ${port}`)
})

export default app
