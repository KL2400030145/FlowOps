package com.flowops.movements;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;

public interface StockMovementRepository extends JpaRepository<StockMovement, Long> {
    List<StockMovement> findAllByOrderByCreatedAtDesc();
    List<StockMovement> findByInventoryIdOrderByCreatedAtDesc(Long inventoryId);
    List<StockMovement> findByCreatedAtBetweenOrderByCreatedAtDesc(LocalDateTime start, LocalDateTime end);
    void deleteByInventoryId(Long inventoryId);
}
