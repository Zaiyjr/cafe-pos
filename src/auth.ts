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
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.tenantId = user.tenantId;
        token.tenantName = user.tenantName;
        token.tenantSlug = user.tenantSlug;
        token.tenantPlan = user.tenantPlan;
        token.role = user.role;
        token.permissions = user.permissions;
        token.isSuperAdmin = user.isSuperAdmin;
      }
      return token;
    },
    session({ session, token }) {
      if (token.id && session.user) {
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
  },
});
