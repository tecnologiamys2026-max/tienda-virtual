"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Toaster, toast } from "react-hot-toast";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Lock,
  Package,
  Palette,
  Pencil,
  Plus,
  Ruler,
  Settings,
  ShoppingCart,
  Store,
  Tag,
  Trash2,
} from "lucide-react";

const EMPTY_PRODUCT = {
  id: null,
  referenceCode: "",
  name: "",
  description: "",
  price: "",
  divisaPrice: "",
  wholesalePrice: "",
  wholesaleDivisaPrice: "",
  wholesaleMinQty: "3",
  costPrice: "0",
  stock: "1",
  gender: "Dama",
  productType: "ROPA",
  measurementType: "TALLA",
  brandId: "",
  categoryId: "",
  isAvailable: true,
  sizeIds: [],
  colorIds: [],
  imageFile: null,
  imageUrl: "",
};

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [expectedPassword, setExpectedPassword] = useState("admin123");

  const [activeTab, setActiveTab] = useState("products");
  const [products, setProducts] = useState([]);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [sizes, setSizes] = useState([]);
  const [colors, setColors] = useState([]);
  const [orders, setOrders] = useState([]);
  const [settings, setSettings] = useState({
    storeName: "EMESHOP",
    storeSubtitle: "Ropa, Belleza, Carteras & Perfumería",
    currency: "USD",
    bcvRate: "52.50",
    wholesaleMinQty: "3",
    paymentMethods:
      "Pago Móvil (BCV), Transferencia Bs, Binance USDT, Zelle, Divisas en Efectivo",
    whatsapp: "",
    adminPassword: "admin123",
  });

  // Product Form
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [savingProduct, setSavingProduct] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [quickMeasureName, setQuickMeasureName] = useState("");

  // Catalog CRUD states
  const [newBrandName, setNewBrandName] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newSizeName, setNewSizeName] = useState("");
  const [newSizeType, setNewSizeType] = useState("TALLA");
  const [newColorName, setNewColorName] = useState("");
  const [newColorHex, setNewColorHex] = useState("#000000");

  // POS Sale state
  const [posItems, setPosItems] = useState([]);
  const [posProductId, setPosProductId] = useState("");
  const [posSize, setPosSize] = useState("");
  const [posColor, setPosColor] = useState("");
  const [posQty, setPosQty] = useState(1);
  const [posCustomerName, setPosCustomerName] = useState("");
  const [posCustomerPhone, setPosCustomerPhone] = useState("");
  const [posPayment, setPosPayment] = useState("EFECTIVO");

  const loadAllData = useCallback(async () => {
    const [pRes, bRes, cRes, sRes, colRes, oRes, cfgRes] = await Promise.all([
      fetch("/api/products"),
      fetch("/api/brands"),
      fetch("/api/categories"),
      fetch("/api/sizes"),
      fetch("/api/colors"),
      fetch("/api/orders"),
      fetch("/api/settings"),
    ]);

    const [p, b, c, s, col, o, cfg] = await Promise.all([
      pRes.ok ? pRes.json() : [],
      bRes.ok ? bRes.json() : [],
      cRes.ok ? cRes.json() : [],
      sRes.ok ? sRes.json() : [],
      colRes.ok ? colRes.json() : [],
      oRes.ok ? oRes.json() : [],
      cfgRes.ok ? cfgRes.json() : {},
    ]);

    if (Array.isArray(p)) setProducts(p);
    if (Array.isArray(b)) {
      setBrands(b);
      setProductForm((prev) => ({
        ...prev,
        brandId: prev.brandId || (b[0]?.id ? String(b[0].id) : ""),
      }));
    }
    if (Array.isArray(c)) {
      setCategories(c);
      setProductForm((prev) => ({
        ...prev,
        categoryId: prev.categoryId || (c[0]?.id ? String(c[0].id) : ""),
      }));
    }
    if (Array.isArray(s)) setSizes(s);
    if (Array.isArray(col)) setColors(col);
    if (Array.isArray(o)) setOrders(o);
    if (cfg && typeof cfg === "object") {
      setSettings((prev) => ({
        storeName: cfg.storeName || prev.storeName,
        storeSubtitle: cfg.storeSubtitle || prev.storeSubtitle,
        currency: cfg.currency || prev.currency,
        bcvRate: cfg.bcvRate || prev.bcvRate,
        wholesaleMinQty: cfg.wholesaleMinQty || prev.wholesaleMinQty,
        paymentMethods: cfg.paymentMethods || prev.paymentMethods,
        whatsapp: cfg.whatsapp || "",
        adminPassword: cfg.adminPassword || "admin123",
      }));
      if (cfg.wholesaleMinQty) {
        setProductForm((prev) =>
          prev.id
            ? prev
            : { ...prev, wholesaleMinQty: String(cfg.wholesaleMinQty) }
        );
      }
      if (cfg.adminPassword) setExpectedPassword(cfg.adminPassword);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/settings")
      .then((r) => (r.ok ? r.json() : {}))
      .then((cfg) => {
        if (!active) return;
        if (cfg?.adminPassword) setExpectedPassword(cfg.adminPassword);
        if (cfg?.storeName) {
          setSettings((prev) => ({ ...prev, ...cfg }));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  function handleLogin(e) {
    e.preventDefault();
    if (passwordInput === expectedPassword) {
      setIsAuthenticated(true);
      loadAllData();
    } else {
      toast.error("Contraseña incorrecta");
    }
  }

  function handleProductTypeChange(type) {
    const defaultMeasure =
      type === "PERFUME" ? "TAMANO" : type === "ROPA" ? "TALLA" : "NINGUNA";
    setProductForm((prev) => ({
      ...prev,
      productType: type,
      measurementType: defaultMeasure,
      sizeIds: [],
    }));
  }

  function handleMeasurementTypeChange(mType) {
    setProductForm((prev) => ({
      ...prev,
      measurementType: mType,
      sizeIds: [],
    }));
  }

  function toggleSizeId(id) {
    setProductForm((prev) => ({
      ...prev,
      sizeIds: prev.sizeIds.includes(id)
        ? prev.sizeIds.filter((s) => s !== id)
        : [...prev.sizeIds, id],
    }));
  }

  function toggleColorId(id) {
    setProductForm((prev) => ({
      ...prev,
      colorIds: prev.colorIds.includes(id)
        ? prev.colorIds.filter((c) => c !== id)
        : [...prev.colorIds, id],
    }));
  }

  async function handleQuickAddMeasure() {
    if (!quickMeasureName.trim()) return;
    const mType =
      productForm.measurementType === "TAMANO" ? "TAMANO" : "TALLA";
    const res = await fetch("/api/sizes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: quickMeasureName.trim(), type: mType }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "No se pudo crear la medida");
      return;
    }
    setSizes((prev) => [...prev, data]);
    setProductForm((prev) => ({
      ...prev,
      sizeIds: [...prev.sizeIds, data.id],
    }));
    setQuickMeasureName("");
    toast.success(`Medida "${data.name}" agregada`);
  }

  async function handleSaveProduct(e) {
    e.preventDefault();
    if (!productForm.name.trim() || !productForm.price || !productForm.brandId || !productForm.categoryId) {
      toast.error("Nombre, precio, marca y categoría son obligatorios");
      return;
    }
    setSavingProduct(true);
    try {
      const fd = new FormData();
      if (productForm.id) fd.append("id", String(productForm.id));
      fd.append("referenceCode", productForm.referenceCode.trim());
      fd.append("name", productForm.name.trim());
      fd.append("description", productForm.description || "");
      fd.append("price", String(productForm.price));
      if (productForm.divisaPrice) {
        fd.append("divisaPrice", String(productForm.divisaPrice));
      }
      if (productForm.wholesalePrice) {
        fd.append("wholesalePrice", String(productForm.wholesalePrice));
        fd.append("wholesaleMinQty", String(productForm.wholesaleMinQty || "3"));
      }
      if (productForm.wholesaleDivisaPrice) {
        fd.append(
          "wholesaleDivisaPrice",
          String(productForm.wholesaleDivisaPrice)
        );
      }
      fd.append("costPrice", String(productForm.costPrice || "0"));
      fd.append("stock", String(productForm.stock || "0"));
      fd.append("gender", productForm.gender);
      fd.append("productType", productForm.productType);
      fd.append("measurementType", productForm.measurementType);
      fd.append("brandId", String(productForm.brandId));
      fd.append("categoryId", String(productForm.categoryId));
      fd.append("isAvailable", String(productForm.isAvailable));
      if (productForm.measurementType !== "NINGUNA") {
        productForm.sizeIds.forEach((id) => fd.append("sizeIds", String(id)));
      }
      productForm.colorIds.forEach((id) => fd.append("colorIds", String(id)));
      if (productForm.imageFile) {
        fd.append("image", productForm.imageFile);
      }

      const res = await fetch("/api/products", {
        method: productForm.id ? "PUT" : "POST",
        body: fd,
      });

      if (!res.ok) {
        const err = await res.json();
        toast.error(err.error || "Error al guardar producto");
        return;
      }

      toast.success(productForm.id ? "Producto actualizado" : "Producto creado");
      setProductForm({
        ...EMPTY_PRODUCT,
        brandId: brands[0]?.id ? String(brands[0].id) : "",
        categoryId: categories[0]?.id ? String(categories[0].id) : "",
      });
      await loadAllData();
    } finally {
      setSavingProduct(false);
    }
  }

  function startEditProduct(p) {
    setProductForm({
      id: p.id,
      referenceCode: p.referenceCode || "",
      name: p.name,
      description: p.description || "",
      price: String(p.price),
      divisaPrice: p.divisaPrice != null ? String(p.divisaPrice) : "",
      wholesalePrice: p.wholesalePrice != null ? String(p.wholesalePrice) : "",
      wholesaleDivisaPrice:
        p.wholesaleDivisaPrice != null ? String(p.wholesaleDivisaPrice) : "",
      wholesaleMinQty: String(p.wholesaleMinQty || "3"),
      costPrice: String(p.costPrice ?? "0"),
      stock: String(p.stock ?? "0"),
      gender: p.gender || "Dama",
      productType: p.productType || "ROPA",
      measurementType: p.measurementType || "TALLA",
      brandId: String(p.brandId),
      categoryId: String(p.categoryId),
      isAvailable: Boolean(p.isAvailable),
      sizeIds: (p.sizes || []).map((s) => s.id),
      colorIds: (p.colors || []).map((c) => c.id),
      imageFile: null,
      imageUrl: p.imageUrl || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDeleteProduct(id) {
    if (!window.confirm("¿Eliminar este producto?")) return;
    const res = await fetch("/api/products", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      toast.success("Producto eliminado");
      await loadAllData();
    }
  }

  async function handleCreateBrand(e) {
    e.preventDefault();
    if (!newBrandName.trim()) return;
    const res = await fetch("/api/brands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newBrandName.trim() }),
    });
    if (res.ok) {
      setNewBrandName("");
      toast.success("Marca creada");
      await loadAllData();
    } else {
      const err = await res.json();
      toast.error(err.error || "Error");
    }
  }

  async function handleDeleteBrand(id) {
    const res = await fetch("/api/brands", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      toast.success("Marca eliminada");
      await loadAllData();
    } else {
      const err = await res.json();
      toast.error(err.error || "Error");
    }
  }

  async function handleCreateCategory(e) {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCategoryName.trim() }),
    });
    if (res.ok) {
      setNewCategoryName("");
      toast.success("Categoría creada");
      await loadAllData();
    } else {
      const err = await res.json();
      toast.error(err.error || "Error");
    }
  }

  async function handleDeleteCategory(id) {
    const res = await fetch("/api/categories", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      toast.success("Categoría eliminada");
      await loadAllData();
    } else {
      const err = await res.json();
      toast.error(err.error || "Error");
    }
  }

  async function handleCreateSize(e) {
    e.preventDefault();
    if (!newSizeName.trim()) return;
    const res = await fetch("/api/sizes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newSizeName.trim(), type: newSizeType }),
    });
    if (res.ok) {
      setNewSizeName("");
      toast.success("Medida creada");
      await loadAllData();
    } else {
      const err = await res.json();
      toast.error(err.error || "Error");
    }
  }

  async function handleDeleteSize(id) {
    const res = await fetch("/api/sizes", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      toast.success("Medida eliminada");
      await loadAllData();
    }
  }

  async function handleCreateColor(e) {
    e.preventDefault();
    if (!newColorName.trim()) return;
    const res = await fetch("/api/colors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newColorName.trim(), hexCode: newColorHex }),
    });
    if (res.ok) {
      setNewColorName("");
      toast.success("Color creado");
      await loadAllData();
    } else {
      const err = await res.json();
      toast.error(err.error || "Error");
    }
  }

  async function handleDeleteColor(id) {
    const res = await fetch("/api/colors", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      toast.success("Color eliminado");
      await loadAllData();
    }
  }

  function handleAddPosItem() {
    const prod = products.find((p) => String(p.id) === String(posProductId));
    if (!prod) return;
    setPosItems((prev) => [
      ...prev,
      {
        productId: prod.id,
        name: prod.name,
        price: Number(prod.price),
        quantity: Number(posQty) || 1,
        selectedSize: posSize || null,
        selectedColor: posColor || null,
      },
    ]);
    setPosSize("");
    setPosColor("");
    setPosQty(1);
  }

  async function handleCreateOrder(e) {
    e.preventDefault();
    if (posItems.length === 0) {
      toast.error("Agrega al menos un producto a la venta");
      return;
    }
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: posCustomerName.trim() || "Cliente Mostrador",
        customerPhone: posCustomerPhone.trim(),
        paymentMethod: posPayment,
        items: posItems,
        status: "COMPLETED",
      }),
    });
    if (res.ok) {
      toast.success("Venta registrada y stock actualizado");
      setPosItems([]);
      setPosCustomerName("");
      setPosCustomerPhone("");
      await loadAllData();
    } else {
      toast.error("Error al registrar la venta");
    }
  }

  async function handleUpdateOrderStatus(id, status) {
    const res = await fetch("/api/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      toast.success(
        status === "COMPLETED"
          ? "Pedido procesado y stock descontado"
          : "Estado del pedido actualizado"
      );
      await loadAllData();
    } else {
      toast.error("Error al actualizar el pedido");
    }
  }

  async function handleDeleteOrder(id) {
    if (!window.confirm("¿Eliminar este pedido del historial?")) return;
    const res = await fetch("/api/orders", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      toast.success("Pedido eliminado");
      await loadAllData();
    }
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      setExpectedPassword(settings.adminPassword);
      toast.success("Configuración guardada");
    } else {
      toast.error("Error al guardar configuración");
    }
  }

  const sizesForCurrentType = useMemo(() => {
    if (productForm.measurementType === "NINGUNA") return [];
    return sizes.filter((s) => s.type === productForm.measurementType);
  }, [sizes, productForm.measurementType]);

  const filteredAdminProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.brand?.name || "").toLowerCase().includes(q) ||
        (p.category?.name || "").toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  const selectedPosProduct = products.find(
    (p) => String(p.id) === String(posProductId)
  );

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#faf7f9] flex items-center justify-center p-4">
        <Toaster position="top-center" />
        <form
          onSubmit={handleLogin}
          className="bg-white border border-rose-100 rounded-2xl max-w-sm w-full p-6 shadow-lg space-y-4"
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#1f1126] text-amber-300 flex items-center justify-center">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-[#1f1126]">
                Panel Administrativo
              </h1>
              <p className="text-xs text-slate-500">{settings.storeName}</p>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-500 mb-1">
              Contraseña de acceso (por defecto: admin123)
            </label>
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Ingresa tu contraseña..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-fuchsia-500"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#1f1126] hover:bg-fuchsia-800 text-white text-sm font-semibold cursor-pointer"
          >
            Entrar al Panel
          </button>

          <Link
            href="/"
            className="block text-center text-xs text-slate-500 hover:text-fuchsia-700"
          >
            ← Volver a la tienda
          </Link>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf7f9] text-[#1f1126]">
      <Toaster position="top-center" />

      {/* Topbar */}
      <header className="bg-white border-b border-rose-100 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Store className="h-5 w-5 text-fuchsia-700" />
            <div>
              <h1 className="text-base font-bold text-[#1f1126]">
                Admin · {settings.storeName}
              </h1>
              <p className="text-xs text-slate-500">
                Ropa, Perfumería, Medidas, Stock y Ventas
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Ver Tienda Pública
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Tabs */}
        <nav className="flex flex-wrap gap-2">
          {[
            { id: "products", label: "Productos", icon: Package },
            { id: "measures", label: "Tallas, Tamaños (ml) y Colores", icon: Ruler },
            { id: "catalogs", label: "Marcas y Categorías", icon: Tag },
            { id: "orders", label: "Ventas y Pedidos", icon: ShoppingCart },
            { id: "settings", label: "Configuración / Nombre Local", icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-[#1f1126] text-white shadow-sm"
                    : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* TAB 1: PRODUCTS */}
        {activeTab === "products" && (
          <div className="space-y-6">
            <form
              onSubmit={handleSaveProduct}
              className="bg-white border border-rose-100 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">
                  {productForm.id ? "Editar Producto" : "Nuevo Producto"}
                </h2>
                {productForm.id && (
                  <button
                    type="button"
                    onClick={() =>
                      setProductForm({
                        ...EMPTY_PRODUCT,
                        brandId: brands[0]?.id ? String(brands[0].id) : "",
                        categoryId: categories[0]?.id
                          ? String(categories[0].id)
                          : "",
                      })
                    }
                    className="text-xs text-rose-600 hover:underline cursor-pointer"
                  >
                    Cancelar edición
                  </button>
                )}
              </div>

              {(brands.length === 0 || categories.length === 0) && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  Primero crea al menos una <strong>Marca</strong> y una{" "}
                  <strong>Categoría</strong> en la pestaña{" "}
                  <button
                    type="button"
                    onClick={() => setActiveTab("catalogs")}
                    className="underline font-semibold cursor-pointer"
                  >
                    Marcas y Categorías
                  </button>
                  .
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    Referencia (ej: 03)
                  </label>
                  <input
                    type="text"
                    value={productForm.referenceCode}
                    onChange={(e) =>
                      setProductForm((p) => ({
                        ...p,
                        referenceCode: e.target.value,
                      }))
                    }
                    placeholder="Ej: REF-03"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-500 mb-1">
                    Nombre del producto *
                  </label>
                  <input
                    required
                    type="text"
                    value={productForm.name}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="Ej: Vestido Satinado / Perfume Sauvage"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    Tipo de Producto *
                  </label>
                  <select
                    value={productForm.productType}
                    onChange={(e) => handleProductTypeChange(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="ROPA">Ropa / Moda</option>
                    <option value="PERFUME">Perfume / Fragancia</option>
                    <option value="OTRO">Otro / Accesorio</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    Tipo de Medida *
                  </label>
                  <select
                    value={productForm.measurementType}
                    onChange={(e) =>
                      handleMeasurementTypeChange(e.target.value)
                    }
                    className="w-full px-3 py-2 rounded-xl border border-fuchsia-300 bg-fuchsia-50/40 text-sm font-medium"
                  >
                    <option value="TALLA">Talla (XS, S, M, L, XL...)</option>
                    <option value="TAMANO">Tamaño / Volumen (ml, oz...)</option>
                    <option value="NINGUNA">Sin medida</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    Marca *
                  </label>
                  <select
                    value={productForm.brandId}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, brandId: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    Categoría *
                  </label>
                  <select
                    value={productForm.categoryId}
                    onChange={(e) =>
                      setProductForm((p) => ({
                        ...p,
                        categoryId: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    Género
                  </label>
                  <select
                    value={productForm.gender}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, gender: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="Dama">Dama</option>
                    <option value="Caballero">Caballero</option>
                    <option value="Unisex">Unisex</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    Precio Venta ($) *
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    value={productForm.price}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, price: e.target.value }))
                    }
                    placeholder="0.00"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                  {productForm.price && Number(settings.bcvRate) > 0 && (
                    <span className="block text-[10px] text-emerald-700 font-semibold mt-0.5">
                      ≈ Bs.{" "}
                      {(
                        Number(productForm.price) * Number(settings.bcvRate)
                      ).toLocaleString("es-VE", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{" "}
                      (BCV)
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    Costo
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={productForm.costPrice}
                    onChange={(e) =>
                      setProductForm((p) => ({
                        ...p,
                        costPrice: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    Stock
                  </label>
                  <input
                    type="number"
                    value={productForm.stock}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, stock: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              {/* Oferta Divisa & Precio al Mayor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-emerald-50/60 border border-emerald-200/80 rounded-xl p-3.5">
                <div>
                  <label className="block text-xs font-semibold text-emerald-900 mb-1">
                    Detal en Divisa ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={productForm.divisaPrice}
                    onChange={(e) =>
                      setProductForm((p) => ({
                        ...p,
                        divisaPrice: e.target.value,
                      }))
                    }
                    placeholder="Ej: 14.71"
                    className="w-full px-3 py-1.5 rounded-lg border border-emerald-200 bg-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-emerald-900 mb-1">
                    Mayor en Divisa ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={productForm.wholesaleDivisaPrice}
                    onChange={(e) =>
                      setProductForm((p) => ({
                        ...p,
                        wholesaleDivisaPrice: e.target.value,
                      }))
                    }
                    placeholder="Ej: 11.44"
                    className="w-full px-3 py-1.5 rounded-lg border border-emerald-200 bg-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mayor BCV ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={productForm.wholesalePrice}
                    onChange={(e) =>
                      setProductForm((p) => ({
                        ...p,
                        wholesalePrice: e.target.value,
                      }))
                    }
                    placeholder="Opcional"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mínimo unidades al Mayor
                  </label>
                  <input
                    type="number"
                    min={2}
                    value={productForm.wholesaleMinQty}
                    onChange={(e) =>
                      setProductForm((p) => ({
                        ...p,
                        wholesaleMinQty: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-sm"
                  />
                </div>
              </div>

              {/* Dynamic Measurement Selector */}
              {productForm.measurementType !== "NINGUNA" && (
                <div className="bg-rose-50/60 border border-rose-200/70 rounded-xl p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1f1126]">
                      {productForm.measurementType === "TAMANO"
                        ? "Selecciona los Tamaños disponibles (ej: 50 ml, 100 ml):"
                        : "Selecciona las Tallas disponibles (ej: S, M, L, XL):"}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={quickMeasureName}
                        onChange={(e) => setQuickMeasureName(e.target.value)}
                        placeholder={
                          productForm.measurementType === "TAMANO"
                            ? "Nuevo ej: 75 ml"
                            : "Nueva ej: XXL"
                        }
                        className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleQuickAddMeasure}
                        className="px-2.5 py-1 rounded-lg bg-[#1f1126] text-white text-xs cursor-pointer"
                      >
                        + Crear
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {sizesForCurrentType.map((s) => {
                      const active = productForm.sizeIds.includes(s.id);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => toggleSizeId(s.id)}
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                            active
                              ? "bg-[#1f1126] text-white border-[#1f1126]"
                              : "bg-white text-slate-700 border-slate-200"
                          }`}
                        >
                          {active && <Check className="h-3 w-3 text-amber-300" />}
                          {s.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Colors Selector */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
                <span className="block text-xs font-semibold text-slate-700">
                  Colores disponibles (opcional, ideal para ropa):
                </span>
                <div className="flex flex-wrap gap-2">
                  {colors.map((c) => {
                    const active = productForm.colorIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleColorId(c.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition cursor-pointer ${
                          active
                            ? "bg-[#1f1126] text-white border-[#1f1126]"
                            : "bg-white text-slate-700 border-slate-200"
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-black/20"
                          style={{ backgroundColor: c.hexCode || "#000" }}
                        />
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    Descripción / Notas aromáticas / Tela
                  </label>
                  <textarea
                    rows={2}
                    value={productForm.description}
                    onChange={(e) =>
                      setProductForm((p) => ({
                        ...p,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Detalles del producto..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-xs text-slate-500">
                    Imagen del producto (se sube a Cloudinary si está configurado)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      setProductForm((p) => ({
                        ...p,
                        imageFile: e.target.files?.[0] || null,
                      }))
                    }
                    className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-rose-50 file:text-rose-700 file:font-semibold"
                  />
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={productForm.isAvailable}
                      onChange={(e) =>
                        setProductForm((p) => ({
                          ...p,
                          isAvailable: e.target.checked,
                        }))
                      }
                    />
                    Visible en la tienda pública
                  </label>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-fuchsia-700 text-white text-sm font-semibold shadow cursor-pointer disabled:opacity-50"
                >
                  {savingProduct
                    ? "Guardando..."
                    : productForm.id
                    ? "Actualizar Producto"
                    : "Guardar Producto"}
                </button>
              </div>
            </form>

            {/* Product List */}
            <div className="bg-white border border-rose-100 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-bold">
                  Inventario ({filteredAdminProducts.length})
                </h3>
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Buscar producto..."
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs w-64"
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-500">
                      <th className="py-2 pr-3">Producto</th>
                      <th className="py-2 pr-3">Tipo / Medida</th>
                      <th className="py-2 pr-3">Precio</th>
                      <th className="py-2 pr-3">Stock</th>
                      <th className="py-2 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAdminProducts.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-2.5">
                            {p.imageUrl ? (
                              <img
                                src={p.imageUrl}
                                alt={p.name}
                                className="h-10 w-10 rounded-lg object-cover"
                              />
                            ) : (
                              <div className="h-10 w-10 rounded-lg bg-rose-50" />
                            )}
                            <div>
                              <p className="font-semibold text-[#1f1126]">
                                {p.referenceCode && (
                                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 mr-1.5">
                                    Ref: {p.referenceCode}
                                  </span>
                                )}
                                {p.name}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {p.brand?.name} · {p.category?.name}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <span className="font-medium">
                            {p.productType} ({p.measurementType})
                          </span>
                          {p.sizes?.length > 0 && (
                            <p className="text-[11px] text-slate-500">
                              {p.sizes.map((s) => s.name).join(", ")}
                            </p>
                          )}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span className="font-semibold">
                            ${Number(p.price).toFixed(2)}
                          </span>
                          {p.divisaPrice != null && (
                            <p className="text-[10px] text-emerald-700 font-medium">
                              Divisa: ${Number(p.divisaPrice).toFixed(2)}
                            </p>
                          )}
                          {p.wholesalePrice != null && (
                            <p className="text-[10px] text-fuchsia-700 font-medium">
                              Mayor ({p.wholesaleMinQty}+): $
                              {Number(p.wholesalePrice).toFixed(2)}
                            </p>
                          )}
                        </td>
                        <td className="py-2.5 pr-3">{p.stock} uds</td>
                        <td className="py-2.5 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => startEditProduct(p)}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p.id)}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: MEASURES & COLORS */}
        {activeTab === "measures" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-rose-100 rounded-2xl p-5 shadow-sm space-y-4">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <Ruler className="h-4 w-4 text-fuchsia-700" />
                Tallas (Ropa) y Tamaños (Perfumes ml)
              </h2>

              <form onSubmit={handleCreateSize} className="flex gap-2">
                <select
                  value={newSizeType}
                  onChange={(e) => setNewSizeType(e.target.value)}
                  className="px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value="TALLA">Talla (Ropa)</option>
                  <option value="TAMANO">Tamaño (ml/oz)</option>
                </select>
                <input
                  type="text"
                  value={newSizeName}
                  onChange={(e) => setNewSizeName(e.target.value)}
                  placeholder={
                    newSizeType === "TAMANO" ? "Ej: 100 ml" : "Ej: M, XL, 32"
                  }
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-[#1f1126] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </form>

              <div className="space-y-3">
                <div>
                  <p className="text-[11px] font-semibold text-slate-500 uppercase mb-1.5">
                    Tallas de Ropa
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {sizes
                      .filter((s) => s.type === "TALLA")
                      .map((s) => (
                        <span
                          key={s.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-medium"
                        >
                          {s.name}
                          <button
                            type="button"
                            onClick={() => handleDeleteSize(s.id)}
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-semibold text-slate-500 uppercase mb-1.5">
                    Tamaños / Volúmenes (Perfumes)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {sizes
                      .filter((s) => s.type === "TAMANO")
                      .map((s) => (
                        <span
                          key={s.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 text-xs font-medium"
                        >
                          {s.name}
                          <button
                            type="button"
                            onClick={() => handleDeleteSize(s.id)}
                            className="text-rose-400 hover:text-rose-700 cursor-pointer"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-rose-100 rounded-2xl p-5 shadow-sm space-y-4">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <Palette className="h-4 w-4 text-fuchsia-700" />
                Colores
              </h2>

              <form onSubmit={handleCreateColor} className="flex gap-2">
                <input
                  type="color"
                  value={newColorHex}
                  onChange={(e) => setNewColorHex(e.target.value)}
                  className="h-9 w-10 rounded-lg border border-slate-200 cursor-pointer"
                />
                <input
                  type="text"
                  value={newColorName}
                  onChange={(e) => setNewColorName(e.target.value)}
                  placeholder="Ej: Vino, Beige, Negro..."
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-[#1f1126] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </form>

              <div className="flex flex-wrap gap-2">
                {colors.map((c) => (
                  <span
                    key={c.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-xs"
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-black/20"
                      style={{ backgroundColor: c.hexCode || "#000" }}
                    />
                    {c.name}
                    <button
                      type="button"
                      onClick={() => handleDeleteColor(c.id)}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: BRANDS & CATEGORIES */}
        {activeTab === "catalogs" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-rose-100 rounded-2xl p-5 shadow-sm space-y-4">
              <h2 className="text-sm font-bold">Marcas</h2>
              <form onSubmit={handleCreateBrand} className="flex gap-2">
                <input
                  type="text"
                  value={newBrandName}
                  onChange={(e) => setNewBrandName(e.target.value)}
                  placeholder="Ej: Zara, Carolina Herrera, Dior..."
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#1f1126] text-white text-xs font-semibold cursor-pointer"
                >
                  Agregar
                </button>
              </form>
              <div className="space-y-1.5">
                {brands.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 text-xs"
                  >
                    <span className="font-medium">{b.name}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteBrand(b.id)}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-rose-100 rounded-2xl p-5 shadow-sm space-y-4">
              <h2 className="text-sm font-bold">Categorías</h2>
              <form onSubmit={handleCreateCategory} className="flex gap-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Ej: Vestidos, Blusas, Perfumes Dama..."
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#1f1126] text-white text-xs font-semibold cursor-pointer"
                >
                  Agregar
                </button>
              </form>
              <div className="space-y-1.5">
                {categories.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 text-xs"
                  >
                    <span className="font-medium">{c.name}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(c.id)}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: ORDERS / POS */}
        {activeTab === "orders" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleCreateOrder}
              className="lg:col-span-5 bg-white border border-rose-100 rounded-2xl p-5 shadow-sm space-y-4"
            >
              <h2 className="text-sm font-bold">Registrar Venta (POS)</h2>

              <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <select
                  value={posProductId}
                  onChange={(e) => {
                    setPosProductId(e.target.value);
                    setPosSize("");
                    setPosColor("");
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value="">Selecciona producto...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (${Number(p.price).toFixed(2)} · Stock: {p.stock})
                    </option>
                  ))}
                </select>

                {selectedPosProduct && (
                  <div className="grid grid-cols-3 gap-2">
                    {selectedPosProduct.sizes?.length > 0 && (
                      <select
                        value={posSize}
                        onChange={(e) => setPosSize(e.target.value)}
                        className="px-2 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                      >
                        <option value="">Medida...</option>
                        {selectedPosProduct.sizes.map((s) => (
                          <option key={s.id} value={s.name}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    )}
                    {selectedPosProduct.colors?.length > 0 && (
                      <select
                        value={posColor}
                        onChange={(e) => setPosColor(e.target.value)}
                        className="px-2 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                      >
                        <option value="">Color...</option>
                        {selectedPosProduct.colors.map((c) => (
                          <option key={c.id} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    )}
                    <input
                      type="number"
                      min={1}
                      value={posQty}
                      onChange={(e) => setPosQty(e.target.value)}
                      className="px-2 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleAddPosItem}
                  className="w-full py-1.5 rounded-lg bg-[#1f1126] text-white text-xs font-medium cursor-pointer"
                >
                  + Agregar a la venta
                </button>
              </div>

              {posItems.length > 0 && (
                <div className="space-y-1.5">
                  {posItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between text-xs bg-rose-50/50 px-3 py-1.5 rounded-lg"
                    >
                      <span>
                        {item.name}{" "}
                        {[item.selectedSize, item.selectedColor]
                          .filter(Boolean)
                          .join(" · ")}{" "}
                        x{item.quantity}
                      </span>
                      <span className="font-semibold">
                        ${(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={posCustomerName}
                  onChange={(e) => setPosCustomerName(e.target.value)}
                  placeholder="Nombre cliente"
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <input
                  type="text"
                  value={posCustomerPhone}
                  onChange={(e) => setPosCustomerPhone(e.target.value)}
                  placeholder="Teléfono"
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <select
                value={posPayment}
                onChange={(e) => setPosPayment(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              >
                <option value="EFECTIVO">Efectivo</option>
                <option value="TRANSFERENCIA">Transferencia</option>
                <option value="TARJETA">Tarjeta</option>
              </select>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
              >
                Cobrar y Descontar Inventario
              </button>
            </form>

            <div className="lg:col-span-7 bg-white border border-rose-100 rounded-2xl p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold">
                  Historial de Pedidos ({orders.length})
                </h2>
                {orders.some((o) => o.status === "PENDING") && (
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                    Pendientes:{" "}
                    {orders.filter((o) => o.status === "PENDING").length}
                  </span>
                )}
              </div>
              <div className="space-y-2.5 max-h-[540px] overflow-y-auto">
                {orders.length === 0 ? (
                  <p className="text-xs text-slate-400 py-8 text-center">
                    Aún no hay pedidos registrados.
                  </p>
                ) : (
                  orders.map((o) => (
                    <div
                      key={o.id}
                      className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                        o.status === "PENDING"
                          ? "border-amber-300 bg-amber-50/50"
                          : "border-slate-100 bg-slate-50/70"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span>
                            #{o.id} · {o.customerName || "Cliente"}
                          </span>
                          {o.customerPhone && (
                            <span className="text-[11px] font-normal text-slate-500">
                              ({o.customerPhone})
                            </span>
                          )}
                          <span className="text-[10px] px-2 py-0.5 rounded bg-slate-200/70 text-slate-700">
                            {o.paymentMethod || "WHATSAPP"}
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                              o.status === "PENDING"
                                ? "bg-amber-200 text-amber-900"
                                : o.status === "CANCELLED"
                                ? "bg-rose-100 text-rose-700"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {o.status === "PENDING"
                              ? "PENDIENTE"
                              : o.status === "CANCELLED"
                              ? "CANCELADO"
                              : "COMPLETADO"}
                          </span>
                        </div>
                        <span className="text-rose-700 font-bold">
                          ${Number(o.totalAmount).toFixed(2)}
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-600">
                        {(o.items || []).map((it) => (
                          <div key={it.id}>
                            • {it.product?.name} x{it.quantity}{" "}
                            {[it.selectedSize, it.selectedColor]
                              .filter(Boolean)
                              .join(" · ")}
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-slate-200/60">
                        {o.status === "PENDING" && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateOrderStatus(o.id, "COMPLETED")
                              }
                              className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Procesar y Completar
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateOrderStatus(o.id, "CANCELLED")
                              }
                              className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 text-[11px] font-medium cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteOrder(o.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                          title="Eliminar pedido"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: SETTINGS */}
        {activeTab === "settings" && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-white border border-rose-100 rounded-2xl p-6 shadow-sm max-w-xl space-y-4"
          >
            <h2 className="text-base font-bold">
              Configuración General de la Tienda
            </h2>

            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Nombre del Local / Tienda
              </label>
              <input
                type="text"
                value={settings.storeName}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, storeName: e.target.value }))
                }
                placeholder="Tienda Virtual"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Subtítulo / Eslogan
              </label>
              <input
                type="text"
                value={settings.storeSubtitle}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, storeSubtitle: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  WhatsApp para Pedidos (ej: 584144369930)
                </label>
                <input
                  type="text"
                  value={settings.whatsapp}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, whatsapp: e.target.value }))
                  }
                  placeholder="Ej: 584144369930"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-emerald-700 mb-1">
                  Tasa BCV del día (Bs por 1 USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={settings.bcvRate}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, bcvRate: e.target.value }))
                  }
                  placeholder="Ej: 52.50"
                  className="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50/40 text-sm font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-fuchsia-800 mb-1">
                  Cantidad mínima para Precio al Mayor (ej: 3)
                </label>
                <input
                  type="number"
                  min={2}
                  value={settings.wholesaleMinQty}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      wholesaleMinQty: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-fuchsia-200 bg-fuchsia-50/30 text-sm font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  Moneda base
                </label>
                <select
                  value={settings.currency}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, currency: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="USD">USD ($)</option>
                  <option value="DOP">DOP (RD$)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Métodos de Pago (separados por coma)
              </label>
              <input
                type="text"
                value={settings.paymentMethods}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, paymentMethods: e.target.value }))
                }
                placeholder="Pago Móvil (BCV), Transferencia Bs, Binance USDT, Zelle, Divisas en Efectivo"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Contraseña del Panel Admin
              </label>
              <input
                type="text"
                value={settings.adminPassword}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, adminPassword: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#1f1126] hover:bg-fuchsia-800 text-white text-sm font-semibold cursor-pointer"
            >
              Guardar Configuración
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
