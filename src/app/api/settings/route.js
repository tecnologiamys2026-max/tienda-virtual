import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureBaseDataSeeded } from '@/lib/seed';

export async function GET() {
  try {
    await ensureBaseDataSeeded();
    const settings = await prisma.setting.findMany();
    const config = settings.reduce((acc, s) => {
      acc[s.key] = s.value;
      return acc;
    }, {});
    return NextResponse.json(config);
  } catch (error) {
    return NextResponse.json({ error: 'Error al obtener configuración' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    for (const [key, value] of Object.entries(body)) {
      await prisma.setting.upsert({
        where: { key },
        update: { value: String(value ?? '') },
        create: { key, value: String(value ?? '') },
      });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Error al guardar configuración' }, { status: 500 });
  }
}
