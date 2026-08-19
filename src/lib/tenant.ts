// src/lib/tenant.ts
// 🔒 Tenant Context Helpers สำหรับ SaaS Multi-Tenant
import { auth } from '@/auth';
import { NextResponse } from 'next/server';

export interface TenantContext {
  tenantId: string;
  tenantName: string | null;
  tenantSlug: string | null;
  tenantPlan: string | null;
  userId: string;
  role: string | null;
  permissions: string[];
  isSuperAdmin: boolean;
}

/**
 * ດຶງ Tenant context ຈາກ auth session
 * ໃຊ້ໃນ API routes ເພື່ອກວດສອບ tenant isolation
 */
export async function getTenantFromSession(): Promise<TenantContext | null> {
  const session = await auth();
  if (!session?.user) return null;

  return {
    tenantId: session.user.tenantId || '',
    tenantName: session.user.tenantName || null,
    tenantSlug: session.user.tenantSlug || null,
    tenantPlan: session.user.tenantPlan || null,
    userId: session.user.id,
    role: session.user.role || null,
    permissions: session.user.permissions || [],
    isSuperAdmin: session.user.isSuperAdmin || false,
  };
}

/**
 * ດຶງ tenantId ຈາກ session — throw error ຖ້າບໍ່ມີ
 * ໃຊ້ໃນ API routes ທີ່ບັງຄັບ tenant
 */
export async function requireTenantId(): Promise<TenantContext> {
  const ctx = await getTenantFromSession();
  if (!ctx) {
    throw new Error('UNAUTHORIZED');
  }
  // Super Admin ບໍ່ບັງຄັບ tenantId
  if (!ctx.isSuperAdmin && !ctx.tenantId) {
    throw new Error('NO_TENANT');
  }
  return ctx;
}

/**
 * ກວດສອບ permission ຂອງ user
 */
export function hasPermission(ctx: TenantContext, permission: string): boolean {
  if (ctx.isSuperAdmin) return true; // Super Admin ມີສິດທັງໝົດ
  return ctx.permissions.includes(permission);
}

/**
 * Helper: ສ້າງ error response ມາດຕະຖານ
 */
export function unauthorizedResponse(message = 'ບໍ່ມີສິດເຂົ້າເຖິງ') {
  return NextResponse.json({ error: message }, { status: 401 });
}

export function forbiddenResponse(message = 'ບໍ່ມີສິດດຳເນີນການ') {
  return NextResponse.json({ error: message }, { status: 403 });
}
