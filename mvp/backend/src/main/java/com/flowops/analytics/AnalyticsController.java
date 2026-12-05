package com.flowops.analytics;

import com.flowops.inventory.InventoryItem;
import com.flowops.inventory.InventoryRepository;
import com.flowops.movements.StockMovement;
import com.flowops.movements.StockMovementRepository;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {
    private final InventoryRepository inventory;
    private final StockMovementRepository movements;
    public AnalyticsController(InventoryRepository inventory, StockMovementRepository movements) { this.inventory=inventory; this.movements=movements; }

    @GetMapping
    public Map<String,Object> dashboard() {
        List<InventoryItem> items=inventory.findAll();
        int totalUnits=items.stream().mapToInt(InventoryItem::getQuantity).sum();
        int low=0,out=0;
        double value=0;
        Map<String,Integer> warehouses=new LinkedHashMap<>();
        for(InventoryItem i:items){
            if(i.getQuantity()==0) out++; else if(i.getQuantity()<=i.getReorderLevel()) low++;
            value+=i.getQuantity()*i.getUnitCost();
            warehouses.merge(i.getWarehouse(),i.getQuantity(),Integer::sum);
        }
        List<Map<String,Object>> top=items.stream()
                .sorted(Comparator.comparingInt(InventoryItem::getQuantity).reversed()).limit(5).map(i->{
                    Map<String,Object> m=new LinkedHashMap<>(); m.put("sku",i.getSku()); m.put("name",i.getProductName()); m.put("quantity",i.getQuantity()); return m;
                }).toList();
        Map<String,Integer> trend=new LinkedHashMap<>();
        for(LocalDate d=LocalDate.now().minusDays(13);!d.isAfter(LocalDate.now());d=d.plusDays(1)) trend.put(d.toString(),0);
        for(StockMovement m:movements.findAll()){
            String day=m.getCreatedAt().toLocalDate().toString();
            if(trend.containsKey(day)) trend.put(day,trend.get(day)+(m.getType()==StockMovement.MovementType.OUT?-m.getQuantity():m.getType()==StockMovement.MovementType.IN?m.getQuantity():0));
        }
        Map<String,Object> result=new LinkedHashMap<>();
        result.put("totalSkus",items.size()); result.put("totalUnits",totalUnits);
        result.put("totalWarehouses",warehouses.size()); result.put("lowStock",low); result.put("outOfStock",out); result.put("inventoryValue",value);
        result.put("warehouseDistribution",warehouses); result.put("topProducts",top);
        result.put("stockStatus",Map.of("healthy",items.size()-low-out,"low",low,"out",out));
        result.put("movementTrend",trend);
        return result;
    }
}
