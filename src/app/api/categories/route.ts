import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireTenantId, requirePermission, PERMISSIONS, forbiddenResponse } from '@/lib/tenant';

// GET: ດຶງປະເພດສິນຄ້າທັງໝົດ ຂອງ tenant
export async function GET() {
  try {
    const { tenantId } = await requireTenantId();

    const categories = await prisma.category.findMany({
      where: { tenantId },
      orderBy: { name: 'asc' },
    });
    return NextResponse.json(categories, { status: 200 });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'NO_TENANT') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 401 });
    }
    console.error('❌ GET_CATEGORIES_ERROR:', error);
    return NextResponse.json({ error: 'ບໍ່ສາມາດດຶງຂໍ້ມູນປະເພດສິນຄ້າໄດ້' }, { status: 500 });
  }
}

// POST: ສ້າງປະເພດສິນຄ້າໃໝ່
export async function POST(req: Request) {
  try {
    // ໝວດສິນຄ້າຍັງບໍ່ມີ permission ແຍກຕ່າງຫາກ — ໃຊ້ CREATE_PRODUCT (ຈັດການແຄັດຕາລ໊ອກ)
    const { tenantId } = await requirePermission(PERMISSIONS.CREATE_PRODUCT);
    
    const body = await req.json();
    const { name } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'ກະລຸນາປ້ອນຊື່ປະເພດ' }, { status: 400 });
    }

    const newCategory = await prisma.category.create({
      data: { 
        name: name.trim(),
        tenantId
      },
    });
    
    return NextResponse.json(newCategory, { status: 201 });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'NO_TENANT') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 401 });
    }
    if (error.message === 'FORBIDDEN') {
      return forbiddenResponse();
    }
    console.error('❌ POST_CATEGORY_ERROR:', error);
    return NextResponse.json(
      { error: error.message || 'ເກີດຂໍ້ຜິດພາດໃນການບັນທຶກ' }, 
      { status: 500 }
    );
  }
}