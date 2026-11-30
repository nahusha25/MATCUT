import React, { useEffect, useState } from "react";
import { fetchBootstrap, fetchCatalog } from "./api/client";
import type { CatalogProduct, ShortlistItem, SiteBootstrap } from "./types";
import { Header } from "./components/Header";
import { HomePage } from "./components/HomePage";
import { Footer } from "./components/Footer";
import { RfqDrawer } from "./components/RfqDrawer";
import { QuickRfqModal } from "./components/QuickRfqModal";

const SHORTLIST_KEY = "matcut_rfq_shortlist_v1";

export function App() {
  const [bootstrap, setBootstrap] = useState<SiteBootstrap | null>(null);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [shortlist, setShortlist] = useState<ShortlistItem[]>(() => {
    try {
      const saved = localStorage.getItem(SHORTLIST_KEY);
      return saved ? JSON.parse(saved) : [];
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

  useEffect(() => {
    Promise.all([fetchBootstrap(), fetchCatalog()])
      .then(([boot, cat]) => {
        setBootstrap(boot);
        setProducts(cat.products);
      })
      .catch((err) => {
        console.error("Failed to initialize MAT-CUT portal:", err);
      });
  }, []);

  const handleAddToShortlist = (product: CatalogProduct) => {
    setShortlist((prev) => {
      if (prev.some((i) => i.product === product.name)) {
        return prev;
      }
      return [
        ...prev,
        {
          product: product.name,
          item_code: product.item_code,
          product_title: product.product_name,
          category_name: product.category_name,
          primary_image: product.primary_image,
          quantity: 1,
        },
      ];
    });
  };

  const handleUpdateQty = (product: string, qty: number) => {
    setShortlist((prev) =>
      prev.map((i) => (i.product === product ? { ...i, quantity: qty } : i))
    );
  };

  const handleRemoveItem = (product: string) => {
    setShortlist((prev) => prev.filter((i) => i.product !== product));
  };

  if (!bootstrap) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F8] text-[#1B365D] text-sm font-semibold">
        Loading MAT-CUT SOLUTIONS Catalogue...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F8] text-[#0F172A]">
      <Header
        settings={bootstrap.settings}
        categories={bootstrap.categories}
        shortlistCount={shortlist.length}
        onOpenShortlist={() => setDrawerOpen(true)}
        onOpenQuickRfq={(type = "Product RFQ", product) =>
          setQuickModal({ open: true, type, product: product || null })
        }
        onSelectCategory={(slug) => {
          setSelectedCategory(slug);
          document
            .getElementById("featured-tools")
            ?.scrollIntoView({ behavior: "smooth" });
        }}
      />

      <HomePage
        bootstrap={bootstrap}
        products={products}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        shortlist={shortlist}
        onAddToShortlist={handleAddToShortlist}
        onOpenQuickRfq={(type = "Product RFQ", product) =>
          setQuickModal({ open: true, type, product: product || null })
        }
      />

      <Footer
        settings={bootstrap.settings}
        categories={bootstrap.categories}
        onSelectCategory={(slug) => {
          setSelectedCategory(slug);
          document
            .getElementById("featured-tools")
            ?.scrollIntoView({ behavior: "smooth" });
        }}
        onOpenQuickRfq={(type = "Product RFQ") =>
          setQuickModal({ open: true, type, product: null })
        }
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
    </div>
  );
}

export default App;
