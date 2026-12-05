package com.flowops.purchaseorders;

import com.flowops.suppliers.Supplier;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
public class PurchaseOrder {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(optional=false) private Supplier supplier;
    @Column(nullable=false) private LocalDate orderDate = LocalDate.now();
    private LocalDate expectedDeliveryDate;
    @Enumerated(EnumType.STRING) @Column(nullable=false) private Status status = Status.DRAFT;
    @OneToMany(mappedBy="purchaseOrder", cascade=CascadeType.ALL, orphanRemoval=true, fetch=FetchType.EAGER)
    private List<PurchaseOrderItem> items = new ArrayList<>();

    public enum Status { DRAFT, PENDING, ORDERED, RECEIVED, CANCELLED }
    public Long getId() { return id; }
    public Supplier getSupplier() { return supplier; }
    public void setSupplier(Supplier supplier) { this.supplier = supplier; }
    public LocalDate getOrderDate() { return orderDate; }
    public void setOrderDate(LocalDate orderDate) { this.orderDate = orderDate; }
    public LocalDate getExpectedDeliveryDate() { return expectedDeliveryDate; }
    public void setExpectedDeliveryDate(LocalDate expectedDeliveryDate) { this.expectedDeliveryDate = expectedDeliveryDate; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
    public List<PurchaseOrderItem> getItems() { return items; }
    public void setItems(List<PurchaseOrderItem> items) { this.items = items; }
}
