import "./globals.css";

export const metadata = {
  title: "EMESHOP · Moda, Belleza & Perfumería",
  description:
    "Catálogo en línea de ropa, maquillaje, carteras, accesorios y perfumería. Elige tu talla o tamaño y haz tu pedido por WhatsApp.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className="antialiased">{children}</body>
    </html>
  );
}
