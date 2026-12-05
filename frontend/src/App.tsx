import React, { useCallback, useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AlertCircle, MessageSquarePlus, RefreshCw } from "lucide-react";
import { fetchBootstrap, fetchCatalog } from "./api/client";
import { getShortlistItemKey, type CatalogProduct, type ShortlistItem, type SiteBootstrap } from "./types";
import { Header } from "./components/Header";
import { HomePage } from "./components/HomePage";
import { Footer } from "./components/Footer";
import { RfqDrawer } from "./components/RfqDrawer";
import { QuickRfqModal } from "./components/QuickRfqModal";
import { ProductsPage } from "./pages/ProductsPage";
import { ProductDetailPage } from "./pages/ProductDetailPage";
import { InfrastructurePage } from "./pages/InfrastructurePage";
import { ServicesPage } from "./pages/ServicesPage";
import { IndustriesPage } from "./pages/IndustriesPage";
import { AboutContactPage } from "./pages/AboutContactPage";
import { NotFoundPage } from "./pages/NotFoundPage";

const SHORTLIST_KEY = "matcut_rfq_shortlist_v1";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function AppShell() {
  const [bootstrap, setBootstrap] = useState<SiteBootstrap | null>(null);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loadError, setLoadError] = useState("");
  const [shortlist, setShortlist] = useState<ShortlistItem[]>(() => {
    try {
      const saved = localStorage.getItem(SHORTLIST_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];
      return parsed.map((item: ShortlistItem) => ({
        ...item,
        source_doctype: item.source_doctype || "Matcut Product",
        source_name: item.source_name || item.product,
      }));
    } catch {
      return [];
    }
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [quickModal, setQuickModal] = useState<{
    open: boolean;
    type: string;
    product?: CatalogProduct | null;
  }>({ open: false, type: "Product RFQ", product: null });

  useEffect(() => {
    try {
      localStorage.setItem(SHORTLIST_KEY, JSON.stringify(shortlist));
    } catch {
      // ignore storage errors
    }
  }, [shortlist]);

  const loadPortalData = useCallback(() => {
    setLoadError("");
    Promise.all([fetchBootstrap(), fetchCatalog()])
      .then(([boot, cat]) => {
        setBootstrap(boot);
        setProducts(cat.products);
        // Silently drop deleted/unpublished items from saved shortlist
        const validKeys = new Set(cat.products.map((p) => getShortlistItemKey(p)));
        setShortlist((prev) => {
          const next = prev.filter((item) => validKeys.has(getShortlistItemKey(item)));
          return next.length === prev.length ? prev : next;
        });
      })
      .catch((err) => {
        console.error("Failed to initialize MATCUT portal:", err);
        setLoadError(
          err instanceof Error
            ? err.message
            : "Unable to load MATCUT SOLUTIONS catalogue. Please try again."
        );
      });
  }, []);

  useEffect(() => {
    loadPortalData();
  }, [loadPortalData]);

  const handleAddToShortlist = (product: CatalogProduct) => {
    const targetKey = getShortlistItemKey(product);
    setShortlist((prev) => {
      if (prev.some((i) => getShortlistItemKey(i) === targetKey)) {
        return prev;
      }
      return [
        ...prev,
        {
          product: product.name,
          source_doctype: product.source_doctype || "Matcut Product",
          source_name: product.name,
          item_code: product.item_code,
          product_title: product.product_name,
          category_name: product.category_name,
          primary_image: product.primary_image,
          quantity: 1,
        },
      ];
    });
  };

  const handleUpdateQty = (itemKey: string, qty: number) => {
    setShortlist((prev) =>
      prev.map((i) => (getShortlistItemKey(i) === itemKey ? { ...i, quantity: qty } : i))
    );
  };

  const handleRemoveItem = (itemKey: string) => {
    setShortlist((prev) => prev.filter((i) => getShortlistItemKey(i) !== itemKey));
  };

  if (loadError && !bootstrap) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#EBE4D5] px-4">
        <div className="max-w-md w-full bg-[#EBE4D5] border border-[#E2E8F0] rounded-sm p-6 text-center space-y-4 shadow-sm">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-sm bg-red-50 text-red-600 border border-red-200">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-base font-bold text-[#0F172A]">Catalogue Unavailable</h1>
            <p className="text-xs text-[#475569]">{loadError}</p>
          </div>
          <button
            type="button"
            onClick={loadPortalData}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1B365D] hover:bg-[#264385] text-white text-xs font-semibold uppercase tracking-wider rounded-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  if (!bootstrap) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#EBE4D5] text-[#1B365D] text-sm font-semibold">
        Loading MATCUT SOLUTIONS Catalogue...
      </div>
    );
  }

  const openQuickRfq = (type = "Product RFQ", product?: CatalogProduct) =>
    setQuickModal({ open: true, type, product: product || null });

  return (
    <div className="min-h-screen flex flex-col bg-[#EBE4D5] text-[#0F172A]">
      <ScrollToTop />
      <Header
        settings={bootstrap.settings}
        categories={bootstrap.categories}
        shortlistCount={shortlist.length}
        onOpenShortlist={() => setDrawerOpen(true)}
        onOpenQuickRfq={openQuickRfq}
      />

      <div className="flex-1">
        <Routes>
          <Route
            path="/"
            element={
              <HomePage
                bootstrap={bootstrap}
                products={products}
                shortlist={shortlist}
                onAddToShortlist={handleAddToShortlist}
                onOpenQuickRfq={openQuickRfq}
              />
            }
          />
          <Route path="/matcut" element={<Navigate to="/" replace />} />
          <Route
            path="/products"
            element={
              <ProductsPage
                bootstrap={bootstrap}
                products={products}
                shortlist={shortlist}
                onAddToShortlist={handleAddToShortlist}
                onOpenQuickRfq={openQuickRfq}
              />
            }
          />
          <Route
            path="/products/:slug"
            element={
              <ProductDetailPage
                shortlist={shortlist}
                onAddToShortlist={handleAddToShortlist}
                onOpenQuickRfq={openQuickRfq}
              />
            }
          />
          <Route path="/infrastructure" element={<InfrastructurePage />} />
          <Route
            path="/services"
            element={<ServicesPage bootstrap={bootstrap} onOpenQuickRfq={openQuickRfq} />}
          />
          <Route
            path="/industries"
            element={
              <IndustriesPage
                bootstrap={bootstrap}
                products={products}
                onOpenQuickRfq={openQuickRfq}
              />
            }
          />
          <Route
            path="/about"
            element={<AboutContactPage bootstrap={bootstrap} mode="about" />}
          />
          <Route
            path="/contact"
            element={<AboutContactPage bootstrap={bootstrap} mode="contact" />}
          />
          <Route
            path="/matcut/*"
            element={
              <HomePage
                bootstrap={bootstrap}
                products={products}
                shortlist={shortlist}
                onAddToShortlist={handleAddToShortlist}
                onOpenQuickRfq={openQuickRfq}
              />
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </div>

      <Footer
        settings={bootstrap.settings}
        categories={bootstrap.categories}
        onOpenQuickRfq={openQuickRfq}
      />

      <RfqDrawer
        open={drawerOpen}
        items={shortlist}
        onClose={() => setDrawerOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearAll={() => setShortlist([])}
      />

      <QuickRfqModal
        open={quickModal.open}
        requestType={quickModal.type}
        product={quickModal.product}
        onClose={() => setQuickModal({ open: false, type: "Product RFQ", product: null })}
      />

      {/* Persistent Floating Quick Quote Button */}
      <button
        type="button"
        onClick={() => openQuickRfq("Product RFQ")}
        className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 px-4 py-2.5 bg-[#F5C542] hover:bg-[#EAB308] text-[#111827] text-xs font-bold uppercase tracking-wider rounded-sm shadow-lg border border-[#EAB308] transition-colors"
      >
        <MessageSquarePlus className="w-4 h-4" />
        <span>Quick Quote</span>
      </button>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}

export default App;
