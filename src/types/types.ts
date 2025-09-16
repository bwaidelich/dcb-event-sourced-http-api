import { z } from "zod"

export const queryItemSchema = z.object({
  tags: z.array(z.string()).optional(),
  types: z.array(z.string()).optional(),
})

export const querySchema = z.object({
  items: z.array(queryItemSchema),
})

export const eventSchema = z.object({
  type: z.string(),
  tags: z.array(z.string()),
  data: z.string(),
})

export const sequencedEventsSchema = eventSchema.extend({
  position: z.number(),
})

export const readOptionsSchema = z.object({
  from: z.number().optional(),
  limit: z.number().optional(),
  backwards: z.boolean().optional(),
})

export const appendConditionSchema = z.object({
  failIfEventsMatch: querySchema,
  after: z.number().optional(),
})

export const appendEventsSchema = z.object({
  events: z.array(eventSchema),
  condition: appendConditionSchema.optional(),
})

export type QueryItem = z.infer<typeof queryItemSchema>
export type Query = z.infer<typeof querySchema>
export type Event = z.infer<typeof eventSchema>
export type SequencedEvent = z.infer<typeof sequencedEventsSchema>
export type ReadOptions = z.infer<typeof readOptionsSchema>
export type AppendCondition = z.infer<typeof appendConditionSchema>
