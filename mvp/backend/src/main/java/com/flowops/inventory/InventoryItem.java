package com.flowops.inventory;

import jakarta.persistence.*;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

@Entity
public class InventoryItem {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(unique=true)
    @NotBlank private String sku;
    @NotBlank private String productName;
    @NotBlank private String warehouse;
    @Min(0) private int quantity;
    @Min(0) private int reorderLevel;
    @Column(nullable=true)
    @Min(0) private Double unitCost = 0.0;

    public InventoryItem() {}
    public InventoryItem(String sku, String productName, String warehouse, int quantity, int reorderLevel) {
        this.sku = sku; this.productName = productName; this.warehouse = warehouse;
        this.quantity = quantity; this.reorderLevel = reorderLevel;
    }
    public double getUnitCost() { return unitCost == null ? 0.0 : unitCost; }
    public void setUnitCost(double unitCost) { this.unitCost = unitCost; }
    public Long getId() { return id; }
    public String getSku() { return sku; }
    public void setSku(String sku) { this.sku = sku; }
    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }
    public String getWarehouse() { return warehouse; }
    public void setWarehouse(String warehouse) { this.warehouse = warehouse; }
    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }
    public int getReorderLevel() { return reorderLevel; }
    public void setReorderLevel(int reorderLevel) { this.reorderLevel = reorderLevel; }
}
