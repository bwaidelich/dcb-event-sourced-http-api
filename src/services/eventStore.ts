import { Pool } from "pg"
import { PostgresEventStore } from "@dcb-es/event-store-postgres"
import {
  Tags as DcbEsTags,
  Query as DcbEsQuery,
  QueryItem as DcbEsQueryItem,
  AppendCondition as DcbEsAppendCondition,
  SequencePosition as DcbEsSequencePosition,
  ReadOptions as DcbEsReadOptions,
  SequencePosition,
  EventEnvelope as DcbEsEventEnvelope,
} from "@dcb-es/event-store"
import { AppendCondition, Event, Query, QueryItem, ReadOptions, SequencedEvent } from "../types/types"

export class EventStoreService {
  private pool: Pool

  constructor() {
    const connectionString = process.env.DATABASE_URL || "postgresql://postgres:mysecretpassword@127.0.0.1:5432/dcb"
    this.pool = new Pool({ connectionString })
    const eventStore = new PostgresEventStore(this.pool)
    eventStore.ensureInstalled()
  }

  #convertAppendCondition(appendCondition: AppendCondition): DcbEsAppendCondition {
    return {
      query: this.#convertQuery(appendCondition.failIfEventsMatch),
      expectedCeiling: DcbEsSequencePosition.create(appendCondition.after ?? 0),
    }
  }

  #convertTags(tags: string[]): DcbEsTags {
    return DcbEsTags.from(tags.map((t: string) => (t.includes("=") ? t : "-=" + t)))
  }

  #convertReadOptions(readOptions: ReadOptions): DcbEsReadOptions {
    let convertedOptions: DcbEsReadOptions = {}
    if (readOptions.from) {
      convertedOptions.fromSequencePosition = SequencePosition.create(readOptions.from)
    }
    if (readOptions.limit) {
      convertedOptions.limit = readOptions.limit
    }
    if (readOptions.backwards) {
      convertedOptions.backwards = readOptions.backwards
    }
    return convertedOptions
  }

  #convertQuery(query: Query): DcbEsQuery {
    if (query.items.length === 0) {
      return DcbEsQuery.all()
    }
    return DcbEsQuery.fromItems(query.items.map((queryItem: QueryItem) => this.#convertQueryItem(queryItem)))
  }

  #convertQueryItem(queryItem: QueryItem): DcbEsQueryItem {
    let convertedQueryItem: DcbEsQueryItem = {}
    if (queryItem.tags) {
      convertedQueryItem.tags = this.#convertTags(queryItem.tags)
    }
    if (queryItem.types) {
      convertedQueryItem.eventTypes = queryItem.types
    }
    return convertedQueryItem
  }

  #convertEventEnvelope(eventEnvelope: DcbEsEventEnvelope): SequencedEvent {
    return {
      position: eventEnvelope.sequencePosition.value,
      type: eventEnvelope.event.type,
      tags: eventEnvelope.event.tags.values.map((t: string) => (t.startsWith("-=") ? t.substring(2) : t)),
      data: JSON.stringify(eventEnvelope.event.data),
    }
  }

  async read(query: Query, options?: ReadOptions): Promise<SequencedEvent[]> {
    const client = await this.pool.connect()
    await client.query("BEGIN transaction")

    try {
      const eventStore = new PostgresEventStore(client)
      const events = []
      const generator = eventStore.read(this.#convertQuery(query), options ? this.#convertReadOptions(options) : undefined)
      for await (const eventEnvelope of generator) {
        events.push(this.#convertEventEnvelope(eventEnvelope))
      }
      await client.query("COMMIT")
      return events
    } catch (error) {
      await client.query("ROLLBACK")
      console.error("Failed to read events:", error)
      throw error
    }
  }

  async append(events: Event[], condition?: AppendCondition): Promise<void> {
    const client = await this.pool.connect()
    await client.query("BEGIN transaction isolation level serializable")

    try {
      const eventStore = new PostgresEventStore(client)
      const convertedEvents = events.map((e: Event) => ({ ...e, tags: this.#convertTags(e.tags), metadata: {} }))

      await eventStore.append(convertedEvents, condition ? this.#convertAppendCondition(condition) : undefined)
      await client.query("COMMIT")
    } catch (error) {
      await client.query("ROLLBACK")
      console.error("Failed to append events:", error)
      throw error
    }
  }
}
