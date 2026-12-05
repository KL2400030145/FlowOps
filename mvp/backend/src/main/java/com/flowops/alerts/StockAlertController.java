package com.flowops.alerts;

import com.flowops.inventory.InventoryItem;
import com.flowops.inventory.InventoryRepository;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;

@RestController
@RequestMapping("/api/alerts")
public class StockAlertController {
    private final InventoryRepository inventory;
    private final StockAlertRepository alerts;
    public StockAlertController(InventoryRepository inventory, StockAlertRepository alerts) { this.inventory=inventory; this.alerts=alerts; }

    @GetMapping
    @Transactional
    public List<StockAlert> all() {
        for (InventoryItem item: inventory.findAll()) {
            StockAlert.AlertType desired = item.getQuantity()==0 ? StockAlert.AlertType.OUT_OF_STOCK
                    : item.getQuantity()<=item.getReorderLevel() ? StockAlert.AlertType.LOW_STOCK : null;
            for (StockAlert.AlertType type: StockAlert.AlertType.values()) {
                Optional<StockAlert> existing=alerts.findByInventoryIdAndAlertType(item.getId(), type);
                if (desired==type) {
                    if (existing.isEmpty()) {
                        StockAlert alert=new StockAlert();
                        alert.setInventory(item); alert.setAlertType(type);
                        alert.setRecommendedReorderQuantity(Math.max(1,item.getReorderLevel()*2-item.getQuantity()));
                        alerts.save(alert);
                    } else {
                        existing.get().setRecommendedReorderQuantity(Math.max(1,item.getReorderLevel()*2-item.getQuantity()));
                        if (existing.get().getStatus()==StockAlert.AlertStatus.RESOLVED) existing.get().setStatus(StockAlert.AlertStatus.NEW);
                        alerts.save(existing.get());
                    }
                } else if (existing.isPresent() && existing.get().getStatus()!=StockAlert.AlertStatus.RESOLVED) {
                    existing.get().setStatus(StockAlert.AlertStatus.RESOLVED);
                    alerts.save(existing.get());
                }
            }
        }
        return alerts.findAll();
    }

    @PatchMapping("/{id}/status")
    public StockAlert status(@PathVariable Long id, @RequestParam StockAlert.AlertStatus status) {
        StockAlert alert=alerts.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,"Alert not found"));
        alert.setStatus(status); return alerts.save(alert);
    }
}
