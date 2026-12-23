// src/lib/tenant.ts
// 🔒 Tenant Context Helpers สำหรับ SaaS Multi-Tenant
import { auth } from '@/auth';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getErrorMessage } from '@/lib/errors';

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

/** ລາຍການສິດ (ກົງກັບ Permission.name ໃນ prisma/seed.ts) */
export const PERMISSIONS = {
  CREATE_PRODUCT: 'CREATE_PRODUCT',
  EDIT_PRODUCT: 'EDIT_PRODUCT',
  DELETE_PRODUCT: 'DELETE_PRODUCT',
  VIEW_SALES: 'VIEW_SALES',
  CREATE_ORDER: 'CREATE_ORDER',
  VOID_ORDER: 'VOID_ORDER',
  MANAGE_USERS: 'MANAGE_USERS',
  MANAGE_CATEGORIES: 'MANAGE_CATEGORIES',
  MANAGE_SHIFTS: 'MANAGE_SHIFTS',
  MANAGE_EXPENSES: 'MANAGE_EXPENSES',
  MANAGE_SETTINGS: 'MANAGE_SETTINGS',
} as const;

export type PermissionName = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

/**
 * ດຶງ tenantId ຈາກ session — throw error ຖ້າບໍ່ມີ
 * ໃຊ້ໃນ API routes ທີ່ບັງຄັບ tenant
 *
 * ໝາຍເຫດ: Super Admin ບໍ່ມີ tenant ໃນຕົວ (tenantId ວ່າງ) ຈຶ່ງໃຊ້ tenant-scoped APIs
 * ໂດຍກົງບໍ່ໄດ້ — ຕ້ອງຜ່ານການເລືອກ tenant ກ່ອນ (ວຽກອະນາຄົດ) ບໍ່ປ່ອຍໃຫ້ query ດ້ວຍ ''
 */
export async function requireTenantId(): Promise<TenantContext> {
  const ctx = await getTenantFromSession();
  if (!ctx) {
    throw new Error('UNAUTHORIZED');
  }
  if (!ctx.tenantId) {
    throw new Error('NO_TENANT');
  }
  return ctx;
}

/**
 * ຕ້ອງມີ tenant + permission ທີ່ກຳນົດ ຈຶ່ງຜ່ານ (Super Admin ໄດ້ທຸກສິດເມື່ອມີ tenant context)
 * ຖ້າຂາດສິດ throw 'FORBIDDEN' — ໃຫ້ catch ໃນ route ແປງເປັນ 403
 */
export async function requirePermission(permission: PermissionName): Promise<TenantContext> {
  const ctx = await requireTenantId();
  if (!hasPermission(ctx, permission)) {
    throw new Error('FORBIDDEN');
  }
  return ctx;
}

/** ສ້າງ slug ຈາກຊື່ຮ້ານ (ໃຊ້ຮ່ວມ register + onboarding — ຕ້ອງເປັນແບບດຽວກັນທຸກຈຸດ) */
export function slugifyStoreName(storeName: string): string {
  return storeName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

/**
 * ກວດວ່າ category ເປັນເຄື່ອງຂອງ tenant ນີ້ແທ້ຫຼືບໍ່
 * ໃຊ້ກັນ cross-tenant FK injection: ຫ້າມສ້າງ/ແກ້ໄຂສິນຄ້າໃຫ້ອ້າງ category ຂອງຮ້ານອື່ນ
 */
export async function categoryBelongsToTenant(
  tenantId: string,
  categoryId: string,
): Promise<boolean> {
  if (!tenantId || !categoryId) return false;
  const category = await prisma.category.findFirst({
    where: { id: categoryId, tenantId },
    select: { id: true },
  });
  return category !== null;
}

/**
 * ກວດວ່າ role ເປັນເຄື່ອງຂອງ tenant ນີ້ແທ້ຫຼືບໍ່
 * ໃຊ້ກັນ cross-tenant role injection ຕອນສ້າງ/ແກ້ໄຂຜູ້ໃຊ້
 */
export async function roleBelongsToTenant(
  tenantId: string,
  roleId: string,
): Promise<boolean> {
  if (!tenantId || !roleId) return false;
  const role = await prisma.role.findFirst({
    where: { id: roleId, tenantId },
    select: { id: true },
  });
  return role !== null;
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

/**
 * ແປງ error ຈາກ requireTenantId/requirePermission ເປັນ response ມາດຕະຖານ
 * ຄືນ null ຖ້າເປັນ error ອື່ນ ເພື່ອໃຫ້ route ຈັດການຕໍ່
 */
export function tenantErrorResponse(error: unknown): NextResponse | null {
  const message = getErrorMessage(error);
  if (message === 'UNAUTHORIZED' || message === 'NO_TENANT') {
    return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 401 });
  }
  if (message === 'FORBIDDEN') {
    return forbiddenResponse();
  }
  return null;
}
