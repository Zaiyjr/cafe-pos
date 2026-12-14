import type { Prisma } from '@prisma/client';

/** select ຜູ້ໃຊ້ຂອງ tenant — ບໍ່ເອົາ password hash ອອກ API ໂດຍເດັດຂາດ */
export const tenantUserSelect = {
  id: true,
  name: true,
  email: true,
  roleId: true,
  isSuperAdmin: true,
  createdAt: true,
  role: { select: { id: true, name: true, isDefault: true } },
} satisfies Prisma.UserSelect;

export type TenantUserRecord = Prisma.UserGetPayload<{ select: typeof tenantUserSelect }>;

/** ແປງ Date ເປັນ ISO ເພື່ອໃຫ້ client types ກົງກັບ JSON (ຄື orders/products serializers) */
export function serializeTenantUser(user: TenantUserRecord) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    roleId: user.roleId,
    role: user.role,
    isSuperAdmin: user.isSuperAdmin,
    createdAt: user.createdAt.toISOString(),
  };
}
