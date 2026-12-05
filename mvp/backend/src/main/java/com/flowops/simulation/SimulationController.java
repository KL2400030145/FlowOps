
package com.flowops.simulation;

import org.springframework.web.bind.annotation.*;
import com.flowops.movements.StockMovement;
import com.flowops.movements.StockMovementRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/simulations")
public class SimulationController {

    public record Request(Long inventoryId, int delayDays, double demandIncreasePercent) {}

    public record Result(
            Long inventoryId,
            int currentStock,
            int estimatedDailyDemand,
            int stockAfterDelay,
            int estimatedDaysOfCover,
            String riskLevel,
            String explanation,
            boolean illustrativeBaseline,
            int recommendedReorderQuantity,
            String recommendedAction
    ) {}

    private final com.flowops.inventory.InventoryRepository inventory;
    private final StockMovementRepository movements;

    public SimulationController(com.flowops.inventory.InventoryRepository inventory, StockMovementRepository movements) {
        this.inventory = inventory; this.movements = movements;
    }

    @PostMapping("/run")
    public Result run(@RequestBody Request request) {

        var item = inventory.findById(request.inventoryId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Inventory item not found"
                ));

        var history=movements.findByInventoryIdOrderByCreatedAtDesc(request.inventoryId());
        var outbound=history.stream().filter(m->m.getType()==StockMovement.MovementType.OUT).limit(30).toList();
        int dailyDemand;
        boolean illustrative;
        if(outbound.size()>=5){
            long total=outbound.stream().mapToInt(StockMovement::getQuantity).sum();
            dailyDemand=Math.max(1,(int)Math.ceil(total/(double)Math.max(1,outbound.size())));
            illustrative=false;
        } else {
            dailyDemand=Math.max(1,(int)Math.ceil(item.getReorderLevel()/7.0));
            illustrative=true;
        }

        double demandFactor = 1 + Math.max(0, request.demandIncreasePercent()) / 100.0;

        int projectedDemand = (int) Math.ceil(
                dailyDemand * demandFactor * Math.max(0, request.delayDays())
        );

        int remaining = Math.max(0, item.getQuantity() - projectedDemand);

        int cover = (int) Math.floor(
                (double) remaining / Math.max(1, dailyDemand * demandFactor)
        );

        String risk = remaining <= item.getReorderLevel()
                ? "HIGH"
                : cover <= 7 ? "MEDIUM" : "LOW";

        String explanation=illustrative
                ? "Illustrative baseline: insufficient movement history; daily demand is estimated from reorder level."
                : "Estimated from " + outbound.size() + " recent stock-out transaction(s).";
        int recommended=Math.max(0,(int)Math.ceil(dailyDemand*demandFactor*30)-remaining);
        if(recommended==0 && risk.equals("LOW")) recommended=0;
        String action=risk.equals("HIGH")?"Place an expedited purchase order."
                :risk.equals("MEDIUM")?"Review supplier capacity and prepare a reorder."
                :"No immediate reorder action.";

        return new Result(
                item.getId(),
                item.getQuantity(),
                dailyDemand,
                remaining,
                cover,
                risk,
                explanation,
                illustrative,
                recommended,
                action
        );
    }
}