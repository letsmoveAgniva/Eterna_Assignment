# Limit Order Engine

## Live Demo

Deployed URL: (Add your deployment URL here)

## Order Type

Chosen: Limit Order (executes when target price is reached)

Rationale: Limit orders demonstrate price monitoring and conditional execution logic. They allow traders to specify exact price targets rather than accepting current market rates.

Extension to other types:
- Market Orders: Remove target price check and execute immediately at best available price.
- Sniper Orders: Add token launch monitoring that triggers orders when new pairs are detected.

## Architecture

- API Server: Fastify with WebSocket support
- DEX Price Checker: Mock Jupiter and Orca quote fetching
- Task Processor: In-memory task queue with concurrency (10 tasks) and retry logic (3 attempts)
- Storage: File-based database (orders-db.json) that can be swapped with PostgreSQL
- Status Updates: Real-time WebSocket streaming

## Setup

Install dependencies:
```
npm install
```

Start server:
```
npm run start
```

Run tests:
```
npm test
```

## API

POST /api/orders/execute - Submit a limit order

Request:
```json
{
  "fromToken": "SOL",
  "toToken": "USDC",
  "quantity": 10,
  "targetPrice": 100
}
```

Response:
```json
{
  "orderId": "uuid",
  "statusEndpoint": "/api/orders/execute?orderId=uuid"
}
```

WebSocket: ws://localhost:3001/api/orders/execute?orderId={orderId}

Status progression:
queued -> price_check -> tx_creation -> broadcasting -> success/error

## Testing

Run tests:
```
npm test
```

Use demo client:
```
node demo.js
```

## Features

- Limit order execution with price targeting
- Price comparison between Jupiter and Orca
- WebSocket status updates (6 states)
- Concurrent task processing
- Retry logic with exponential backoff
- File-based order storage

## Design Notes

Task Processor: Uses in-memory queue to avoid external dependencies. Can be replaced with message queue for distributed processing.

Mock DEX: Simulates real DEX behavior with delays and price variance. Production version would integrate actual Jupiter/Orca APIs.

File Storage: Simple persistence for development. Replace with PostgreSQL by implementing the same insert/findById/getAll interface.

## Project Structure

```
lib/
├── index.ts
├── dex/priceChecker.ts
├── processor/taskProcessor.ts
├── storage/database.ts
├── websocket/connectionManager.ts
├── types/order.types.ts
├── helpers/utils.ts
└── __tests__/
```

## Tech Stack

Node.js, TypeScript, Fastify, WebSocket, Jest
