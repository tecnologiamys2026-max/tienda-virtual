import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { uploadImage } from '@/lib/storage';

function parseIdList(data, multiKey, jsonKey) {
  const rawList = data.getAll(multiKey);
  if (rawList && rawList.length > 0) {
    return rawList.map((id) => parseInt(id, 10)).filter((id) => !Number.isNaN(id));
  }
  const single = data.get(jsonKey);
  if (!single) return [];
  try {
    const parsed = JSON.parse(single);
    if (Array.isArray(parsed)) {
      return parsed.map(Number).filter((id) => !Number.isNaN(id));
    }
  } catch {
    return String(single)
      .split(',')
      .map((s) => parseInt(s.trim(), 10))
      .filter((id) => !Number.isNaN(id));
  }
  return [];
}

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      include: { brand: true, category: true, sizes: true, colors: true },
      orderBy: { createdAt: 'desc' },
    });

    // Asignar referencia automática de 4 dígitos (0001, 0002...) a productos existentes que aún no la tengan
    const missingRef = products.filter((p) => !p.referenceCode);
    if (missingRef.length > 0) {
      const chronological = [...products].sort((a, b) => a.id - b.id);
      let nextNum = 1;
      for (const p of chronological) {
        if (!p.referenceCode) {
          const code = String(nextNum).padStart(4, '0');
          await prisma.product.update({
            where: { id: p.id },
            data: { referenceCode: code },
          });
          p.referenceCode = code;
        }
        const parsed = parseInt(p.referenceCode, 10);
        if (!Number.isNaN(parsed) && parsed >= nextNum) {
          nextNum = parsed + 1;
        } else {
          nextNum++;
        }
      }
    }

    return NextResponse.json(products);
  } catch (error) {
    return NextResponse.json({ error: 'Error al obtener productos' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const data = await request.formData();
    const file = data.get('image');
    const referenceCode = data.get('referenceCode') ? String(data.get('referenceCode')).trim() : null;
    const name = String(data.get('name') || '').trim();
    const description = data.get('description') ? String(data.get('description')).trim() : null;
    const price = data.get('price');
    const divisaPriceRaw = data.get('divisaPrice');
    const wholesalePriceRaw = data.get('wholesalePrice');
    const wholesaleDivisaPriceRaw = data.get('wholesaleDivisaPrice');
    const wholesaleMinQtyRaw = data.get('wholesaleMinQty');
    const gender = data.get('gender') ? String(data.get('gender')).trim() : null;
    const productType = String(data.get('productType') || 'ROPA').trim();
    const measurementType = String(data.get('measurementType') || 'TALLA').trim();
    const brandId = data.get('brandId');
    const categoryId = data.get('categoryId');
    const isAvailable = data.get('isAvailable') !== 'false';
    const costPrice = data.get('costPrice') || '0';
    const stock = data.get('stock') || '0';

    const sizeIds = parseIdList(data, 'sizeIds', 'sizes');
    const colorIds = parseIdList(data, 'colorIds', 'colors');

    if (!name || !price || !brandId || !categoryId) {
      return NextResponse.json({ error: 'Faltan datos obligatorios' }, { status: 400 });
    }

    let imageUrl = '';
    if (file && typeof file === 'object' && file.name) {
      imageUrl = await uploadImage(file);
    }

    const existingProducts = await prisma.product.findMany({
      select: { referenceCode: true },
    });
    let maxRefNum = 0;
    for (const p of existingProducts) {
      const n = parseInt(p.referenceCode || '0', 10);
      if (!Number.isNaN(n) && n > maxRefNum) maxRefNum = n;
    }
    const nextReferenceCode = String(
      Math.max(maxRefNum, existingProducts.length) + 1
    ).padStart(4, '0');

    const newProduct = await prisma.product.create({
      data: {
        referenceCode: nextReferenceCode,
        name,
        description,
        price: parseFloat(price),
        divisaPrice: divisaPriceRaw ? parseFloat(divisaPriceRaw) : null,
        wholesalePrice: wholesalePriceRaw ? parseFloat(wholesalePriceRaw) : null,
        wholesaleDivisaPrice: wholesaleDivisaPriceRaw ? parseFloat(wholesaleDivisaPriceRaw) : null,
        wholesaleMinQty: wholesaleMinQtyRaw ? parseInt(wholesaleMinQtyRaw, 10) || 3 : 3,
        costPrice: parseFloat(costPrice) || 0,
        stock: parseInt(stock, 10) || 0,
        gender,
        productType,
        measurementType,
        brandId: parseInt(brandId, 10),
        categoryId: parseInt(categoryId, 10),
        isAvailable,
        imageUrl,
        sizes: sizeIds.length > 0 ? { connect: sizeIds.map((id) => ({ id })) } : undefined,
        colors: colorIds.length > 0 ? { connect: colorIds.map((id) => ({ id })) } : undefined,
      },
      include: { brand: true, category: true, sizes: true, colors: true },
    });

    return NextResponse.json(newProduct, { status: 201 });
  } catch (error) {
    console.error('Error POST /api/products:', error);
    return NextResponse.json({ error: 'Error al crear el producto' }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const data = await request.formData();
    const id = parseInt(data.get('id'), 10);
    const referenceCode = data.get('referenceCode') ? String(data.get('referenceCode')).trim() : null;
    const name = String(data.get('name') || '').trim();
    const description = data.get('description') ? String(data.get('description')).trim() : null;
    const price = data.get('price');
    const divisaPriceRaw = data.get('divisaPrice');
    const wholesalePriceRaw = data.get('wholesalePrice');
    const wholesaleDivisaPriceRaw = data.get('wholesaleDivisaPrice');
    const wholesaleMinQtyRaw = data.get('wholesaleMinQty');
    const gender = data.get('gender') ? String(data.get('gender')).trim() : null;
    const productType = String(data.get('productType') || 'ROPA').trim();
    const measurementType = String(data.get('measurementType') || 'TALLA').trim();
    const brandId = data.get('brandId');
    const categoryId = data.get('categoryId');
    const isAvailable = data.get('isAvailable') !== 'false';
    const file = data.get('image');
    const costPrice = data.get('costPrice') || '0';
    const stock = data.get('stock') || '0';

    if (!id || !name || !price || !brandId || !categoryId) {
      return NextResponse.json({ error: 'Faltan datos obligatorios' }, { status: 400 });
    }

    const sizeIds = parseIdList(data, 'sizeIds', 'sizes');
    const colorIds = parseIdList(data, 'colorIds', 'colors');

    const updateData = {
      referenceCode: referenceCode || String(id).padStart(4, '0'),
      name,
      description,
      price: parseFloat(price),
      divisaPrice: divisaPriceRaw ? parseFloat(divisaPriceRaw) : null,
      wholesalePrice: wholesalePriceRaw ? parseFloat(wholesalePriceRaw) : null,
      wholesaleDivisaPrice: wholesaleDivisaPriceRaw ? parseFloat(wholesaleDivisaPriceRaw) : null,
      wholesaleMinQty: wholesaleMinQtyRaw ? parseInt(wholesaleMinQtyRaw, 10) || 3 : 3,
      costPrice: parseFloat(costPrice) || 0,
      stock: parseInt(stock, 10) || 0,
      gender,
      productType,
      measurementType,
      brandId: parseInt(brandId, 10),
      categoryId: parseInt(categoryId, 10),
      isAvailable,
      sizes: { set: sizeIds.map((sid) => ({ id: sid })) },
      colors: { set: colorIds.map((cid) => ({ id: cid })) },
    };

    if (file && typeof file === 'object' && file.name && file.size > 0) {
      updateData.imageUrl = await uploadImage(file);
    }

    const updated = await prisma.product.update({
      where: { id },
      data: updateData,
      include: { brand: true, category: true, sizes: true, colors: true },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Error PUT /api/products:', error);
    return NextResponse.json({ error: 'Error al actualizar el producto' }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const { id } = await request.json();
    if (!id) return NextResponse.json({ error: 'ID requerido' }, { status: 400 });
    const productId = Number(id);
    await prisma.$transaction([
      prisma.orderItem.deleteMany({ where: { productId } }),
      prisma.product.delete({ where: { id: productId } }),
    ]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error DELETE /api/products:', error);
    return NextResponse.json({ error: 'Error al eliminar el producto' }, { status: 500 });
  }
}
