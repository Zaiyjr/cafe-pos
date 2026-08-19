import type { NextAuthConfig } from 'next-auth';

export const authConfig = {
  pages: {
    signIn: '/login',
  },
  providers: [],
  callbacks: {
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

      // ຖ້າ login ແລ້ວ ແຕ່ບໍ່ມີ tenantId ແລະ ບໍ່ແມ່ນ SuperAdmin, ໃຫ້ redirect ໄປໜ້າສ້າງ Tenant ຫຼື ແຈ້ງເຕືອນ
      // (ໃນທີ່ນີ້ໃຫ້ເຂົ້າໄປກ່ອນ ແຕ່ API ຕ່າງໆຈະ block ເອງຖ້າບໍ່ມີ tenantId)

      return true;
    },
  },
} satisfies NextAuthConfig;
