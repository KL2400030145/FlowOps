# Architecture

```text
React + TypeScript dashboard
          |
          | HTTP / JSON
          v
Spring Boot REST API (Java 17)
          |
          v
Spring Data JPA
          |
          v
H2 local database (MVP)

Optional future modules:
- PostgreSQL for persistent shared environments
- Kafka for shipment and inventory event streams
- Python forecasting service for trained demand models
```

## Current MVP boundaries
Inventory CRUD and a basic what-if endpoint are included. The simulation uses an illustrative fixed daily demand, not learned demand. The dashboard displays inventory and runs a selected-item simulation.
