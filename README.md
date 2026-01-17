# Fincart Orchestrator

This project implements a synchronization engine between a Shopify-like external system and an internal logistics backend. It is built to handle concurrent webhook updates and ensure data consistency.

## System Architecture

The system follows a robust event-driven architecture to handle high-volume updates securely.

### Data Flow

```mermaid
sequenceDiagram
    participant Webhook as External Source
    participant API as Backend API
    participant Queue as Incoming Queue
    participant Worker as Webhook Worker
    participant DB as PostgreSQL
    participant Client as Frontend

    Webhook->>API: POST /webhook
    API->>Queue: Enqueue Job (Ack Immediately)
    API-->>Webhook: 200 OK (Queued)
    
    Queue->>Worker: Process Job
    Worker->>DB: Transaction Start (Pessimistic Lock)
    Worker->>DB: Idempotency Check (Timestamps)
    
    alt Update is Stale
        Worker-->>DB: Rollback/Ignore
    else Update is New
        Worker->>DB: Update Record
        Worker->>Client: Emit WebSocket Event
        DB->>Worker: Commit Transaction
    end
```

## Tech Stack

-   **Backend**: NestJS, TypeORM, PostgreSQL, BullMQ (Redis)
-   **Frontend**: Next.js, React-Window (Virtualization), TailwindCSS
-   **Infrastructure**: Docker, Docker Compose
-   **Testing**: Custom chaos test script for concurrency verification

## Setup Instructions

### Prerequisites
-   Node.js (v18+)
-   Docker Desktop (for containers)

### Installation

### Installation with Docker (Recommended)

1.  Build and run the entire stack:
    ```bash
    docker-compose up --build
    ```

### Manual Installation

1.  Start infrastructure (DB + Redis):
    ```bash
    docker-compose up -d
    ```

2.  Install dependencies:
    ```bash
    cd backend && npm install
    cd ../frontend && npm install
    ```

3.  Run the backend (Port 3001):
    ```bash
    cd backend
    npm run start:dev
    ```

4.  Run the frontend (Port 3000):
    ```bash
    cd frontend
    npm run dev
    ```

## Verification

To verify data consistency under high concurrency, run the chaos test script. This script sends 100 simultaneous requests to the webhook endpoint to ensure the system correctly handles race conditions using pessimistic locking.

```bash
node chaos-test.js
```

### Key Implementation Details
-   **Concurrency Control**: Uses pessimistic write locks within transactions to prevent race conditions during parallel webhook execution.
-   **Idempotency**: Timestamp-based checks ensure out-of-order delivery doesn't corrupt data.
-   **Retries**: Automatic retry logic handles transient database locks or conflicts.
