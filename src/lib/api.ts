// API client กลาง + types ที่ใช้ร่วมกัน (เลิก fetch กระจัดกระจายตาม hook)
export interface Product {
  id: string;
  name: string;
  price: number;
  description: string | null;
  image: string | null;
  categoryId: string;
  category: { id: string; name: string } | null;
}

export interface Category {
  id: string;
  name: string;
}

export type OrderStatus = 'PENDING' | 'COMPLETED' | 'CANCELLED';
export type PaymentMethod = 'CASH' | 'TRANSFER';

export interface OrderItemSummary {
  id: string;
  quantity: number;
  price: number;
  /** snapshot ຊື່ສິນຄ້າຕອນຂາຍ — ຍັງອ່ານໄດ້ເຖິງຈະລຶບສິນຄ້າ */
  productName: string;
  product: { id: string; name: string } | null;
}

export interface OrderListItem {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: string;
  totalAmount: number;
  discount: number;
  finalAmount: number;
  cashReceived: number | null;
  changeAmount: number | null;
  createdAt: string;
  voidedAt: string | null;
  voidReason: string | null;
  user: { id: string; name: string } | null;
  voidedBy: { id: string; name: string } | null;
  items: OrderItemSummary[];
}

export interface OrderItemDetail extends OrderItemSummary {
  createdAt: string;
  product: {
    id: string;
    name: string;
    price: number;
    category: { id: string; name: string } | null;
  } | null;
}

export interface OrderDetail extends Omit<OrderListItem, 'items'> {
  updatedAt: string;
  items: OrderItemDetail[];
}

export interface OrdersPage {
  data: OrderListItem[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
}

export interface OrderFilters {
  page: number;
  pageSize: number;
  status?: OrderStatus;
  paymentMethod?: PaymentMethod;
  q?: string;
  from?: string;
  to?: string;
}

export interface TenantUser {
  id: string;
  name: string;
  email: string;
  roleId: string | null;
  role: { id: string; name: string; isDefault: boolean } | null;
  isSuperAdmin: boolean;
  createdAt: string;
}

export interface TenantRole {
  id: string;
  name: string;
  description: string | null;
  isDefault: boolean;
  permissions: string[];
  userCount?: number;
}

export interface PermissionItem {
  id: string;
  name: string;
  description: string | null;
}

export const queryKeys = {
  products: ['products'] as const,
  categories: ['categories'] as const,
  users: ['users'] as const,
  roles: ['roles'] as const,
  permissions: ['permissions'] as const,
  stats: (params: {
    period: string;
    historyPeriod: string;
    selectedDate?: string;
    selectedMonth?: string;
    selectedFrom?: string;
    selectedTo?: string;
    historyPage?: number;
    selectedYear?: string;
    historyYear?: string;
  }) =>
    [
      'stats',
      params.period,
      params.historyPeriod,
      params.selectedDate ?? '',
      params.selectedMonth ?? '',
      params.selectedFrom ?? '',
      params.selectedTo ?? '',
      params.historyPage ?? 1,
      params.selectedYear ?? '',
      params.historyYear ?? '',
    ] as const,
  orders: (filters: OrderFilters) => ['orders', filters] as const,
  order: (id: string) => ['orders', 'detail', id] as const,
};

async function parseError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (data && typeof data.error === 'string') return data.error;
  } catch {
    // response ไม่ใช่ JSON — ใช้ข้อความมาตรฐานด้านล่าง
  }
  return 'HTTP ' + res.status;
}

export async function fetchJson<T>(input: string, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  if (!res.ok) throw new Error(await parseError(res));
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

function jsonInit(method: string, body?: unknown): RequestInit {
  return {
    method: method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  };
}

export const api = {
  get: <T>(url: string) => fetchJson<T>(url),
  post: <T>(url: string, body?: unknown) => fetchJson<T>(url, jsonInit('POST', body)),
  put: <T>(url: string, body?: unknown) => fetchJson<T>(url, jsonInit('PUT', body)),
  del: <T>(url: string) => fetchJson<T>(url, jsonInit('DELETE')),
};
