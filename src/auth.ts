import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import { PrismaAdapter } from '@auth/prisma-adapter';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { authConfig } from '@/auth.config';

export const { handlers, auth, signIn, signOut } = NextAuth(() => {
  const googleProvider =
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? [
          Google({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            // Google ยืนยัน email ให้แล้ว จึง link เข้าบัญชีเดิม (tenant เดิม) ได้เมื่ออีเมลตรงกัน
            allowDangerousEmailAccountLinking: true,
          }),
        ]
      : [];

  return {
  ...authConfig,
  secret: process.env.AUTH_SECRET,
  adapter: PrismaAdapter(prisma),
  session: { strategy: 'jwt' },
  providers: [
    ...googleProvider,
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

        // บัญชี Google-only ไม่มีรหัสผ่าน — login แบบฟอร์มใช้ไม่ได้
        if (!user.password) return null;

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
    async signIn({ user, account, profile }) {
      if (account?.provider !== 'google') return true;

      // Google ที่ไม่ยืนยันอีเมล (email_verified=false) ไม่อนุญาต
      const googleProfile = profile as { email_verified?: boolean } | undefined;
      if (googleProfile && googleProfile.email_verified === false) return false;

      const email = user.email?.trim().toLowerCase();
      if (!email) return false;

      const existing = await prisma.user.findUnique({
        where: { email },
        include: { tenant: true },
      });

      // Tenant ปิดใช้งานแล้วห้ามเข้า (ทั้งรายเก่าและรายที่ link ใหม่)
      if (existing?.tenantId && (!existing.tenant || !existing.tenant.isActive)) return false;

      // ยังไม่มีร้านและไม่ใช่ super-admin → ไป onboarding ตั้งชื่อร้านก่อน
      if (!existing?.tenantId && !existing?.isSuperAdmin) return '/onboarding';

      return true;
    },
    // session callback ໃຊ້ຮ່ວມຈາກ authConfig (middleware เห็น claims เดียวกัน)
    async jwt({ token, user, trigger }) {
      if (user) {
        token.id = user.id;
        token.tenantId = user.tenantId;
        token.tenantName = user.tenantName;
        token.tenantSlug = user.tenantSlug;
        token.tenantPlan = user.tenantPlan;
        token.role = user.role;
        token.permissions = user.permissions;
        token.isSuperAdmin = user.isSuperAdmin;
        // Google user จาก adapter ยังไม่มี tenant claims — บังคับโหลดจาก DB ในรอบ revalidate
        token.claimsCheckedAt = user.tenantId ? Date.now() : 0;
        if (user.tenantId) return token;
      }

      // Revalidate claims ຈາກ DB ເປັນຊ່ວງ (60s) ເພື່ອໃຫ້ການປິດ tenant / ຖອນສິດ /
      // ຍ້າຍ tenant ມີຜົນໂດຍບໍ່ຕ້ອງລໍຖ້າ re-login ຫຼື token ໝົດອາຍຸ
      const lastCheckedAt = typeof token.claimsCheckedAt === 'number' ? token.claimsCheckedAt : 0;
      if (token.id && (trigger === 'update' || Date.now() - lastCheckedAt > 60_000)) {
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
  };
});
