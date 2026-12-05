import React from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { useDocumentSeo } from "../utils/seo";

export const NotFoundPage: React.FC = () => {
  useDocumentSeo({
    title: "Page Not Found | MATCUT SOLUTIONS",
    description: "The requested page could not be found.",
    noindex: true,
  });

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-sm bg-slate-100 border border-[#E2E8F0] text-[#1B365D]">
        <AlertCircle className="w-6 h-6" />
      </div>
      <h1 className="text-2xl font-bold text-[#0F172A]">404 — Page Not Found</h1>
      <p className="text-sm text-[#475569]">
        The page or tooling specification you requested does not exist or is no longer published.
      </p>
      <div className="flex items-center justify-center gap-3 pt-2">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1B365D] hover:bg-[#264385] text-white text-xs font-semibold uppercase tracking-wider rounded-sm"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </Link>
        <Link
          to="/products"
          className="px-4 py-2 bg-[#EBE4D5] border border-[#CBD5E1] hover:border-[#1B365D] text-[#0F172A] text-xs font-semibold uppercase tracking-wider rounded-sm"
        >
          Browse Catalogue
        </Link>
      </div>
    </div>
  );
};
