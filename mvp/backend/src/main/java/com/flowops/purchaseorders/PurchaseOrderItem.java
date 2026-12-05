package com.flowops.purchaseorders;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.flowops.inventory.InventoryItem;
import jakarta.persistence.*;

@Entity
public class PurchaseOrderItem {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(optional=false) @JsonIgnore private PurchaseOrder purchaseOrder;
    @ManyToOne(optional=false) private InventoryItem inventory;
    @Column(nullable=false) private int quantity;

    public Long getId() { return id; }
    public PurchaseOrder getPurchaseOrder() { return purchaseOrder; }
    public void setPurchaseOrder(PurchaseOrder purchaseOrder) { this.purchaseOrder = purchaseOrder; }
    public InventoryItem getInventory() { return inventory; }
    public void setInventory(InventoryItem inventory) { this.inventory = inventory; }
    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }
}
