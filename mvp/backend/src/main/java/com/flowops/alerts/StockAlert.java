package com.flowops.alerts;

import com.flowops.inventory.InventoryItem;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(uniqueConstraints=@UniqueConstraint(columnNames={"inventory_id","alert_type"}))
public class StockAlert {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(optional=false) private InventoryItem inventory;
    @Enumerated(EnumType.STRING) @Column(name="alert_type",nullable=false) private AlertType alertType;
    @Enumerated(EnumType.STRING) @Column(nullable=false) private AlertStatus status=AlertStatus.NEW;
    @Column(nullable=false) private int recommendedReorderQuantity;
    @Column(nullable=false) private LocalDateTime createdAt=LocalDateTime.now();
    public enum AlertType { LOW_STOCK, OUT_OF_STOCK }
    public enum AlertStatus { NEW, ACKNOWLEDGED, RESOLVED }
    public Long getId() { return id; }
    public InventoryItem getInventory() { return inventory; }
    public void setInventory(InventoryItem inventory) { this.inventory=inventory; }
    public AlertType getAlertType() { return alertType; }
    public void setAlertType(AlertType alertType) { this.alertType=alertType; }
    public AlertStatus getStatus() { return status; }
    public void setStatus(AlertStatus status) { this.status=status; }
    public int getRecommendedReorderQuantity() { return recommendedReorderQuantity; }
    public void setRecommendedReorderQuantity(int q) { this.recommendedReorderQuantity=q; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
