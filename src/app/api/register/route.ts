import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { slugifyStoreName } from '@/lib/tenant';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { storeName, email, password, ownerName } = body;
    // normalize ອີເມວໃຫ້ກົງກັບຕອນ login (authorize ໃຊ້ lowercase) — ກັນ duplicate/ບັນຊີໃຊ້ງານບໍ່ໄດ້ຖ້າໃຊ້ຕົວພິມໃຫຍ່
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!storeName || !normalizedEmail || !password || !ownerName) {
      return NextResponse.json({ error: 'ກະລຸນາປ້ອນຂໍ້ມູນໃຫ້ຄົບຖ້ວນ' }, { status: 400 });
    }

    if (String(password).length < 6) {
      return NextResponse.json({ error: 'ລະຫັດຜ່ານຕ້ອງມີຢ່າງໜ້ອຍ 6 ຕົວອັກສອນ' }, { status: 400 });
    }

    // 1. ກວດສອບວ່າ email ນີ້ຖືກໃຊ້ແລ້ວຫຼືຍັງ
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return NextResponse.json({ error: 'ອີເມວນີ້ຖືກໃຊ້ງານແລ້ວ' }, { status: 400 });
    }

    // 2. ສ້າງ Slug ຈາກຊື່ຮ້ານ (helper ກາງ — ກົງກັບ onboarding)
    let slug = slugifyStoreName(String(storeName));
    if (!slug) slug = 'store-' + Math.random().toString(36).substring(2, 7);
    
    // Check if slug exists
    const existingSlug = await prisma.tenant.findUnique({ where: { slug } });
    if (existingSlug) {
      slug = slug + '-' + Math.random().toString(36).substring(2, 5);
    }

    // 3. Hash Password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4. ສ້າງ Tenant, Role, Permissions, ແລະ User ໃນ Transaction
    const result = await prisma.$transaction(async (tx) => {
      // 4.1 Create Tenant
      const tenant = await tx.tenant.create({
        data: {
          name: storeName,
          slug,
          plan: 'FREE',
        },
      });

      // 4.2 Get all permissions
      const allPermissions = await tx.permission.findMany();

      // 4.3 Create Default Owner Role for this tenant
      const ownerRole = await tx.role.create({
        data: {
          name: 'Owner',
          description: 'ເຈົ້າຂອງຮ້ານ',
          isDefault: true,
          tenantId: tenant.id,
          permissions: {
            create: allPermissions.map(p => ({
              permission: { connect: { id: p.id } }
            }))
          }
        }
      });

      // 4.4 Create User
      const user = await tx.user.create({
        data: {
          name: ownerName,
          email: normalizedEmail,
          password: hashedPassword,
          tenantId: tenant.id,
          roleId: ownerRole.id,
        }
      });

      return { tenant, user };
    });

    return NextResponse.json({ 
      success: true, 
      message: 'ລົງທະບຽນສຳເລັດແລ້ວ',
      tenantId: result.tenant.id
    }, { status: 201 });

  } catch (error: any) {
    console.error('REGISTER_ERROR:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດໃນການລົງທະບຽນ' }, { status: 500 });
  }
}
