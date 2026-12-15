import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const orders = await prisma.order.findMany({
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(orders);
  } catch (error) {
    return NextResponse.json({ error: 'Error al obtener pedidos' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { customerName, customerPhone, paymentMethod, items, status = 'COMPLETED' } = body;

    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'El carrito está vacío' }, { status: 400 });
    }

    const totalAmount = items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);

    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          customerName: customerName || null,
          customerPhone: customerPhone || null,
          paymentMethod: paymentMethod || 'EFECTIVO',
          totalAmount,
          status,
          items: {
            create: items.map((item) => ({
              productId: Number(item.productId),
              quantity: Number(item.quantity),
              price: Number(item.price),
              selectedSize: item.selectedSize || item.size || null,
              selectedColor: item.selectedColor || item.color || null,
            })),
          },
        },
        include: { items: { include: { product: true } } },
      });

      if (status === 'COMPLETED') {
        for (const item of items) {
          await tx.product.update({
            where: { id: Number(item.productId) },
            data: {
              stock: {
                decrement: Number(item.quantity),
              },
            },
          });
        }
      }

      return order;
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Error POST /api/orders:', error);
    return NextResponse.json({ error: 'Error al procesar el pedido' }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    const { id, status } = await request.json();
    if (!id || !status) {
      return NextResponse.json({ error: 'Datos incompletos' }, { status: 400 });
    }
    const orderId = Number(id);
    const nextStatus = String(status);

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });
      if (!existing) {
        throw new Error('Pedido no encontrado');
      }

      if (existing.status === 'PENDING' && nextStatus === 'COMPLETED') {
        for (const item of existing.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { decrement: item.quantity } },
          });
        }
      }

      return tx.order.update({
        where: { id: orderId },
        data: { status: nextStatus },
        include: { items: { include: { product: true } } },
      });
    });

    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Error al actualizar pedido' }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const { id } = await request.json();
    if (!id) return NextResponse.json({ error: 'ID requerido' }, { status: 400 });
    await prisma.order.delete({ where: { id: Number(id) } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Error al eliminar pedido' }, { status: 500 });
  }
}
