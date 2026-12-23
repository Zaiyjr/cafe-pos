import type { NextAuthConfig } from 'next-auth';

export const authConfig = {
  trustHost: true,
  pages: {
    signIn: '/login',
  },
  providers: [],
  callbacks: {
    // session callback ໄວ້ໃນ config ກາງເພື່ອໃຫ້ middleware (edge) ເຫັນ
    // tenantId/permissions/isSuperAdmin ເທົ່າກັບ session ຝັ່ງ server
    session({ session, token }) {
      if (session?.user) {
        session.user.id = token.id as string;
        session.user.tenantId = token.tenantId as string | null | undefined;
        session.user.tenantName = token.tenantName as string | null | undefined;
        session.user.tenantSlug = token.tenantSlug as string | null | undefined;
        session.user.tenantPlan = token.tenantPlan as string | null | undefined;
        session.user.role = token.role as string | null | undefined;
        session.user.permissions = (token.permissions as string[]) || [];
        session.user.isSuperAdmin = token.isSuperAdmin as boolean | undefined;
      }
      return session;
    },
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const { pathname } = nextUrl;

      // Allow API auth routes
      if (pathname.startsWith('/api/auth')) return true;

      // Allow public registration page and API
      if (pathname === '/register' || pathname === '/api/register') return true;

      if (pathname === '/login') {
        if (isLoggedIn) {
          return Response.redirect(new URL('/', nextUrl));
        }
        return true;
      }

      // ປ້ອງກັນບໍ່ໃຫ້ຄົນທີ່ບໍ່ໄດ້ login ເຂົ້າເຖິງໜ້າອື່ນໆ
      if (!isLoggedIn) return false;

      const isSuperAdmin = !!auth.user?.isSuperAdmin;
      const hasTenant = !!auth.user?.tenantId;

      // Onboarding (Google user ໃໝ່ທີ່ຍັງບໍ່ມີຮ້ານ): ເຂົ້າໄດ້ສະເພາະຕອນຍັງບໍ່ມີ tenant
      if (!hasTenant && !isSuperAdmin) {
        if (pathname === '/onboarding') return true;
        if (
          pathname.startsWith('/admin') ||
          pathname === '/pos' ||
          pathname.startsWith('/super-admin')
        ) {
          return Response.redirect(new URL('/onboarding', nextUrl));
        }
      }

      // ມີ tenant ແລ້ວບໍ່ຕ້ອງ onboarding ອີກ
      if (pathname === '/onboarding' && (hasTenant || isSuperAdmin)) {
        return Response.redirect(new URL(isSuperAdmin && !hasTenant ? '/super-admin' : '/', nextUrl));
      }

      // /super-admin: Super Admin ເທົ່ານັ້ນ (Route อื่น redirect '/' แทนหน้า login)
      if (pathname.startsWith('/super-admin') && !isSuperAdmin) {
        return Response.redirect(new URL('/', nextUrl));
      }

      // Admin/POS ໃຊ້ tenant context ບັງຄັບ — ບໍ່ມີ tenant ເຂົ້າໂດຍກົງບໍ່ໄດ້
      // (ລວມທັງ Super Admin ທີ່ບໍ່ມີ tenant ໃນຕົວ)
      if ((pathname.startsWith('/admin') || pathname === '/pos') && !hasTenant) {
        return Response.redirect(new URL('/', nextUrl));
      }

      return true;
    },
  },
} satisfies NextAuthConfig;
