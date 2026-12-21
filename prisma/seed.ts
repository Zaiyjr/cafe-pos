import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // 1. ສ້າງ Super Admin
  const superAdminPassword = await bcrypt.hash('superadmin123', 10);
  await prisma.user.upsert({
    where: { email: 'super@admin.com' },
    update: {},
    create: {
      email: 'super@admin.com',
      password: superAdminPassword,
      name: 'Super Administrator',
      isSuperAdmin: true,
    },
  });
  console.log('✅ Super Admin seeded: super@admin.com');

  // 2. ສ້າງ Tenant
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'demo-cafe' },
    update: {},
    create: {
      name: 'ຮ້ານກາເຟ Demo',
      slug: 'demo-cafe',
      plan: 'PREMIUM',
    },
  });
  console.log('✅ Demo Tenant seeded:', tenant.name);

  // 3. ສ້າງ Permissions
  const permissionNames = [
    'CREATE_PRODUCT', 'EDIT_PRODUCT', 'DELETE_PRODUCT', 
    'VIEW_SALES', 'CREATE_ORDER', 'VOID_ORDER', 
    'MANAGE_USERS', 'MANAGE_CATEGORIES',
    'MANAGE_SHIFTS', 'MANAGE_EXPENSES', 'MANAGE_SETTINGS'
  ];

  const permissions = [];
  for (const name of permissionNames) {
    const p = await prisma.permission.upsert({
      where: { name },
      update: {},
      create: { name, description: `Permission for ${name}` },
    });
    permissions.push(p);
  }
  console.log('✅ Permissions seeded');

  // 4. ສ້າງ Role ສຳລັບ Tenant
  const ownerRole = await prisma.role.create({
    data: {
      name: 'Owner',
      description: 'ເຈົ້າຂອງຮ້ານ',
      isDefault: true,
      tenantId: tenant.id,
      permissions: {
        create: permissions.map(p => ({
          permission: { connect: { id: p.id } }
        }))
      }
    }
  });
  console.log('✅ Owner Role seeded');

  // 5. ສ້າງ User ສຳລັບ Tenant
  const ownerPassword = await bcrypt.hash('demo123', 10);
  await prisma.user.upsert({
    where: { email: 'owner@demo.com' },
    update: {
      tenantId: tenant.id,
      roleId: ownerRole.id,
    },
    create: {
      email: 'owner@demo.com',
      password: ownerPassword,
      name: 'ເຈົ້າຂອງຮ້ານ Demo',
      tenantId: tenant.id,
      roleId: ownerRole.id,
    },
  });
  console.log('✅ Demo owner seeded: owner@demo.com / demo123');

  // 6. ສ້າງ Categories
  const catHot = await prisma.category.upsert({
    where: { name_tenantId: { name: 'ກາເຟຮ້ອນ', tenantId: tenant.id } },
    update: {},
    create: { name: 'ກາເຟຮ້ອນ', tenantId: tenant.id }
  });
  
  const catCold = await prisma.category.upsert({
    where: { name_tenantId: { name: 'ກາເຟເຢັນ', tenantId: tenant.id } },
    update: {},
    create: { name: 'ກາເຟເຢັນ', tenantId: tenant.id }
  });

  // 7. ສ້າງ Products
  await prisma.product.createMany({
    data: [
      { name: 'ອາເມລິກາໂນ່ຮ້ອນ', price: 15000, categoryId: catHot.id, tenantId: tenant.id },
      { name: 'ລາເຕ້ຮ້ອນ', price: 20000, categoryId: catHot.id, tenantId: tenant.id },
      { name: 'ອາເມລິກາໂນ່ເຢັນ', price: 20000, categoryId: catCold.id, tenantId: tenant.id },
      { name: 'ຄາປູຊິໂນ່ເຢັນ', price: 25000, categoryId: catCold.id, tenantId: tenant.id },
    ]
  });
  console.log('✅ Demo Categories & Products seeded');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
