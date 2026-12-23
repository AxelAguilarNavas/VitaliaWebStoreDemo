import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Catalog from './pages/Catalog.jsx';
import Product from './pages/Product.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import Confirmation from './pages/Confirmation.jsx';
import Orders from './pages/Orders.jsx';
import AdminDemo from './pages/AdminDemo.jsx';

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function NotFound() {
  return (
    <section className="container narrow center">
      <h1>Página no encontrada</h1>
      <p className="muted">La página que buscas no existe.</p>
      <Link className="btn" to="/">Volver al inicio</Link>
    </section>
  );
}

export default function App() {
  return (
    <Layout>
      <ScrollTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/catalogo" element={<Catalog />} />
        <Route path="/producto/:slug" element={<Product />} />
        <Route path="/carrito" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/confirmacion" element={<Confirmation />} />
        <Route path="/mis-pedidos" element={<Orders />} />
        <Route path="/admin-demo" element={<AdminDemo />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}
