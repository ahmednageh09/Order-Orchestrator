# System Design: The Atomic Order Orchestrator

This document outlines the architecture for the bidirectional synchronization engine between Shopify and Fincart.

## Architecture Schema

```mermaid
graph TD
    subgraph External
        Shopify[Shopify Platform]
        Client[Client Dashboard (Next.js)]
    end

    subgraph Fincart_Backend [Fincart Backend (NestJS)]
        Controller[Orders Controller]
        Queue[BullMQ: incoming-webhooks]
        Worker[Webhook Worker]
        Service[Orders Service]
        Events[Event Emitter]
        Socket[WebSocket Gateway]
        OutQueue[BullMQ: shopify-updates]
        OutWorker[Shopify Outbound Worker]
    end

    subgraph Data_Layer
        DB[(PostgreSQL)]
    end

    %% Ingestion Flow
    Shopify -- Webhook (Order/Update) --> Controller
    Controller -- 1. Enqueue Job --> Queue
    Queue -- 2. Process Job --> Worker
    Worker -- 3. Transaction/Lock --> DB
    Worker -- 4. Emit Event --> Events

    %% Frontend Flow
    Events -- 5. Push Update --> Socket
    Socket -- 6. Real-time Update --> Client
    Client -- Manual Edit --> Controller

    %% Outbound Flow
    Service -- Enqueue Update --> OutQueue
    OutQueue -- Rate Limiting --> OutWorker
    OutWorker -- REST API --> Shopify
```

## Key Mechanisms

### 1. Idempotent Webhook Handler (The "Source of Truth")
- **Flow**: Webhooks are not processed synchronously. They are pushed to a Redis-backed queue (`incoming-webhooks`) immediately.
- **Worker Logic**:
    - Uses **Pessimistic Locking** (`lock: { mode: 'pessimistic_write' }`) on the Order row to serialize concurrent updates for the same order.
    - Checks `shopifyUpdatedAt` timestamp. If the incoming payload is older than the stored version, it is **discarded** (ignored).
    - Transaction commits only if the update is applied.

### 2. Rate-Limit Management
- **Outbound**: All updates to Shopify (e.g., status changes) are pushed to `shopify-updates` queue.
- **Limiter**: The worker is configured with `limiter: { max: 2, duration: 1000 }` to strictly adhere to Shopify's leaky bucket limits.

### 3. Frontend Conflict Resolution
- **Optimistic UI with Conflict Detection**:
    - Users can edit orders.
    - If a background update arrives via WebSocket while the user is editing, the UI detects the divergence (comparing open form state vs incoming socket data).
    - A "Merge Conflict" warning is displayed, allowing the user to choose between their changes or the remote update.
- **Performance**:
    - Virtualized List (`react-window`) ensures 60fps scrolling even with thousands of orders.
