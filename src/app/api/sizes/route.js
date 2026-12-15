import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureBaseDataSeeded } from '@/lib/seed';

function formatMeasurementName(raw, type) {
  const trimmed = String(raw || '').trim();
  if (type === 'TAMANO') return trimmed; // Ej: "100 ml", "50 ml"
  return trimmed.toUpperCase(); // Ej: "S", "M", "XL"
}

export async function GET() {
  try {
    await ensureBaseDataSeeded();
    const sizes = await prisma.size.findMany({
      orderBy: [{ type: 'asc' }, { id: 'asc' }],
    });
    return NextResponse.json(sizes);
  } catch (error) {
    return NextResponse.json({ error: 'Error al obtener medidas' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { name, type = 'TALLA' } = await request.json();
    const normalizedType = type === 'TAMANO' ? 'TAMANO' : 'TALLA';
    const formatted = formatMeasurementName(name, normalizedType);
    if (!formatted) {
      return NextResponse.json({ error: 'El nombre de la medida es obligatorio' }, { status: 400 });
    }

    const existing = await prisma.size.findUnique({ where: { name: formatted } });
    if (existing) {
      return NextResponse.json({ error: 'Esta medida ya existe' }, { status: 400 });
    }

    const created = await prisma.size.create({
      data: { name: formatted, type: normalizedType },
    });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Error al crear la medida' }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const { id, name, type = 'TALLA' } = await request.json();
    const normalizedType = type === 'TAMANO' ? 'TAMANO' : 'TALLA';
    const formatted = formatMeasurementName(name, normalizedType);
    if (!id || !formatted) {
      return NextResponse.json({ error: 'Faltan datos obligatorios' }, { status: 400 });
    }
    const updated = await prisma.size.update({
      where: { id: Number(id) },
      data: { name: formatted, type: normalizedType },
    });
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: 'Error al actualizar la medida' }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const { id } = await request.json();
    if (!id) return NextResponse.json({ error: 'ID requerido' }, { status: 400 });
    await prisma.size.delete({ where: { id: Number(id) } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Error al eliminar la medida' }, { status: 500 });
  }
}
