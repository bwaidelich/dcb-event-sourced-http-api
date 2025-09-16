# DCB Event Sourced HTTP API

A Node.js HTTP API that provides a REST interface for the `@dcb-es/event-store-postgres` event store with support for parallel writes.

## Features

- REST API for event store operations
- Parallel write support for high throughput scenarios
- Batch processing capabilities
- Input validation with Zod
- Comprehensive error handling
- Health check endpoints
- Rate limiting and security headers
- TypeScript support

## API Endpoints

### Health Checks

- `GET /health` - Basic health check

### Event Store Operations

- `POST /append` - Append events with optional condition
- `GET /read` - Read events with query and options parameters

## Installation

```bash
npm install
```

## Configuration

Copy the example environment file and configure your settings:

```bash
cp .env.example .env
```

Configure the following environment variables:

- `DATABASE_URL`: PostgreSQL connection string
- `PORT`: Server port (default: 3000)
- `NODE_ENV`: Environment mode (development/production)
- `RATE_LIMIT_WINDOW_MS`: Rate limiting window in milliseconds (optional)
- `RATE_LIMIT_MAX_REQUESTS`: Maximum requests per window (optional)

## Development

```bash
npm run dev
```

## Production

```bash
npm run build
npm start
```

## Testing and Quality

```bash
# Run tests
npm test

# Lint code
npm run lint

# Type checking
npm run typecheck
```

## API Examples

### Append Events to Stream

```bash
curl -X POST http://localhost:3000/append \
  -H "Content-Type: application/json" \
  -d '{
    "events": [
      {
        "type": "UserCreated",
        "tags": ["user-123", "stream:user"],
        "data": "{\"userId\":\"123\",\"email\":\"user@example.com\"}"
      }
    ],
    "condition": {
      "failIfEventsMatch": {
        "items": [
          {
            "tags": ["user-123"]
          }
        ]
      },
      "after": 0
    }
  }'
```

The append endpoint returns a response with timing information:

```json
{
  "durationInMicroseconds": 1250,
  "appendConditionFailed": false
}
```

### Parallel Writes

Multiple processes can call the `/append` endpoint concurrently - the HTTP server naturally handles parallel requests:

```bash
# Process 1
curl -X POST http://localhost:3000/append \
  -H "Content-Type: application/json" \
  -d '{
    "events": [
      {
        "type": "UserCreated",
        "tags": ["user-123"],
        "data": "{\"userId\":\"123\",\"email\":\"user@example.com\"}"
      }
    ],
    "condition": {
      "failIfEventsMatch": {
        "items": [{"tags": ["user-123"]}]
      },
      "after": 0
    }
  }' &

# Process 2 (running concurrently)
curl -X POST http://localhost:3000/append \
  -H "Content-Type: application/json" \
  -d '{
    "events": [
      {
        "type": "UserCreated",
        "tags": ["user-456"],
        "data": "{\"userId\":\"456\",\"email\":\"another@example.com\"}"
      }
    ],
    "condition": {
      "failIfEventsMatch": {
        "items": [{"tags": ["user-456"]}]
      },
      "after": 0
    }
  }' &
```

### Read Events with Query Parameters

```bash
# Query with specific stream using tags
curl -G "http://localhost:3000/read" \
  --data-urlencode 'query={"items":[{"tags":["user-123"]}]}' \
  --data-urlencode 'options={"limit":100,"backwards":false}'
```

Or read all events:

```bash
curl -G "http://localhost:3000/read" \
  --data-urlencode 'query={"items":[]}' \
  --data-urlencode 'options={"limit":100}'
```

## Error Handling

The API provides comprehensive error handling with structured error responses:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation Error",
    "details": [...],
    "timestamp": "2023-09-16T10:30:00.000Z",
    "path": "/events/append"
  }
}
```

## License

MIT
