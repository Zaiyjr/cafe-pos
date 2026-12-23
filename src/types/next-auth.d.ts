import 'next-auth';

declare module 'next-auth' {
  interface User {
    id: string;
    tenantId?: string | null;
    tenantName?: string | null;
    tenantSlug?: string | null;
    tenantPlan?: string | null;
    role?: string | null;
    permissions?: string[];
    isSuperAdmin?: boolean;
  }

  interface Session {
    user: {
      id: string;
      email?: string | null;
      name?: string | null;
      image?: string | null;
      tenantId?: string | null;
      tenantName?: string | null;
      tenantSlug?: string | null;
      tenantPlan?: string | null;
      role?: string | null;
      permissions?: string[];
      isSuperAdmin?: boolean;
    };
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?: string;
    tenantId?: string | null;
    tenantName?: string | null;
    tenantSlug?: string | null;
    tenantPlan?: string | null;
    role?: string | null;
    permissions?: string[];
    isSuperAdmin?: boolean;
    /** ເວລາກວດ claims ຈາກ DB ຫຼ້າສຸດ (jwt revalidation) */
    claimsCheckedAt?: number;
  }
}
