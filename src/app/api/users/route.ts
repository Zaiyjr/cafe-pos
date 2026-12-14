import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { requirePermission, PERMISSIONS, roleBelongsToTenant, tenantErrorResponse } from '@/lib/tenant';
import { serializeTenantUser, tenantUserSelect } from '@/lib/users';

// GET: ລາຍການຜູ້ໃຊ້ຂອງ tenant (ຕ້ອງມີ MANAGE_USERS)
export async function GET() {
  try {
    const { tenantId } = await requirePermission(PERMISSIONS.MANAGE_USERS);

    const users = await prisma.user.findMany({
      where: { tenantId },
      select: tenantUserSelect,
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json(users.map(serializeTenantUser), { status: 200 });
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    console.error('GET_USERS_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດດຶງລາຍການຜູ້ໃຊ້ໄດ້' }, { status: 500 });
  }
}

// POST: ເພີ່ມຜູ້ใช้ໃໝ່ໃຫ້ຮ້ານ
export async function POST(req: Request) {
  try {
    const { tenantId } = await requirePermission(PERMISSIONS.MANAGE_USERS);

    const body = await req.json();
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const roleId = typeof body?.roleId === 'string' ? body.roleId : '';

    if (!name || !email || !password || !roleId) {
      return NextResponse.json({ error: 'ກະລຸນາປ້ອນຂໍ້ມູນໃຫ້ຄົບຖ້ວນ' }, { status: 400 });
    }
    if (!email.includes('@')) {
      return NextResponse.json({ error: 'ຮູບແບບອີເມວບໍ່ຖືກຕ້ອງ' }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: 'ລະຫັດຜ່ານຕ້ອງມີຢ່າງໜ້ອຍ 6 ຕົວອັກສອນ' }, { status: 400 });
    }
    if (!(await roleBelongsToTenant(tenantId, roleId))) {
      return NextResponse.json({ error: 'ບົດບາດບໍ່ຖືກຕ້ອງຂອງຮ້ານນີ້' }, { status: 400 });
    }

    const existingUser = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existingUser) {
      return NextResponse.json({ error: 'ອີເມວນີ້ຖືກໃຊ້ງານແລ້ວ' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await prisma.user.create({
      data: { name, email, password: hashedPassword, roleId, tenantId },
      select: tenantUserSelect,
    });

    return NextResponse.json(serializeTenantUser(newUser), { status: 201 });
  } catch (error) {
    const denied = tenantErrorResponse(error);
    if (denied) return denied;
    // ແຂ່ງກັນສ້າງອີເມວດຽວກັນພ້ອມກັນ — ຈັບ unique constraint ເປັນ 400 ແທນ 500
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json({ error: 'ອີເມວນີ້ຖືກໃຊ້ງານແລ້ວ' }, { status: 400 });
    }
    console.error('CREATE_USER_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດເພີ່ມຜູ້ໃຊ້ໄດ້' }, { status: 500 });
  }
}
