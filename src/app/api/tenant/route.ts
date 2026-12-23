import { NextResponse } from 'next/server';
import { getTenantFromSession } from '@/lib/tenant';

export async function GET() {
  try {
    const tenantInfo = await getTenantFromSession();
    
    if (!tenantInfo) {
      return NextResponse.json({ error: 'Not logged in' }, { status: 401 });
    }

    return NextResponse.json(tenantInfo, { status: 200 });
  } catch (error) {
    console.error('Tenant API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
