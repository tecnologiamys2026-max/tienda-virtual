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

    const newProduct = await prisma.product.create({
      data: {
        referenceCode,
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

    if (!newProduct.referenceCode) {
      const autoRef = `REF-${String(newProduct.id).padStart(2, '0')}`;
      const updatedWithRef = await prisma.product.update({
        where: { id: newProduct.id },
        data: { referenceCode: autoRef },
        include: { brand: true, category: true, sizes: true, colors: true },
      });
      return NextResponse.json(updatedWithRef, { status: 201 });
    }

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
      referenceCode: referenceCode || `REF-${String(id).padStart(2, '0')}`,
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
    await prisma.product.delete({ where: { id: Number(id) } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Error al eliminar el producto' }, { status: 500 });
  }
}
