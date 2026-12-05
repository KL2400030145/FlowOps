package com.flowops.purchaseorders;

import com.flowops.inventory.InventoryItem;
import com.flowops.inventory.InventoryRepository;
import com.flowops.movements.StockMovement;
import com.flowops.movements.StockMovementRepository;
import com.flowops.suppliers.Supplier;
import com.flowops.suppliers.SupplierRepository;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/purchase-orders")
public class PurchaseOrderController {
    private final PurchaseOrderRepository orders;
    private final SupplierRepository suppliers;
    private final InventoryRepository inventory;
    private final StockMovementRepository movements;

    public PurchaseOrderController(PurchaseOrderRepository orders, SupplierRepository suppliers,
                                   InventoryRepository inventory, StockMovementRepository movements) {
        this.orders=orders; this.suppliers=suppliers; this.inventory=inventory; this.movements=movements;
    }

    public record Line(Long inventoryId, int quantity) {}
    public record OrderRequest(Long supplierId, LocalDate orderDate, LocalDate expectedDeliveryDate,
                               PurchaseOrder.Status status, List<Line> items) {}

    @GetMapping
    public List<PurchaseOrder> all() { return orders.findAllByOrderByOrderDateDesc(); }

    @GetMapping("/{id}")
    public PurchaseOrder get(@PathVariable Long id) { return find(id); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PurchaseOrder create(@RequestBody OrderRequest request) {
        if (request.items()==null || request.items().isEmpty())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "At least one product is required");
        Supplier supplier=suppliers.findById(request.supplierId()).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Supplier not found"));
        PurchaseOrder order=new PurchaseOrder();
        order.setSupplier(supplier);
        order.setOrderDate(request.orderDate()==null ? LocalDate.now() : request.orderDate());
        order.setExpectedDeliveryDate(request.expectedDeliveryDate());
        order.setStatus(request.status()==null ? PurchaseOrder.Status.DRAFT : request.status());
        return saveLines(order, request.items());
    }

    @PutMapping("/{id}")
    public PurchaseOrder update(@PathVariable Long id, @RequestBody OrderRequest request) {
        PurchaseOrder order=find(id);
        if (order.getStatus()==PurchaseOrder.Status.RECEIVED)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Received orders cannot be edited");
        if (request.supplierId()!=null) order.setSupplier(suppliers.findById(request.supplierId()).orElseThrow());
        if (request.orderDate()!=null) order.setOrderDate(request.orderDate());
        order.setExpectedDeliveryDate(request.expectedDeliveryDate());
        if (request.status()!=null) order.setStatus(request.status());
        if (request.items()!=null) {
            order.getItems().clear();
            saveLines(order, request.items());
        }
        return orders.save(order);
    }

    @PatchMapping("/{id}/status")
    @Transactional
    public PurchaseOrder status(@PathVariable Long id, @RequestParam PurchaseOrder.Status status) {
        PurchaseOrder order=find(id);
        if (status==PurchaseOrder.Status.RECEIVED) return receive(order);
        order.setStatus(status);
        return orders.save(order);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) { orders.delete(find(id)); }

    @Transactional
    private PurchaseOrder receive(PurchaseOrder order) {
        if (order.getStatus()==PurchaseOrder.Status.RECEIVED) return order;
        for (PurchaseOrderItem line : order.getItems()) {
            if (line.getQuantity()<=0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Line quantity must be positive");
            InventoryItem item=line.getInventory();
            int previous=item.getQuantity();
            item.setQuantity(previous+line.getQuantity());
            inventory.save(item);
            StockMovement movement=new StockMovement();
            movement.setInventory(item); movement.setType(StockMovement.MovementType.IN);
            movement.setQuantity(line.getQuantity()); movement.setPreviousQuantity(previous);
            movement.setUpdatedQuantity(item.getQuantity());
            movement.setReason("Purchase order #" + order.getId() + " received");
            movement.setCreatedAt(LocalDateTime.now());
            movements.save(movement);
        }
        order.setStatus(PurchaseOrder.Status.RECEIVED);
        return orders.save(order);
    }

    private PurchaseOrder saveLines(PurchaseOrder order, List<Line> lines) {
        for (Line line : lines) {
            if (line.quantity()<=0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Line quantity must be positive");
            InventoryItem item=inventory.findById(line.inventoryId()).orElseThrow(() ->
                    new ResponseStatusException(HttpStatus.NOT_FOUND, "Inventory item not found"));
            PurchaseOrderItem poItem=new PurchaseOrderItem();
            poItem.setPurchaseOrder(order); poItem.setInventory(item); poItem.setQuantity(line.quantity());
            order.getItems().add(poItem);
        }
        return orders.save(order);
    }

    private PurchaseOrder find(Long id) {
        return orders.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Purchase order not found"));
    }
}
