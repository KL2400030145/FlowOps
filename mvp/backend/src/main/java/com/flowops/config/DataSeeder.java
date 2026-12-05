package com.flowops.config;

import com.flowops.inventory.InventoryItem;
import com.flowops.inventory.InventoryRepository;
import com.flowops.movements.StockMovement;
import com.flowops.movements.StockMovementRepository;
import com.flowops.suppliers.Supplier;
import com.flowops.suppliers.SupplierRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class DataSeeder implements CommandLineRunner {
    private final InventoryRepository inventory;
    private final SupplierRepository suppliers;
    private final StockMovementRepository movements;
    public DataSeeder(InventoryRepository inventory, SupplierRepository suppliers, StockMovementRepository movements) {
        this.inventory=inventory; this.suppliers=suppliers; this.movements=movements;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!inventory.findAll().isEmpty()) return;
        add("SKU-1001","Industrial Sensor","Central Warehouse",420,80,45.50);
        add("SKU-1002","Servo Motor","Central Warehouse",68,75,128.00);
        add("SKU-1003","Safety Valve","North Warehouse",0,40,62.25);
        add("SKU-1004","Wireless Module","East Warehouse",155,50,38.90);
        add("SKU-1005","Control Cable","North Warehouse",34,60,14.75);
        add("SKU-1006","Power Supply","East Warehouse",210,55,88.40);

        Supplier s1=new Supplier(); s1.setName("Apex Components"); s1.setEmail("orders@apex.example"); s1.setPhone("+1 555 0101"); s1.setAddress("125 Industry Way"); s1.setLeadTimeDays(7); suppliers.save(s1);
        Supplier s2=new Supplier(); s2.setName("Northstar Industrial"); s2.setEmail("supply@northstar.example"); s2.setPhone("+1 555 0102"); s2.setAddress("42 Harbor Road"); s2.setLeadTimeDays(12); suppliers.save(s2);
    }

    private void add(String sku,String name,String warehouse,int quantity,int reorder,double cost){
        InventoryItem i=new InventoryItem(); i.setSku(sku); i.setProductName(name); i.setWarehouse(warehouse);
        i.setQuantity(quantity); i.setReorderLevel(reorder); i.setUnitCost(cost); inventory.save(i);
        if(quantity>0){
            StockMovement movement=new StockMovement(); movement.setInventory(i); movement.setType(StockMovement.MovementType.IN);
            movement.setQuantity(quantity); movement.setPreviousQuantity(0); movement.setUpdatedQuantity(quantity);
            movement.setReason("Controlled starter inventory seed");
            movements.save(movement);
        }
    }
}
