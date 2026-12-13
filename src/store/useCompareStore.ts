"use client";

import { create } from "zustand";
import type { Product } from "@/types/database.types";

interface CompareState {
  products: Product[];
  isModalOpen: boolean;
  toggleProduct: (product: Product) => void;
  removeProduct: (productId: string) => void;
  clear: () => void;
  openModal: () => void;
  closeModal: () => void;
}

export const useCompareStore = create<CompareState>((set, get) => ({
  products: [],
  isModalOpen: false,

  toggleProduct: (product) => {
    const current = get().products;
    const exists = current.some((p) => p.id === product.id);
    if (exists) {
      set({ products: current.filter((p) => p.id !== product.id) });
      return;
    }
    if (current.length >= 3) {
      // Ganti item pertama agar tetap maksimal 3 unit
      set({ products: [...current.slice(1), product] });
      return;
    }
    set({ products: [...current, product] });
  },

  removeProduct: (productId) => {
    set((s) => ({
      products: s.products.filter((p) => p.id !== productId),
      isModalOpen: s.products.length <= 1 ? false : s.isModalOpen,
    }));
  },

  clear: () => set({ products: [], isModalOpen: false }),
  openModal: () => set({ isModalOpen: true }),
  closeModal: () => set({ isModalOpen: false }),
}));
