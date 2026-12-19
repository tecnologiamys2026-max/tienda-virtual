"use client";

import { useEffect, useMemo, useState } from "react";
import { Toaster, toast } from "react-hot-toast";
import {
  Heart,
  Minus,
  Plus,
  Search,
  Shirt,
  ShoppingBag,
  Sparkles,
  Trash2,
  UserCog,
  X,
} from "lucide-react";
import Link from "next/link";

function formatPrice(amount, currency = "USD") {
  const num = Number(amount || 0);
  if (Number.isNaN(num)) return "$0.00";
  const symbol = currency === "EUR" ? "€" : currency === "DOP" ? "RD$" : "$";
  return `${symbol}${num.toFixed(2)}`;
}

function getEffectiveUnitPrice(item, paymentChoice = "BS_BCV") {
  const base = Number(item.price || 0);
  const minQty = Number(item.wholesaleMinQty || 3);
  const isWholesale = Number(item.quantity || 1) >= minQty;

  if (paymentChoice === "DIVISA") {
    if (isWholesale && item.wholesaleDivisaPrice != null) {
      return Number(item.wholesaleDivisaPrice);
    }
    if (isWholesale && item.wholesalePrice != null) {
      return item.divisaPrice != null
        ? Math.min(Number(item.divisaPrice), Number(item.wholesalePrice))
        : Number(item.wholesalePrice);
    }
    if (item.divisaPrice != null) return Number(item.divisaPrice);
    return base;
  }

  if (isWholesale && item.wholesalePrice != null) {
    return Number(item.wholesalePrice);
  }
  return base;
}

export default function StorefrontPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [sizes, setSizes] = useState([]);
  const [colors, setColors] = useState([]);
  const [settings, setSettings] = useState({
    storeName: "EMESHOP",
    storeSubtitle: "Ropa, Belleza, Carteras & Perfumería",
    currency: "USD",
    bcvRate: "52.50",
    paymentMethods:
      "Pago Móvil (BCV), Transferencia Bs, Binance USDT, Zelle, Divisas en Efectivo",
    whatsapp: "",
  });
  const [loading, setLoading] = useState(true);

  // Carrito y Favoritos
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutName, setCheckoutName] = useState("");
  const [checkoutPhone, setCheckoutPhone] = useState("");
  const [checkoutPayment, setCheckoutPayment] = useState("Pago Móvil (Bs BCV)");
  const [sendingOrder, setSendingOrder] = useState(false);
  const [favorites, setFavorites] = useState([]);
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  // Filtros
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("TODOS"); // TODOS | ROPA | PERFUME
  const [selectedCategory, setSelectedCategory] = useState("Todas");
  const [selectedBrand, setSelectedBrand] = useState("Todas");
  const [selectedGender, setSelectedGender] = useState("Todos");
  const [selectedRopaSize, setSelectedRopaSize] = useState("Todas");
  const [selectedRopaColor, setSelectedRopaColor] = useState("Todos");
  const [selectedPerfumeSize, setSelectedPerfumeSize] = useState("Todas");

  // Vista rápida de producto
  const [quickProduct, setQuickProduct] = useState(null);
  const [quickQty, setQuickQty] = useState(1);
  const [quickSize, setQuickSize] = useState("");
  const [quickColor, setQuickColor] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/products").then((r) => (r.ok ? r.json() : [])),
      fetch("/api/categories").then((r) => (r.ok ? r.json() : [])),
      fetch("/api/brands").then((r) => (r.ok ? r.json() : [])),
      fetch("/api/sizes").then((r) => (r.ok ? r.json() : [])),
      fetch("/api/colors").then((r) => (r.ok ? r.json() : [])),
      fetch("/api/settings").then((r) => (r.ok ? r.json() : {})),
    ])
      .then(([p, c, b, s, col, cfg]) => {
        if (!active) return;
        if (Array.isArray(p)) setProducts(p);
        if (Array.isArray(c)) setCategories(c);
        if (Array.isArray(b)) setBrands(b);
        if (Array.isArray(s)) setSizes(s);
        if (Array.isArray(col)) setColors(col);
        if (cfg && typeof cfg === "object") {
          setSettings((prev) => ({
            storeName: cfg.storeName || prev.storeName,
            storeSubtitle: cfg.storeSubtitle || prev.storeSubtitle,
            currency: cfg.currency || prev.currency,
            bcvRate: cfg.bcvRate || prev.bcvRate,
            paymentMethods: cfg.paymentMethods || prev.paymentMethods,
            whatsapp: cfg.whatsapp || "",
          }));
        }
        try {
          const savedFavs = localStorage.getItem("tv_favs");
          if (savedFavs) setFavorites(JSON.parse(savedFavs));
          const savedCart = localStorage.getItem("tv_cart");
          if (savedCart) setCart(JSON.parse(savedCart));
        } catch {
          // ignore storage errors
        }
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("tv_favs", JSON.stringify(favorites));
    } catch {
      // ignore
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem("tv_cart", JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  function toggleFavorite(productId) {
    setFavorites((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  }

  function openQuickView(product) {
    setQuickProduct(product);
    setQuickQty(1);
    setQuickSize(product.sizes?.[0]?.name || "");
    setQuickColor(product.colors?.[0]?.name || "");
  }

  function addToCart(product, chosenSize = "", chosenColor = "", qty = 1) {
    const hasSizes = product.sizes && product.sizes.length > 0;
    const hasColors = product.colors && product.colors.length > 0;

    if (hasSizes && !chosenSize) {
      openQuickView(product);
      toast("Selecciona una talla o tamaño primero");
      return;
    }
    if (hasColors && !chosenColor) {
      openQuickView(product);
      toast("Selecciona un color primero");
      return;
    }

    const key = `${product.id}-${chosenSize || "na"}-${chosenColor || "na"}`;
    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + qty } : item
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          referenceCode:
            product.referenceCode ||
            String(product.id).padStart(4, "0"),
          name: product.name,
          price: Number(product.price),
          divisaPrice:
            product.divisaPrice != null ? Number(product.divisaPrice) : null,
          wholesalePrice:
            product.wholesalePrice != null
              ? Number(product.wholesalePrice)
              : null,
          wholesaleDivisaPrice:
            product.wholesaleDivisaPrice != null
              ? Number(product.wholesaleDivisaPrice)
              : null,
          wholesaleMinQty: product.wholesaleMinQty || 3,
          imageUrl: product.imageUrl,
          selectedSize: chosenSize || null,
          selectedColor: chosenColor || null,
          measurementType: product.measurementType,
          quantity: qty,
        },
      ];
    });
    toast.success(`${product.name} agregado al carrito`);
    setQuickProduct(null);
  }

  function updateCartQty(key, delta) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function removeCartItem(key) {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }

  function getProductCartQty(productId) {
    return cart
      .filter((item) => item.productId === productId)
      .reduce((sum, item) => sum + item.quantity, 0);
  }

  function handleCardIncrement(product) {
    const sizesList = product.sizes || [];
    const colorsList = product.colors || [];
    if (sizesList.length > 1 || colorsList.length > 1) {
      openQuickView(product);
      return;
    }
    addToCart(
      product,
      sizesList[0]?.name || "",
      colorsList[0]?.name || "",
      1
    );
  }

  function handleCardDecrement(product) {
    setCart((prev) => {
      const idx = [...prev]
        .reverse()
        .findIndex((item) => item.productId === product.id);
      if (idx === -1) return prev;
      const realIdx = prev.length - 1 - idx;
      const target = prev[realIdx];
      if (target.quantity <= 1) {
        return prev.filter((_, i) => i !== realIdx);
      }
      return prev.map((item, i) =>
        i === realIdx ? { ...item, quantity: item.quantity - 1 } : item
      );
    });
  }

  const isDivisaPayment =
    checkoutPayment.toLowerCase().includes("binance") ||
    checkoutPayment.toLowerCase().includes("zelle") ||
    checkoutPayment.toLowerCase().includes("divisa");

  const cartTotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) =>
          sum +
          getEffectiveUnitPrice(item, isDivisaPayment ? "DIVISA" : "BS_BCV") *
            item.quantity,
        0
      ),
    [cart, isDivisaPayment]
  );
  const cartDivisaTotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) =>
          sum + getEffectiveUnitPrice(item, "DIVISA") * item.quantity,
        0
      ),
    [cart]
  );
  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const matchesBaseFilters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (p) => {
      if (!p.isAvailable) return false;
      if (onlyFavorites && !favorites.includes(p.id)) return false;
      if (selectedCategory !== "Todas" && p.category?.name !== selectedCategory) return false;
      if (selectedBrand !== "Todas" && p.brand?.name !== selectedBrand) return false;
      if (selectedGender !== "Todos" && p.gender !== selectedGender) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.referenceCode || "").toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q) ||
        (p.brand?.name || "").toLowerCase().includes(q) ||
        (p.category?.name || "").toLowerCase().includes(q)
      );
    };
  }, [
    searchQuery,
    onlyFavorites,
    favorites,
    selectedCategory,
    selectedBrand,
    selectedGender,
  ]);

  const ropaProducts = useMemo(() => {
    return products.filter((p) => {
      if (p.productType !== "ROPA") return false;
      if (!matchesBaseFilters(p)) return false;
      if (
        selectedRopaSize !== "Todas" &&
        !(p.sizes || []).some((s) => s.name === selectedRopaSize)
      ) {
        return false;
      }
      if (
        selectedRopaColor !== "Todos" &&
        !(p.colors || []).some((c) => c.name === selectedRopaColor)
      ) {
        return false;
      }
      return true;
    });
  }, [products, matchesBaseFilters, selectedRopaSize, selectedRopaColor]);

  const perfumeProducts = useMemo(() => {
    return products.filter((p) => {
      if (p.productType === "ROPA") return false;
      if (!matchesBaseFilters(p)) return false;
      if (
        selectedPerfumeSize !== "Todas" &&
        !(p.sizes || []).some((s) => s.name === selectedPerfumeSize)
      ) {
        return false;
      }
      return true;
    });
  }, [products, matchesBaseFilters, selectedPerfumeSize]);

  const tallaOptions = useMemo(
    () => sizes.filter((s) => s.type === "TALLA"),
    [sizes]
  );
  const tamanoOptions = useMemo(
    () => sizes.filter((s) => s.type === "TAMANO"),
    [sizes]
  );

  async function handleWhatsAppCheckout() {
    if (cart.length === 0 || sendingOrder) return;
    const phone = (settings.whatsapp || "").replace(/\D/g, "");
    if (!phone) {
      toast.error("El WhatsApp de la tienda aún no está configurado en /admin");
      return;
    }

    setSendingOrder(true);
    let orderNumber = null;
    const payMode = isDivisaPayment ? "DIVISA" : "BS_BCV";
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: checkoutName.trim() || "Cliente Web",
          customerPhone: checkoutPhone.trim() || null,
          paymentMethod: checkoutPayment,
          status: "PENDING",
          items: cart.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            price: getEffectiveUnitPrice(item, payMode),
            selectedSize: item.selectedSize,
            selectedColor: item.selectedColor,
          })),
        }),
      });
      if (res.ok) {
        const created = await res.json();
        orderNumber = created.id;
      }
    } catch {
      // Si falla el guardado, igual permitimos abrir WhatsApp
    }

    const lines = cart.map((item, idx) => {
      const unitPrice = getEffectiveUnitPrice(item, payMode);
      const refCode =
        item.referenceCode || String(item.productId).padStart(4, "0");
      const refStr = `[Ref: ${refCode}] `;
      const details = [item.selectedSize, item.selectedColor]
        .filter(Boolean)
        .join(" · ");
      const detailStr = details ? ` (${details})` : "";
      const photoLine =
        item.imageUrl && item.imageUrl.startsWith("http")
          ? `\n   📷 Foto: ${item.imageUrl}`
          : "";
      return `${idx + 1}. ${refStr}${item.name}${detailStr} x${item.quantity} = ${formatPrice(
        unitPrice * item.quantity,
        settings.currency
      )}${photoLine}`;
    });

    const totalLine = isDivisaPayment
      ? `*Total en Divisa:* ${formatPrice(cartTotal, settings.currency)}`
      : `*Total BCV:* ${formatPrice(cartTotal, settings.currency)}`;

    const headerLine = orderNumber
      ? `Hola *${settings.storeName}*, quiero realizar el pedido *#${orderNumber}*:`
      : `Hola *${settings.storeName}*, quiero realizar este pedido:`;
    const customerLine = checkoutName.trim()
      ? `\n*Cliente:* ${checkoutName.trim()}${
          checkoutPhone.trim() ? ` (${checkoutPhone.trim()})` : ""
        }`
      : "";
    const paymentLine = `\n*Método de pago:* ${checkoutPayment}`;

    const msg = encodeURIComponent(
      `${headerLine}${customerLine}${paymentLine}\n\n${lines.join(
        "\n"
      )}\n\n${totalLine}`
    );

    setCart([]);
    setCheckoutName("");
    setCheckoutPhone("");
    setCartOpen(false);
    setSendingOrder(false);
    toast.success("Pedido enviado al panel y abriendo WhatsApp");
    window.open(`https://wa.me/${phone}?text=${msg}`, "_blank");
  }

  const measureLabelFor = (p) =>
    p.measurementType === "TAMANO"
      ? "Tamaño"
      : p.measurementType === "TALLA"
      ? "Talla"
      : "Medida";

  return (
    <div className="min-h-screen bg-white text-[#1f1126]">
      <Toaster position="top-center" />

      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-rose-200/80 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt={settings.storeName}
              className="h-12 w-12 rounded-xl object-contain bg-white border border-rose-200/80 shadow-sm p-0.5"
            />
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[0.14em] text-[#c75b7a] leading-none">
                {settings.storeName}
              </h1>
              <p className="text-[11px] font-medium tracking-wide text-rose-500 mt-1">
                {settings.storeSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                onlyFavorites
                  ? "bg-rose-50 border-rose-400 text-rose-700"
                  : "bg-white border-slate-200 text-slate-700 hover:border-rose-300"
              }`}
            >
              <Heart
                className={`h-4 w-4 ${
                  onlyFavorites ? "fill-rose-500 text-rose-500" : "text-rose-500"
                }`}
              />
              Favoritos ({favorites.length})
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-fuchsia-700 hover:brightness-110 text-white text-xs font-bold shadow-md shadow-rose-500/25 transition cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4 text-amber-300" />
              Carrito ({cartCount})
            </button>

            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:border-rose-300 text-xs font-semibold text-slate-700 transition"
            >
              <UserCog className="h-4 w-4 text-fuchsia-700" />
              Admin
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <section className="bg-gradient-to-r from-[#831843] via-[#be185d] to-[#9d174d] text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex items-center gap-5 max-w-2xl">
            <img
              src="/logo.png"
              alt={settings.storeName}
              className="hidden sm:block h-24 w-24 rounded-2xl object-contain bg-white p-1.5 shadow-xl shrink-0"
            />
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-widest font-bold px-3 py-1 rounded-full bg-white/15 text-amber-200 border border-white/25">
                Catálogo Oficial · Moda & Belleza
              </span>
              <h2 className="font-display text-4xl sm:text-6xl font-bold tracking-[0.12em] text-white drop-shadow-md">
                {settings.storeName}
              </h2>
              <div className="text-xs sm:text-sm text-rose-50 space-y-1.5 leading-relaxed">
                <p className="font-semibold text-amber-200">
                  Maquillaje | Skincare | Cuidado Capilar | Carteras | Accesorios.
                </p>
                <p>
                  <span className="font-semibold text-white">
                    Ventas al mayor y detal
                  </span>
                  <br />3 piezas de la misma categoría y 6 piezas surtidas
                </p>
                <p className="font-medium text-rose-100">
                  Envíos a todo el país (MRW, Zoom)
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {[
              { id: "TODOS", label: "Ver Todo" },
              { id: "ROPA", label: "Ropa & Moda" },
              { id: "PERFUME", label: "Belleza & Perfumería" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedType(item.id)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  selectedType === item.id
                    ? "bg-amber-400 text-[#1f1126] shadow-lg"
                    : "bg-white/15 hover:bg-white/25 text-white border border-white/25"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Search & General Filters */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5 bg-white">
        {/* Métodos de Pago */}
        <section className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-emerald-50 via-white to-rose-50 border border-emerald-200/80 rounded-2xl px-4 py-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-emerald-700">Métodos de Pago:</span>
            {(settings.paymentMethods || "")
              .split(",")
              .map((m) => m.trim())
              .filter(Boolean)
              .map((method) => (
                <span
                  key={method}
                  className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] font-medium text-slate-700"
                >
                  {method}
                </span>
              ))}
          </div>
        </section>

        <section className="bg-[#fdfbfc] border border-rose-200/80 rounded-2xl p-4 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <Search className="h-4 w-4 text-rose-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar prenda, maquillaje, cartera, perfume, marca..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-rose-200 text-sm text-[#1f1126] placeholder:text-slate-400 focus:outline-none focus:border-rose-500"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="md:col-span-2 px-3 py-2 rounded-xl border border-rose-200 text-xs font-medium text-slate-700 bg-white focus:border-rose-500"
            >
              <option value="Todas">Categoría: Todas</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              className="md:col-span-2 px-3 py-2 rounded-xl border border-rose-200 text-xs font-medium text-slate-700 bg-white focus:border-rose-500"
            >
              <option value="Todas">Marca: Todas</option>
              {brands.map((b) => (
                <option key={b.id} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>

            <select
              value={selectedGender}
              onChange={(e) => setSelectedGender(e.target.value)}
              className="md:col-span-2 px-3 py-2 rounded-xl border border-rose-200 text-xs font-medium text-slate-700 bg-white focus:border-rose-500"
            >
              <option value="Todos">Género: Todos</option>
              <option value="Dama">Dama</option>
              <option value="Caballero">Caballero</option>
              <option value="Unisex">Unisex</option>
            </select>
          </div>
        </section>

        {/* Product Sections */}
        {loading ? (
          <div className="py-20 text-center text-sm text-slate-500">
            Cargando catálogo...
          </div>
        ) : (
          <div
            className={
              selectedType === "TODOS"
                ? "grid grid-cols-1 lg:grid-cols-2 gap-6 items-start"
                : "space-y-6"
            }
          >
            {/* SECCIÓN ROPA & MODA */}
            {(selectedType === "TODOS" || selectedType === "ROPA") && (
              <section className="bg-white border-2 border-rose-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-rose-600 to-pink-600 text-white flex items-center justify-center shadow-sm">
                      <Shirt className="h-4 w-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-[#1f1126]">
                        Ropa & Moda ({ropaProducts.length})
                      </h2>
                      <p className="text-[11px] text-rose-600 font-medium">
                        Filtra por talla y color
                      </p>
                    </div>
                  </div>

                  {selectedType === "TODOS" && (
                    <button
                      type="button"
                      onClick={() => setSelectedType("ROPA")}
                      className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      Expandir solo Ropa →
                    </button>
                  )}
                </div>

                {/* Filtros propios de Ropa: Talla y Colores */}
                <div className="space-y-2.5 bg-rose-50/70 border border-rose-200/70 rounded-xl p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Talla:
                    </span>
                    <select
                      value={selectedRopaSize}
                      onChange={(e) => setSelectedRopaSize(e.target.value)}
                      className="px-2.5 py-1 rounded-lg border border-rose-200 text-xs text-slate-700 bg-white"
                    >
                      <option value="Todas">Todas</option>
                      {tallaOptions.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {colors.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-slate-700 mr-1">
                        Color:
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedRopaColor("Todos")}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${
                          selectedRopaColor === "Todos"
                            ? "bg-rose-600 text-white border-rose-600"
                            : "bg-white text-slate-700 border-rose-200"
                        }`}
                      >
                        Todos
                      </button>
                      {colors.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setSelectedRopaColor(c.name)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer ${
                            selectedRopaColor === c.name
                              ? "bg-rose-600 text-white border-rose-600"
                              : "bg-white text-slate-700 border-rose-200"
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-black/20"
                            style={{ backgroundColor: c.hexCode || "#000" }}
                          />
                          {c.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {ropaProducts.length === 0 ? (
                  <div className="py-10 text-center space-y-1.5">
                    <Shirt className="h-7 w-7 text-rose-300 mx-auto" />
                    <p className="text-xs font-medium text-slate-600">
                      No hay prendas disponibles con estos filtros.
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Crea prendas en{" "}
                      <Link href="/admin" className="text-rose-600 underline font-semibold">
                        /admin
                      </Link>
                    </p>
                  </div>
                ) : (
                  <div
                    className={
                      selectedType === "ROPA"
                        ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                        : "grid grid-cols-1 sm:grid-cols-2 gap-4"
                    }
                  >
                    {ropaProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        isFav={favorites.includes(product.id)}
                        currency={settings.currency}
                        measureLabel={measureLabelFor(product)}
                        cartQty={getProductCartQty(product.id)}
                        onIncrement={() => handleCardIncrement(product)}
                        onDecrement={() => handleCardDecrement(product)}
                        onToggleFavorite={toggleFavorite}
                        onQuickView={openQuickView}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* SECCIÓN BELLEZA, PERFUMERÍA & ACCESORIOS */}
            {(selectedType === "TODOS" || selectedType === "PERFUME") && (
              <section className="bg-white border-2 border-fuchsia-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-fuchsia-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-fuchsia-600 to-purple-700 text-white flex items-center justify-center shadow-sm">
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-[#1f1126]">
                        Belleza & Perfumería ({perfumeProducts.length})
                      </h2>
                      <p className="text-[11px] text-fuchsia-700 font-medium">
                        Maquillaje, carteras, cabello y perfumes (ml)
                      </p>
                    </div>
                  </div>

                  {selectedType === "TODOS" && (
                    <button
                      type="button"
                      onClick={() => setSelectedType("PERFUME")}
                      className="text-xs font-bold text-fuchsia-700 hover:underline cursor-pointer"
                    >
                      Expandir solo Belleza →
                    </button>
                  )}
                </div>

                {/* Filtro propio de Perfumería & Cosméticos: Tamaño (ml) */}
                <div className="flex flex-wrap items-center gap-2 bg-fuchsia-50/70 border border-fuchsia-200/70 rounded-xl p-3">
                  <span className="text-xs font-semibold text-slate-700">
                    Tamaño (ml):
                  </span>
                  <select
                    value={selectedPerfumeSize}
                    onChange={(e) => setSelectedPerfumeSize(e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-fuchsia-200 text-xs text-slate-700 bg-white"
                  >
                    <option value="Todas">Todos</option>
                    {tamanoOptions.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                {perfumeProducts.length === 0 ? (
                  <div className="py-10 text-center space-y-1.5">
                    <Sparkles className="h-7 w-7 text-fuchsia-300 mx-auto" />
                    <p className="text-xs font-medium text-slate-600">
                      No hay perfumes o cosméticos disponibles con estos filtros.
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Crea perfumes o cosméticos en{" "}
                      <Link href="/admin" className="text-fuchsia-700 underline font-semibold">
                        /admin
                      </Link>
                    </p>
                  </div>
                ) : (
                  <div
                    className={
                      selectedType === "PERFUME"
                        ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                        : "grid grid-cols-1 sm:grid-cols-2 gap-4"
                    }
                  >
                    {perfumeProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        isFav={favorites.includes(product.id)}
                        currency={settings.currency}
                        measureLabel={measureLabelFor(product)}
                        cartQty={getProductCartQty(product.id)}
                        onIncrement={() => handleCardIncrement(product)}
                        onDecrement={() => handleCardDecrement(product)}
                        onToggleFavorite={toggleFavorite}
                        onQuickView={openQuickView}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </main>

      {/* Quick View Modal */}
      {quickProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-2">
            <div className="bg-rose-50 aspect-square md:aspect-auto">
              {quickProduct.imageUrl ? (
                <img
                  src={quickProduct.imageUrl}
                  alt={quickProduct.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full min-h-[240px] flex items-center justify-center text-rose-300 text-xs">
                  Sin imagen
                </div>
              )}
            </div>

            <div className="p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-semibold text-fuchsia-700 uppercase">
                        {quickProduct.brand?.name} · {quickProduct.category?.name}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold">
                        Ref:{" "}
                        {quickProduct.referenceCode ||
                          String(quickProduct.id).padStart(4, "0")}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-[#1f1126]">
                      {quickProduct.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuickProduct(null)}
                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="space-y-1.5 bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                  {(quickProduct.divisaPrice != null ||
                    quickProduct.wholesaleDivisaPrice != null) && (
                    <div className="text-xs sm:text-[13px] font-extrabold text-emerald-600 uppercase tracking-wide">
                      PROMO DIVISAS
                    </div>
                  )}

                  {(quickProduct.wholesaleDivisaPrice != null ||
                    quickProduct.wholesalePrice != null) && (
                    <div>
                      <div className="text-sm font-extrabold text-emerald-700">
                        MAYOR ·{" "}
                        {formatPrice(
                          quickProduct.wholesaleDivisaPrice ??
                            quickProduct.wholesalePrice,
                          settings.currency
                        )}{" "}
                        <span className="text-[11px] font-normal text-slate-500">
                          ({quickProduct.wholesaleMinQty || 3}+ uds)
                        </span>
                      </div>
                      {quickProduct.wholesalePrice != null && (
                        <div className="text-xs text-slate-500 font-medium">
                          BCV{" "}
                          {formatPrice(
                            quickProduct.wholesalePrice,
                            settings.currency
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <div className="text-sm font-extrabold text-emerald-700">
                      DETAL ·{" "}
                      {formatPrice(
                        quickProduct.divisaPrice ?? quickProduct.price,
                        settings.currency
                      )}
                    </div>
                    <div className="text-xs text-slate-500 font-medium">
                      BCV {formatPrice(quickProduct.price, settings.currency)}
                    </div>
                  </div>
                </div>

                {quickProduct.description && (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {quickProduct.description}
                  </p>
                )}

                {quickProduct.sizes && quickProduct.sizes.length > 0 && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Selecciona {measureLabelFor(quickProduct)}:
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {quickProduct.sizes.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setQuickSize(s.name)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                            quickSize === s.name
                              ? "bg-[#1f1126] text-white border-[#1f1126]"
                              : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                          }`}
                        >
                          {s.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {quickProduct.colors && quickProduct.colors.length > 0 && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Selecciona Color:
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {quickProduct.colors.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setQuickColor(c.name)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                            quickColor === c.name
                              ? "bg-[#1f1126] text-white border-[#1f1126]"
                              : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                          }`}
                        >
                          <span
                            className="h-3 w-3 rounded-full border border-black/20"
                            style={{ backgroundColor: c.hexCode || "#000" }}
                          />
                          {c.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3 pt-1">
                  <span className="text-xs font-semibold text-slate-700">
                    Cantidad:
                  </span>
                  <div className="inline-flex items-center border border-slate-200 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setQuickQty((q) => Math.max(1, q - 1))}
                      className="p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="px-3 text-xs font-semibold">{quickQty}</span>
                    <button
                      type="button"
                      onClick={() => setQuickQty((q) => q + 1)}
                      className="p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  addToCart(quickProduct, quickSize, quickColor, quickQty)
                }
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-fuchsia-700 hover:opacity-95 text-white text-sm font-semibold shadow cursor-pointer"
              >
                Agregar al Carrito
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cart Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col justify-between p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-[#1f1126]">
                Tu Carrito ({cartCount})
              </h2>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {cart.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-12">
                  Tu carrito está vacío.
                </p>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.key}
                    className="flex gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50/60"
                  >
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-16 w-16 rounded-lg object-cover shrink-0"
                      />
                    ) : (
                      <div className="h-16 w-16 rounded-lg bg-rose-100 shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold text-[#1f1126] truncate">
                        <span className="text-[10px] font-mono text-rose-700 font-bold mr-1.5">
                          [
                          {item.referenceCode ||
                            String(item.productId).padStart(4, "0")}
                          ]
                        </span>
                        {item.name}
                      </h4>
                      {(item.selectedSize || item.selectedColor) && (
                        <p className="text-[11px] text-slate-500">
                          {[item.selectedSize, item.selectedColor]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      )}
                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center border border-slate-200 rounded-lg bg-white">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.key, -1)}
                            className="p-1 text-slate-600 cursor-pointer"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="px-2 text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.key, 1)}
                            className="p-1 text-slate-600 cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="text-xs font-bold text-rose-700">
                          {formatPrice(
                            getEffectiveUnitPrice(
                              item,
                              isDivisaPayment ? "DIVISA" : "BS_BCV"
                            ) * item.quantity,
                            settings.currency
                          )}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeCartItem(item.key)}
                      className="text-slate-400 hover:text-rose-600 self-start cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t border-slate-100 pt-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={checkoutName}
                    onChange={(e) => setCheckoutName(e.target.value)}
                    placeholder="Tu nombre *"
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-rose-500"
                  />
                  <input
                    type="text"
                    value={checkoutPhone}
                    onChange={(e) => setCheckoutPhone(e.target.value)}
                    placeholder="Tu WhatsApp (opcional)"
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Método de Pago:
                  </label>
                  <select
                    value={checkoutPayment}
                    onChange={(e) => setCheckoutPayment(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-medium"
                  >
                    <option value="Pago Móvil (Tasa BCV)">
                      Pago Móvil / Transferencia (Tasa BCV)
                    </option>
                    <option value="Binance USDT (Divisa)">
                      Binance USDT (Promo Divisa)
                    </option>
                    <option value="Zelle (Divisa)">
                      Zelle (Promo Divisa)
                    </option>
                    <option value="Divisas en Efectivo">
                      Divisas en Efectivo (Promo Divisa)
                    </option>
                  </select>
                </div>

                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-1">
                  <div className="flex items-center justify-between text-base font-bold">
                    <span>Total:</span>
                    <span className="text-rose-700">
                      {formatPrice(cartTotal, settings.currency)}
                    </span>
                  </div>
                  {!isDivisaPayment && cartDivisaTotal < cartTotal && (
                    <div className="text-[11px] text-emerald-700 font-semibold pt-0.5">
                      Pagando en Divisa (Binance/Zelle/Efec.):{" "}
                      {formatPrice(cartDivisaTotal, settings.currency)}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  disabled={sendingOrder}
                  onClick={handleWhatsAppCheckout}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-semibold shadow cursor-pointer"
                >
                  {sendingOrder
                    ? "Registrando pedido..."
                    : "Enviar Pedido por WhatsApp"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating Bottom Cart Bar */}
      {cartCount > 0 && !cartOpen && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-md bg-gradient-to-r from-[#be185d] to-[#db2777] text-white rounded-2xl px-4 py-3 shadow-2xl shadow-rose-900/40 flex items-center justify-between gap-3">
          <div>
            <div className="text-base font-extrabold leading-tight">
              {formatPrice(cartTotal, settings.currency)}
            </div>
            <div className="text-[11px] text-rose-100">
              {cartCount} {cartCount === 1 ? "artículo" : "artículos"}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold shadow cursor-pointer"
          >
            Ver pedido
          </button>
        </div>
      )}
    </div>
  );
}

function ProductCard({
  product,
  isFav,
  currency,
  measureLabel,
  cartQty,
  onIncrement,
  onDecrement,
  onToggleFavorite,
  onQuickView,
}) {
  const hasPromoDivisa =
    product.divisaPrice != null || product.wholesaleDivisaPrice != null;

  return (
    <article className="bg-white border border-rose-200/80 hover:border-rose-400 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition flex flex-col">
      <div
        onClick={() => onQuickView(product)}
        className="relative aspect-[4/3] bg-rose-50/40 overflow-hidden cursor-pointer group"
      >
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-rose-300 text-xs">
            Sin foto
          </div>
        )}

        <div className="absolute top-2.5 left-2.5 flex gap-1.5 flex-wrap">
          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/95 text-rose-700 border border-rose-200 shadow-sm">
            {product.productType === "PERFUME"
              ? "Perfume"
              : product.productType === "ROPA"
              ? "Ropa"
              : "Belleza"}
          </span>
          {product.gender && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#1f1126]/85 text-white">
              {product.gender}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(product.id);
          }}
          className="absolute top-2.5 right-2.5 h-8 w-8 rounded-full bg-white/95 border border-rose-100 flex items-center justify-center shadow-sm cursor-pointer"
        >
          <Heart
            className={`h-4 w-4 ${
              isFav ? "fill-rose-500 text-rose-500" : "text-slate-500"
            }`}
          />
        </button>
      </div>

      <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2.5">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
            <span className="text-rose-600 font-mono">
              {product.referenceCode ||
                String(product.id).padStart(4, "0")}
            </span>
            <span className="text-slate-400 font-medium">
              {product.brand?.name} · {product.category?.name}
            </span>
          </div>
          <h3
            onClick={() => onQuickView(product)}
            className="font-extrabold text-sm text-[#1f1126] uppercase line-clamp-2 cursor-pointer hover:text-rose-600"
          >
            {product.name}
          </h3>
        </div>

        {(product.sizes?.length > 0 || product.colors?.length > 0) && (
          <div className="space-y-1">
            {product.sizes && product.sizes.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[10px] text-slate-400 mr-0.5">
                  {measureLabel}:
                </span>
                {product.sizes.slice(0, 5).map((s) => (
                  <span
                    key={s.id}
                    className="text-[10px] px-1.5 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 font-semibold"
                  >
                    {s.name}
                  </span>
                ))}
              </div>
            )}

            {product.colors && product.colors.length > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-slate-400">Colores:</span>
                {product.colors.slice(0, 6).map((c) => (
                  <span
                    key={c.id}
                    title={c.name}
                    className="h-3 w-3 rounded-full border border-black/20"
                    style={{ backgroundColor: c.hexCode || "#000" }}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Bloque de precios estilo PROMO DIVISAS / MAYOR / DETAL / BCV */}
        <div className="pt-2 border-t border-rose-100 space-y-1">
          {hasPromoDivisa && (
            <div className="text-xs sm:text-[13px] font-extrabold text-emerald-600 uppercase tracking-wide">
              PROMO DIVISAS
            </div>
          )}

          {(product.wholesaleDivisaPrice != null ||
            product.wholesalePrice != null) && (
            <div>
              <div className="text-[13px] font-extrabold text-emerald-700">
                MAYOR ·{" "}
                {formatPrice(
                  product.wholesaleDivisaPrice ?? product.wholesalePrice,
                  currency
                )}
                <span className="text-[10px] font-normal text-slate-400 ml-1">
                  ({product.wholesaleMinQty || 3}+)
                </span>
              </div>
              {product.wholesalePrice != null && (
                <div className="text-[11px] text-slate-500">
                  BCV {formatPrice(product.wholesalePrice, currency)}
                </div>
              )}
            </div>
          )}

          <div>
            <div className="text-[13px] font-extrabold text-emerald-700">
              DETAL ·{" "}
              {formatPrice(product.divisaPrice ?? product.price, currency)}
            </div>
            <div className="text-[11px] text-slate-500">
              BCV {formatPrice(product.price, currency)}
            </div>
          </div>
        </div>

        {/* Botones - 0 + directo en la tarjeta */}
        <div className="flex items-center justify-between bg-rose-50/90 border border-rose-100 rounded-xl p-1">
          <button
            type="button"
            onClick={onDecrement}
            disabled={cartQty === 0}
            className="h-8 w-8 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white flex items-center justify-center font-bold cursor-pointer"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="text-sm font-extrabold text-[#1f1126]">
            {cartQty}
          </span>
          <button
            type="button"
            onClick={onIncrement}
            className="h-8 w-8 rounded-lg bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center font-bold cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
