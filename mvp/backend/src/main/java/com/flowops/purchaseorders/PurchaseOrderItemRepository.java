package com.flowops.purchaseorders;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PurchaseOrderItemRepository extends JpaRepository<PurchaseOrderItem, Long> {
    void deleteByInventoryId(Long inventoryId);
    void deleteByPurchaseOrderId(Long purchaseOrderId);
}
