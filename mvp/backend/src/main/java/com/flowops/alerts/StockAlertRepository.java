package com.flowops.alerts;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface StockAlertRepository extends JpaRepository<StockAlert, Long> {
    Optional<StockAlert> findByInventoryIdAndAlertType(Long inventoryId, StockAlert.AlertType type);
    void deleteByInventoryId(Long inventoryId);
}
