# MVP API

Base URL: `http://localhost:8087/api`

- `GET /health` — service status
- `GET /inventory` — list all inventory
- `GET /inventory?warehouse=Vijayawada` — filter by warehouse
- `POST /inventory` — create item
- `PUT /inventory/{id}` — update item
- `DELETE /inventory/{id}` — delete item
- `POST /simulations/run` — run a basic scenario

Example inventory JSON:
```json
{
  "sku": "SKU-1004",
  "productName": "Wireless Sensor",
  "warehouse": "Vijayawada",
  "quantity": 120,
  "reorderLevel": 30
}
```
