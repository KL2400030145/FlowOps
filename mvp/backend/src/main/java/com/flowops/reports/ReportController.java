package com.flowops.reports;

import com.flowops.inventory.InventoryItem;
import com.flowops.inventory.InventoryRepository;
import com.flowops.movements.StockMovement;
import com.flowops.movements.StockMovementRepository;
import com.flowops.purchaseorders.PurchaseOrder;
import com.flowops.purchaseorders.PurchaseOrderRepository;
import com.flowops.suppliers.Supplier;
import com.flowops.suppliers.SupplierRepository;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/reports")
public class ReportController {
    private final InventoryRepository inventory;
    private final StockMovementRepository movements;
    private final SupplierRepository suppliers;
    private final PurchaseOrderRepository orders;

    public ReportController(InventoryRepository inventory, StockMovementRepository movements,
                            SupplierRepository suppliers, PurchaseOrderRepository orders) {
        this.inventory=inventory; this.movements=movements; this.suppliers=suppliers; this.orders=orders;
    }

    @GetMapping(value="/inventory/export", produces="text/csv")
    public ResponseEntity<String> inventoryCsv(@RequestParam(required=false) String warehouse,
                                                @RequestParam(required=false) String status) {
        List<InventoryItem> items=inventory.findAll();
        StringBuilder csv=new StringBuilder("SKU,Product Name,Warehouse,Quantity,Reorder Level,Unit Cost,Status\n");
        for(InventoryItem i:items){
            if(warehouse!=null&&!warehouse.isBlank()&&!i.getWarehouse().equalsIgnoreCase(warehouse)) continue;
            String s=i.getQuantity()==0?"OUT_OF_STOCK":i.getQuantity()<=i.getReorderLevel()?"LOW_STOCK":"HEALTHY";
            if(status!=null&&!status.isBlank()&&!s.equalsIgnoreCase(status)) continue;
            csv.append(csv(i.getSku())).append(',').append(csv(i.getProductName())).append(',')
               .append(csv(i.getWarehouse())).append(',').append(i.getQuantity()).append(',')
               .append(i.getReorderLevel()).append(',').append(i.getUnitCost()).append(',').append(s).append('\n');
        }
        return csvResponse("inventory.csv",csv.toString());
    }

    @GetMapping(value="/movements/export", produces="text/csv")
    public ResponseEntity<String> movementCsv(@RequestParam(required=false) String warehouse,
                                              @RequestParam(required=false) String dateFrom,
                                              @RequestParam(required=false) String dateTo) {
        StringBuilder csv=new StringBuilder("Date,SKU,Product,Warehouse,Type,Quantity,Previous,Updated,Reason\n");
        for(StockMovement m:movements.findAllByOrderByCreatedAtDesc()){
            if(warehouse!=null&&!warehouse.isBlank()&&!m.getInventory().getWarehouse().equalsIgnoreCase(warehouse)) continue;
            LocalDate day=m.getCreatedAt().toLocalDate();
            if(dateFrom!=null&&!dateFrom.isBlank()&&day.isBefore(LocalDate.parse(dateFrom))) continue;
            if(dateTo!=null&&!dateTo.isBlank()&&day.isAfter(LocalDate.parse(dateTo))) continue;
            csv.append(m.getCreatedAt()).append(',').append(csv(m.getInventory().getSku())).append(',')
               .append(csv(m.getInventory().getProductName())).append(',').append(csv(m.getInventory().getWarehouse())).append(',')
               .append(m.getType()).append(',').append(m.getQuantity()).append(',').append(m.getPreviousQuantity()).append(',')
               .append(m.getUpdatedQuantity()).append(',').append(csv(m.getReason())).append('\n');
        }
        return csvResponse("stock-movements.csv",csv.toString());
    }

    @GetMapping(value="/suppliers/export", produces="text/csv")
    public ResponseEntity<String> supplierCsv() {
        StringBuilder csv=new StringBuilder("Name,Email,Phone,Address,Lead Time Days\n");
        for(Supplier s:suppliers.findAll()) csv.append(csv(s.getName())).append(',').append(csv(s.getEmail())).append(',')
                .append(csv(s.getPhone())).append(',').append(csv(s.getAddress())).append(',').append(s.getLeadTimeDays()).append('\n');
        return csvResponse("suppliers.csv",csv.toString());
    }

    @GetMapping(value="/purchase-orders/export", produces="text/csv")
    public ResponseEntity<String> orderCsv() {
        StringBuilder csv=new StringBuilder("Order ID,Supplier,Order Date,Expected Date,Status,Lines\n");
        for(PurchaseOrder o:orders.findAll()) csv.append(o.getId()).append(',').append(csv(o.getSupplier().getName())).append(',')
                .append(o.getOrderDate()).append(',').append(o.getExpectedDeliveryDate()).append(',')
                .append(o.getStatus()).append(',').append(o.getItems().size()).append('\n');
        return csvResponse("purchase-orders.csv",csv.toString());
    }

    @GetMapping(value="/low-stock/export", produces="text/csv")
    public ResponseEntity<String> lowStockCsv(@RequestParam(required=false) String warehouse) {
        StringBuilder csv=new StringBuilder("SKU,Product Name,Warehouse,Quantity,Reorder Level,Recommended Reorder\n");
        for(InventoryItem i:inventory.findAll()){
            if(warehouse!=null&&!warehouse.isBlank()&&!i.getWarehouse().equalsIgnoreCase(warehouse)) continue;
            if(i.getQuantity()>i.getReorderLevel()) continue;
            csv.append(csv(i.getSku())).append(',').append(csv(i.getProductName())).append(',').append(csv(i.getWarehouse())).append(',')
               .append(i.getQuantity()).append(',').append(i.getReorderLevel()).append(',').append(Math.max(1,i.getReorderLevel()*2-i.getQuantity())).append('\n');
        }
        return csvResponse("low-stock.csv",csv.toString());
    }

    private String csv(String value) {
        if(value==null) return "";
        String v=value.replace("\"","\"\"");
        return v.contains(",")||v.contains("\"")||v.contains("\n")?"\""+v+"\"":v;
    }
    private ResponseEntity<String> csvResponse(String filename,String body){
        return ResponseEntity.ok().header(HttpHeaders.CONTENT_DISPOSITION,"attachment; filename="+filename)
                .contentType(MediaType.parseMediaType("text/csv")).body(body);
    }
}
