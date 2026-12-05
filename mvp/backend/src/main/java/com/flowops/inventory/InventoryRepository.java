package com.flowops.inventory;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface InventoryRepository extends JpaRepository<InventoryItem, Long> {
    List<InventoryItem> findByWarehouseIgnoreCase(String warehouse);
    boolean existsBySkuIgnoreCase(String sku);
    boolean existsBySkuIgnoreCaseAndIdNot(String sku, Long id);
    List<InventoryItem> findBySkuContainingIgnoreCaseOrProductNameContainingIgnoreCase(String sku, String productName);
}
