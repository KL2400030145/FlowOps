package com.flowops.movements;

import com.flowops.inventory.InventoryItem;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
public class StockMovement {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(optional=false) private InventoryItem inventory;
    @Enumerated(EnumType.STRING) @Column(nullable=false) private MovementType type;
    @Column(nullable=false) private int quantity;
    @Column(nullable=false) private int previousQuantity;
    @Column(nullable=false) private int updatedQuantity;
    @Column(length=500) private String reason;
    @Column(nullable=false) private LocalDateTime createdAt = LocalDateTime.now();

    public enum MovementType { IN, OUT, ADJUSTMENT }
    public Long getId() { return id; }
    public InventoryItem getInventory() { return inventory; }
    public void setInventory(InventoryItem inventory) { this.inventory = inventory; }
    public MovementType getType() { return type; }
    public void setType(MovementType type) { this.type = type; }
    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }
    public int getPreviousQuantity() { return previousQuantity; }
    public void setPreviousQuantity(int previousQuantity) { this.previousQuantity = previousQuantity; }
    public int getUpdatedQuantity() { return updatedQuantity; }
    public void setUpdatedQuantity(int updatedQuantity) { this.updatedQuantity = updatedQuantity; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
