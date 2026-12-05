package com.flowops.movements;

import com.flowops.inventory.InventoryItem;
import com.flowops.inventory.InventoryRepository;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/movements")
public class StockMovementController {
    private final StockMovementRepository movements;
    private final InventoryRepository inventory;

    public StockMovementController(StockMovementRepository movements, InventoryRepository inventory) {
        this.movements = movements; this.inventory = inventory;
    }

    @GetMapping
    public List<StockMovement> all(@RequestParam(required=false) Long inventoryId) {
        return inventoryId == null ? movements.findAllByOrderByCreatedAtDesc()
                : movements.findByInventoryIdOrderByCreatedAtDesc(inventoryId);
    }

    public record MovementRequest(Long inventoryId, StockMovement.MovementType type, int quantity, String reason) {}

    @PostMapping
    @Transactional
    public StockMovement create(@RequestBody MovementRequest request) {
        if (request.inventoryId() == null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Inventory item is required");
        if (request.quantity() <= 0)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity must be greater than zero");
        InventoryItem item = inventory.findById(request.inventoryId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Inventory item not found"));
        int previous = item.getQuantity();
        int updated;
        if (request.type() == StockMovement.MovementType.IN) updated = previous + request.quantity();
        else if (request.type() == StockMovement.MovementType.OUT) updated = previous - request.quantity();
        else updated = request.quantity();
        if (updated < 0)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Stock cannot become negative");
        item.setQuantity(updated);
        inventory.save(item);

        StockMovement movement = new StockMovement();
        movement.setInventory(item);
        movement.setType(request.type());
        movement.setQuantity(request.quantity());
        movement.setPreviousQuantity(previous);
        movement.setUpdatedQuantity(updated);
        movement.setReason(request.reason());
        movement.setCreatedAt(LocalDateTime.now());
        return movements.save(movement);
    }
}
