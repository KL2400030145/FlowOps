import type { DemoRole } from './demoData'

export type DemoPage = 'Dashboard' | 'Inventory' | 'Suppliers' | 'Purchase Orders' | 'Analytics' | 'Notifications' | 'Profile' | 'Settings' | 'User Administration'

const permissions: Record<DemoRole, DemoPage[]> = {
  ADMIN: ['Dashboard', 'Inventory', 'Suppliers', 'Purchase Orders', 'Analytics', 'Notifications', 'Profile', 'Settings', 'User Administration'],
  INVENTORY_MANAGER: ['Dashboard', 'Inventory', 'Analytics', 'Notifications', 'Profile', 'Settings'],
  PROCUREMENT_STAFF: ['Dashboard', 'Suppliers', 'Purchase Orders', 'Analytics', 'Notifications', 'Profile', 'Settings'],
  VIEWER: ['Dashboard', 'Inventory', 'Suppliers', 'Purchase Orders', 'Analytics', 'Notifications', 'Profile', 'Settings']
}

export function canAccessPage(role: DemoRole, page: DemoPage) {
  return permissions[role].includes(page)
}

export function canWrite(role: DemoRole, area: 'inventory' | 'suppliers' | 'procurement' | 'admin') {
  if (area === 'inventory') return role === 'ADMIN' || role === 'INVENTORY_MANAGER'
  if (area === 'suppliers' || area === 'procurement') return role === 'ADMIN' || role === 'PROCUREMENT_STAFF'
  return role === 'ADMIN'
}

export function allowedPages(role: DemoRole) {
  return permissions[role]
}
