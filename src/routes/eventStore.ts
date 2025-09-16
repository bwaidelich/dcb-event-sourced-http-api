import { Router, Request, Response, NextFunction } from "express"
import { EventStoreService } from "../services/eventStore"
import { appendEventsSchema, querySchema, readOptionsSchema } from "../types/types"

const eventStoreService = new EventStoreService()

export const eventStoreRoutes = Router()

eventStoreRoutes.post("/append", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validatedBody = appendEventsSchema.parse(req.body)

    const startTime = process.hrtime.bigint()

    let appendConditionFailed = false
    try {
      await eventStoreService.append(validatedBody.events, validatedBody.condition)
    } catch (error: any) {
      if (error.message?.includes("Expected Version fail") || error.message?.includes("appendCondition")) {
        appendConditionFailed = true
        throw error
      }
      throw error
    }

    const endTime = process.hrtime.bigint()
    const durationInMicroseconds = Number(endTime - startTime) / 1000

    res.status(200).json({
      durationInMicroseconds: Math.round(durationInMicroseconds),
      appendConditionFailed,
    })
  } catch (error: any) {
    if (error.message === "Expected Version fail: New events matching appendCondition found." || error.message.includes("could not serialize access due to read/write dependencies among transactions")) {
      res.status(200).json({
        durationInMicroseconds: 0,
        appendConditionFailed: true,
      })
    } else {
      next(error)
    }
  }
})

eventStoreRoutes.get("/read", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query.query ? JSON.parse(req.query.query as string) : {}
    const options = req.query.options ? JSON.parse(req.query.options as string) : undefined

    const validatedQuery = querySchema.parse(query)
    const validatedOptions = options ? readOptionsSchema.parse(options) : undefined

    const events = await eventStoreService.read(validatedQuery, validatedOptions)

    res.json(events)
  } catch (error) {
    next(error)
  }
})
