export type DemoRole = 'ADMIN' | 'INVENTORY_MANAGER' | 'PROCUREMENT_STAFF' | 'VIEWER'

export type DemoInventory = {
  id: number
  sku: string
  productName: string
  warehouse: string
  quantity: number
  reorderLevel: number
  unitCost: number
}

export type DemoSupplier = {
  id: number
  name: string
  email: string
  phone: string
  address: string
  leadTimeDays: number
  status: 'ACTIVE' | 'ON_HOLD'
}

export type DemoOrder = {
  id: number
  supplierId: number
  orderDate: string
  expectedDeliveryDate: string
  status: 'DRAFT' | 'PENDING' | 'ORDERED' | 'RECEIVED' | 'CANCELLED'
  items: { inventoryId: number; quantity: number }[]
}

export type DemoNotification = {
  id: number
  title: string
  message: string
  time: string
  read: boolean
  tone: 'warning' | 'info' | 'success'
}

export type DemoData = {
  inventory: DemoInventory[]
  suppliers: DemoSupplier[]
  orders: DemoOrder[]
  notifications: DemoNotification[]
  movements: { id: number; inventoryId: number; type: 'IN' | 'OUT'; quantity: number; date: string }[]
}

export const DEMO_STORAGE_KEY = 'flowops.demoData.v1'
export const DEMO_ROLE_KEY = 'flowops.demoRole'

export function seedDemoData(): DemoData {
  return {
    inventory: [
      { id: 1, sku: 'FLW-CBL-001', productName: 'Copper Ethernet Cable', warehouse: 'Mumbai Central', quantity: 184, reorderLevel: 80, unitCost: 420 },
      { id: 2, sku: 'FLW-MTR-204', productName: 'Industrial Pressure Sensor', warehouse: 'Pune West', quantity: 32, reorderLevel: 40, unitCost: 2850 },
      { id: 3, sku: 'FLW-GLV-018', productName: 'Cut-resistant Work Gloves', warehouse: 'Mumbai Central', quantity: 0, reorderLevel: 60, unitCost: 350 },
      { id: 4, sku: 'FLW-PMP-112', productName: 'Rotary Transfer Pump', warehouse: 'Bengaluru South', quantity: 14, reorderLevel: 20, unitCost: 12400 },
      { id: 5, sku: 'FLW-BRG-330', productName: 'Sealed Bearing Assembly', warehouse: 'Pune West', quantity: 276, reorderLevel: 90, unitCost: 760 },
      { id: 6, sku: 'FLW-LED-045', productName: 'Emergency LED Beacon', warehouse: 'Bengaluru South', quantity: 96, reorderLevel: 35, unitCost: 980 }
    ],
    suppliers: [
      { id: 1, name: 'Apex Industrial Supplies', email: 'ops@apexindustrial.in', phone: '+91 22 4488 1200', address: 'Navi Mumbai, Maharashtra', leadTimeDays: 7, status: 'ACTIVE' },
      { id: 2, name: 'Northridge Components', email: 'orders@northridge.in', phone: '+91 80 4120 6700', address: 'Bengaluru, Karnataka', leadTimeDays: 12, status: 'ACTIVE' },
      { id: 3, name: 'Vega Safety Systems', email: 'supply@vegasafety.co.in', phone: '+91 20 3011 8842', address: 'Pune, Maharashtra', leadTimeDays: 5, status: 'ACTIVE' }
    ],
    orders: [
      { id: 1024, supplierId: 1, orderDate: '2026-12-08', expectedDeliveryDate: '2026-12-15', status: 'ORDERED', items: [{ inventoryId: 2, quantity: 60 }, { inventoryId: 4, quantity: 10 }] },
      { id: 1025, supplierId: 3, orderDate: '2026-12-10', expectedDeliveryDate: '2026-12-14', status: 'PENDING', items: [{ inventoryId: 3, quantity: 120 }] },
      { id: 1026, supplierId: 2, orderDate: '2026-12-04', expectedDeliveryDate: '2026-12-09', status: 'RECEIVED', items: [{ inventoryId: 5, quantity: 100 }] }
    ],
    notifications: [
      { id: 1, title: 'Out-of-stock alert', message: 'FLW-GLV-018 has reached zero available units.', time: '12 min ago', read: false, tone: 'warning' },
      { id: 2, title: 'Purchase order 1024 dispatched', message: 'Apex Industrial Supplies confirmed the shipment.', time: '2 hr ago', read: false, tone: 'info' },
      { id: 3, title: 'Stock received', message: '100 sealed bearing assemblies were received.', time: 'Yesterday', read: true, tone: 'success' }
    ],
    movements: [
      { id: 1, inventoryId: 5, type: 'IN', quantity: 100, date: '2026-12-10' },
      { id: 2, inventoryId: 2, type: 'OUT', quantity: 18, date: '2026-12-09' },
      { id: 3, inventoryId: 1, type: 'IN', quantity: 75, date: '2026-12-07' },
      { id: 4, inventoryId: 3, type: 'OUT', quantity: 40, date: '2026-12-06' }
    ]
  }
}

export function loadDemoData(): DemoData {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY)
    if (raw) return JSON.parse(raw) as DemoData
  } catch {
    // A corrupt or unavailable localStorage value should fall back to the seed.
  }
  const seeded = seedDemoData()
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(seeded))
  return seeded
}

export function saveDemoData(data: DemoData) {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(data))
}

export function resetDemoData(): DemoData {
  const seeded = seedDemoData()
  saveDemoData(seeded)
  return seeded
}
