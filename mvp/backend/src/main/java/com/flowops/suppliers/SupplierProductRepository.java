package com.flowops.suppliers;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SupplierProductRepository extends JpaRepository<SupplierProduct, Long> {
    List<SupplierProduct> findBySupplierId(Long supplierId);
    List<SupplierProduct> findByInventoryId(Long inventoryId);
    boolean existsBySupplierIdAndInventoryId(Long supplierId, Long inventoryId);
    void deleteBySupplierIdAndInventoryId(Long supplierId, Long inventoryId);
    void deleteByInventoryId(Long inventoryId);
}
