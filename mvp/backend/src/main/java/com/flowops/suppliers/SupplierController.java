package com.flowops.suppliers;

import com.flowops.inventory.InventoryItem;
import com.flowops.inventory.InventoryRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;
import com.flowops.purchaseorders.PurchaseOrderRepository;
import com.flowops.purchaseorders.PurchaseOrderItemRepository;

@RestController
@RequestMapping("/api/suppliers")
public class SupplierController {
    private final SupplierRepository suppliers;
    private final SupplierProductRepository mapping;
    private final InventoryRepository inventory;
    private final PurchaseOrderRepository orders;
    private final PurchaseOrderItemRepository orderItems;

    public SupplierController(SupplierRepository suppliers, SupplierProductRepository mapping, InventoryRepository inventory,
                              PurchaseOrderRepository orders, PurchaseOrderItemRepository orderItems) {
        this.suppliers = suppliers; this.mapping = mapping; this.inventory = inventory;
        this.orders=orders; this.orderItems=orderItems;
    }

    @GetMapping
    public List<Supplier> all(@RequestParam(required=false) String search) {
        if (search == null || search.isBlank()) return suppliers.findAll();
        return suppliers.findByNameContainingIgnoreCaseOrEmailContainingIgnoreCase(search, search);
    }

    @GetMapping("/{id}")
    public Map<String,Object> details(@PathVariable Long id) {
        Supplier supplier = get(id);
        Map<String,Object> result = new LinkedHashMap<>();
        result.put("supplier", supplier);
        result.put("products", mapping.findBySupplierId(id));
        return result;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Supplier create(@Valid @RequestBody Supplier supplier) {
        if (suppliers.existsByNameIgnoreCase(supplier.getName().trim()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Supplier name already exists");
        supplier.setName(supplier.getName().trim());
        return suppliers.save(supplier);
    }

    @PutMapping("/{id}")
    public Supplier update(@PathVariable Long id, @Valid @RequestBody Supplier supplier) {
        Supplier current = get(id);
        current.setName(supplier.getName().trim());
        current.setEmail(supplier.getEmail().trim());
        current.setPhone(supplier.getPhone().trim());
        current.setAddress(supplier.getAddress().trim());
        current.setLeadTimeDays(supplier.getLeadTimeDays());
        return suppliers.save(current);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void delete(@PathVariable Long id) {
        get(id);
        mapping.findBySupplierId(id).forEach(mapping::delete);
        for (com.flowops.purchaseorders.PurchaseOrder order : orders.findBySupplierId(id)) {
            orderItems.deleteByPurchaseOrderId(order.getId());
        }
        for (com.flowops.purchaseorders.PurchaseOrder order : orders.findBySupplierId(id)) {
            orders.delete(order);
        }
        suppliers.deleteById(id);
    }

    @PutMapping("/{id}/products")
    @Transactional
    public List<SupplierProduct> setProducts(@PathVariable Long id, @RequestBody List<Long> inventoryIds) {
        Supplier supplier = get(id);
        mapping.findBySupplierId(id).forEach(mapping::delete);
        List<SupplierProduct> result = new ArrayList<>();
        for (Long inventoryId : inventoryIds) {
            InventoryItem item = inventory.findById(inventoryId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Inventory item not found"));
            SupplierProduct sp = new SupplierProduct();
            sp.setSupplier(supplier); sp.setInventory(item);
            result.add(mapping.save(sp));
        }
        return result;
    }

    private Supplier get(Long id) {
        return suppliers.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Supplier not found"));
    }
}
