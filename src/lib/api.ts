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

export const queryKeys = {
  products: ['products'] as const,
  categories: ['categories'] as const,
  stats: (params: { period: string; historyPeriod: string; selectedDate?: string; selectedMonth?: string }) =>
    ['stats', params.period, params.historyPeriod, params.selectedDate ?? '', params.selectedMonth ?? ''] as const,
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
