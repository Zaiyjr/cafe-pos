import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { authConfig } from '@/auth.config';

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  session: { strategy: 'jwt' },
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const email = String(credentials.email).toLowerCase().trim();
        const user = await prisma.user.findUnique({ 
          where: { email },
          include: {
            tenant: true,
            role: {
              include: {
                permissions: {
                  include: {
                    permission: true
                  }
                }
              }
            }
          }
        });
        
        if (!user) return null;

        const valid = await bcrypt.compare(
          String(credentials.password),
          user.password
        );
        if (!valid) return null;

        // Tenant ທີ່ປິດໃຊ້ງານ (isActive=false) login ບໍ່ໄດ້ — Super Admin (ບໍ່ມີ tenant) ຜ່ານ
        if (user.tenantId && (!user.tenant || !user.tenant.isActive)) return null;

        const permissions = user.role?.permissions.map(rp => rp.permission.name) || [];

        return { 
          id: user.id, 
          email: user.email, 
          name: user.name,
          tenantId: user.tenantId,
          tenantName: user.tenant?.name,
          tenantSlug: user.tenant?.slug,
          tenantPlan: user.tenant?.plan,
          role: user.role?.name,
          permissions: permissions,
          isSuperAdmin: user.isSuperAdmin,
        };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    // session callback ໃຊ້ຮ່ວມຈາກ authConfig (middleware เห็น claims เดียวกัน)
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.tenantId = user.tenantId;
        token.tenantName = user.tenantName;
        token.tenantSlug = user.tenantSlug;
        token.tenantPlan = user.tenantPlan;
        token.role = user.role;
        token.permissions = user.permissions;
        token.isSuperAdmin = user.isSuperAdmin;
        token.claimsCheckedAt = Date.now();
        return token;
      }

      // Revalidate claims ຈາກ DB ເປັນຊ່ວງ (60s) ເພື່ອໃຫ້ການປິດ tenant / ຖອນສິດ /
      // ຍ້າຍ tenant ມີຜົນໂດຍບໍ່ຕ້ອງລໍຖ້າ re-login ຫຼື token ໝົດອາຍຸ
      const lastCheckedAt = typeof token.claimsCheckedAt === 'number' ? token.claimsCheckedAt : 0;
      if (token.id && Date.now() - lastCheckedAt > 60_000) {
        token.claimsCheckedAt = Date.now();
        const dbUser = await prisma.user.findUnique({
          where: { id: String(token.id) },
          include: {
            tenant: true,
            role: { include: { permissions: { include: { permission: true } } } },
          },
        });
        if (!dbUser || (dbUser.tenantId && (!dbUser.tenant || !dbUser.tenant.isActive))) {
          // ບັນຊີຖືກລຶບ ຫຼື tenant ຖືກປິດໃຊ້ງານ → ລຶບ claims ທັງໝົດ (API ຈະຕີກັບ 401)
          token.id = undefined;
          token.tenantId = null;
          token.tenantName = null;
          token.tenantSlug = null;
          token.tenantPlan = null;
          token.role = null;
          token.permissions = [];
          token.isSuperAdmin = false;
        } else {
          token.tenantId = dbUser.tenantId;
          token.tenantName = dbUser.tenant?.name;
          token.tenantSlug = dbUser.tenant?.slug;
          token.tenantPlan = dbUser.tenant?.plan;
          token.role = dbUser.role?.name;
          token.permissions = dbUser.role?.permissions.map((rp) => rp.permission.name) || [];
          token.isSuperAdmin = dbUser.isSuperAdmin;
        }
      }
      return token;
    },
  },
});
