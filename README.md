# FlowOps — Smart Supply Chain & Inventory Management

FlowOps is a complete local supply-chain MVP built with React, TypeScript, Vite, Java 17 and Spring Boot.

## Implemented
- Inventory CRUD, SKU uniqueness, warehouse and stock filtering, sorting and pagination
- Low/out-of-stock alerts with acknowledgement and resolution status
- Stock IN, OUT and adjustment transactions with negative-stock prevention
- Supplier CRUD and supplier-product mapping
- Purchase orders, status workflow and idempotent receive handling
- Backend analytics, historical movement trends and What-if disruption simulation
- Filtered CSV exports for inventory, low stock, movements, suppliers and purchase orders
- Professional responsive React dashboard with loading, empty, error and toast states

## Requirements
- Java 17+
- Maven 3.9+
- Node.js 20+
- npm
- Python 3.10+ (only for the optional forecasting example)
- Docker Desktop (only for the optional Kafka example)

## Run on Windows
1. Open PowerShell in this folder.
2. Run `.\start.bat`.
3. Open the frontend at http://localhost:5175.
4. Backend API: http://localhost:8089/api
5. Health endpoint: http://localhost:8089/api/health

The ports are fixed. The backend CORS origin is http://localhost:5175.

### Backend
```powershell
Set-Location "E:\downloads\FlowOps-Complete-Bundle\FlowOps-Complete-Bundle\mvp\backend"
mvn spring-boot:run
```

### Frontend
```powershell
Set-Location "E:\downloads\FlowOps-Complete-Bundle\FlowOps-Complete-Bundle\mvp\frontend"
npm.cmd install
npm.cmd run dev -- --port 5175
```

## Database and seed behavior
H2 data persists in `mvp/backend/data/flowops.mv.db`. The H2 console is available at
`http://localhost:8089/h2-console` when the backend is running.

The application seeds six inventory records and two suppliers only when the inventory table is empty.
Seeded records are clearly starter data, not real operational records.

## Known limitations
- This MVP has no authentication or role-based authorization.
- Demand estimation uses recent stock OUT transactions; with fewer than five transactions it is explicitly labeled illustrative.
- H2 is intended for local development, not a production multi-user database.
- Supplier lead time is entered directly; supplier-performance history is not integrated.
