package com.flowops.suppliers;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.flowops.inventory.InventoryItem;
import jakarta.persistence.*;

@Entity
@Table(uniqueConstraints=@UniqueConstraint(columnNames={"supplier_id","inventory_id"}))
public class SupplierProduct {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(optional=false) @JoinColumn(name="supplier_id") @JsonIgnore
    private Supplier supplier;
    @ManyToOne(optional=false) @JoinColumn(name="inventory_id")
    private InventoryItem inventory;

    public Long getId() { return id; }
    public Supplier getSupplier() { return supplier; }
    public void setSupplier(Supplier supplier) { this.supplier = supplier; }
    public InventoryItem getInventory() { return inventory; }
    public void setInventory(InventoryItem inventory) { this.inventory = inventory; }
}
