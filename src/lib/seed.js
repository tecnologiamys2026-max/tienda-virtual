import prisma from '@/lib/prisma';

const DEFAULT_SETTINGS = {
  storeName: 'EMESHOP',
  storeSubtitle: 'Maquillaje | Skincare | Cuidado Capilar | Carteras | Accesorios',
  currency: 'USD',
  bcvRate: '52.50',
  wholesaleMinQty: '3',
  paymentMethods: 'Pago Móvil (BCV), Transferencia Bs, Binance USDT, Zelle, Divisas en Efectivo',
  whatsapp: '',
  adminPassword: 'admin123',
};

const DEFAULT_SIZES = [
  { name: 'XS', type: 'TALLA' },
  { name: 'S', type: 'TALLA' },
  { name: 'M', type: 'TALLA' },
  { name: 'L', type: 'TALLA' },
  { name: 'XL', type: 'TALLA' },
  { name: 'ÚNICA', type: 'TALLA' },
  { name: '30 ml', type: 'TAMANO' },
  { name: '50 ml', type: 'TAMANO' },
  { name: '100 ml', type: 'TAMANO' },
  { name: '150 ml', type: 'TAMANO' },
  { name: '200 ml', type: 'TAMANO' },
];

const DEFAULT_COLORS = [
  { name: 'Negro', hexCode: '#111827' },
  { name: 'Blanco', hexCode: '#f8fafc' },
  { name: 'Beige', hexCode: '#e5d3b3' },
  { name: 'Rojo', hexCode: '#dc2626' },
  { name: 'Rosa', hexCode: '#ec4899' },
  { name: 'Azul', hexCode: '#2563eb' },
  { name: 'Dorado', hexCode: '#d4af37' },
];

let seededInMemory = false;

export async function ensureBaseDataSeeded() {
  if (seededInMemory) return;

  try {
    const existingSettings = await prisma.setting.count();
    if (existingSettings === 0) {
      await prisma.setting.createMany({
        data: Object.entries(DEFAULT_SETTINGS).map(([key, value]) => ({
          key,
          value,
        })),
        skipDuplicates: true,
      });
    }

    const existingSizes = await prisma.size.count();
    if (existingSizes === 0) {
      await prisma.size.createMany({
        data: DEFAULT_SIZES,
        skipDuplicates: true,
      });
    }

    const existingColors = await prisma.color.count();
    if (existingColors === 0) {
      await prisma.color.createMany({
        data: DEFAULT_COLORS,
        skipDuplicates: true,
      });
    }

    seededInMemory = true;
  } catch (err) {
    console.warn('Seed inicial omitido:', err.message);
  }
}
