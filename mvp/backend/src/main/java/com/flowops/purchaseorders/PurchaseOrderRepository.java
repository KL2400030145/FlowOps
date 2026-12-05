package com.flowops.purchaseorders;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {
    List<PurchaseOrder> findAllByOrderByOrderDateDesc();
    List<PurchaseOrder> findBySupplierId(Long supplierId);
}
