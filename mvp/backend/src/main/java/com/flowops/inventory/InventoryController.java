package com.flowops.inventory;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import com.flowops.movements.StockMovementRepository;
import com.flowops.suppliers.SupplierProductRepository;
import com.flowops.purchaseorders.PurchaseOrderItemRepository;
import com.flowops.alerts.StockAlertRepository;
import jakarta.persistence.EntityManager;
import org.springframework.transaction.annotation.Transactional;

@RestController
@RequestMapping("/api/inventory")
public class InventoryController {
    private final InventoryRepository repository;
    private final StockMovementRepository movements;
    private final SupplierProductRepository supplierProducts;
    private final PurchaseOrderItemRepository orderItems;
    private final StockAlertRepository alerts;
    private final EntityManager entityManager;
    public InventoryController(InventoryRepository repository, StockMovementRepository movements,
                               SupplierProductRepository supplierProducts, PurchaseOrderItemRepository orderItems,
                               StockAlertRepository alerts, EntityManager entityManager) {
        this.repository = repository; this.movements=movements; this.supplierProducts=supplierProducts; this.orderItems=orderItems; this.alerts=alerts; this.entityManager=entityManager;
    }

    @GetMapping
    public List<InventoryItem> all(@RequestParam(required = false) String warehouse) {
        return warehouse == null || warehouse.isBlank()
                ? repository.findAll() : repository.findByWarehouseIgnoreCase(warehouse);
    }

    @GetMapping("/{id}")
    public InventoryItem get(@PathVariable Long id) {
        return repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Inventory item not found"));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public InventoryItem create(@Valid @RequestBody InventoryItem item) {
        item.setSku(item.getSku().trim());
        if (repository.existsBySkuIgnoreCase(item.getSku()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "SKU already exists");
        return repository.save(item);
    }

    @PutMapping("/{id}")
    public InventoryItem update(@PathVariable Long id, @Valid @RequestBody InventoryItem item) {
        InventoryItem current = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Inventory item not found"));
        if (repository.existsBySkuIgnoreCaseAndIdNot(item.getSku().trim(), id))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "SKU already exists");
        current.setSku(item.getSku());
        current.setProductName(item.getProductName());
        current.setWarehouse(item.getWarehouse());
        current.setQuantity(item.getQuantity());
        current.setReorderLevel(item.getReorderLevel());
        return repository.save(current);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void delete(@PathVariable Long id) {
        if (!repository.existsById(id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Inventory item not found");
        supplierProducts.deleteByInventoryId(id);
        movements.deleteByInventoryId(id);
        orderItems.deleteByInventoryId(id);
        alerts.deleteByInventoryId(id);
        entityManager.flush();
        repository.deleteById(id);
    }
}
