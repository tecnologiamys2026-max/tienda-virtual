import "./globals.css";

export const metadata = {
  title: "Tienda Virtual · Moda, Ropa & Perfumería",
  description:
    "Catálogo en línea de ropa y perfumería. Elige tu talla o tamaño, arma tu carrito y haz tu pedido por WhatsApp.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className="antialiased">{children}</body>
    </html>
  );
}
