"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  cartKey: string; // productId::addonId atau productId::unit-only
  productId: string;
  productSlug: string;
  productName: string;
  productImage: string;
  unitPrice: number;
  maxStock: number;
  addonId: string | null;
  addonName: string | null;
  addonPrice: number;
  qty: number;
}

export function buildCartKey(productId: string, addonId: string | null): string {
  return `${productId}::${addonId ?? "unit-only"}`;
}

export interface AddToCartPayload {
  productId: string;
  productSlug: string;
  productName: string;
  productImage: string;
  unitPrice: number;
  maxStock: number;
  addonId: string | null;
  addonName: string | null;
  addonPrice: number;
  qty?: number;
}

interface CartStoreState {
  items: CartItem[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addItem: (payload: AddToCartPayload) => void;
  updateQty: (cartKey: string, qty: number) => void;
  removeItem: (cartKey: string) => void;
  clearCart: () => void;
  totalItems: () => number;
  subtotal: () => number;
  hasInstallation: () => boolean;
}

export const useCartStore = create<CartStoreState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((s) => ({ isOpen: !s.isOpen })),

      addItem: (payload) => {
        if (payload.maxStock <= 0) return;
        const key = buildCartKey(payload.productId, payload.addonId);
        const addQty = Math.max(1, payload.qty ?? 1);

        set((state) => {
          const existing = state.items.find((item) => item.cartKey === key);
          if (existing) {
            const nextQty = Math.min(existing.qty + addQty, payload.maxStock);
            return {
              isOpen: true,
              items: state.items.map((item) =>
                item.cartKey === key
                  ? {
                      ...item,
                      maxStock: payload.maxStock,
                      unitPrice: payload.unitPrice,
                      addonPrice: payload.addonPrice,
                      qty: nextQty,
                    }
                  : item
              ),
            };
          }

          return {
            isOpen: true,
            items: [
              ...state.items,
              {
                cartKey: key,
                productId: payload.productId,
                productSlug: payload.productSlug,
                productName: payload.productName,
                productImage: payload.productImage,
                unitPrice: payload.unitPrice,
                maxStock: payload.maxStock,
                addonId: payload.addonId,
                addonName: payload.addonName,
                addonPrice: payload.addonPrice,
                qty: Math.min(addQty, payload.maxStock),
              },
            ],
          };
        });
      },

      updateQty: (cartKey, qty) => {
        set((state) => {
          if (qty <= 0) {
            return {
              items: state.items.filter((item) => item.cartKey !== cartKey),
            };
          }
          return {
            items: state.items.map((item) =>
              item.cartKey === cartKey
                ? { ...item, qty: Math.min(qty, Math.max(1, item.maxStock)) }
                : item
            ),
          };
        });
      },

      removeItem: (cartKey) => {
        set((state) => ({
          items: state.items.filter((item) => item.cartKey !== cartKey),
        }));
      },

      clearCart: () => set({ items: [] }),

      totalItems: () =>
        get().items.reduce((sum, item) => sum + item.qty, 0),

      subtotal: () =>
        get().items.reduce(
          (sum, item) => sum + (item.unitPrice + item.addonPrice) * item.qty,
          0
        ),

      hasInstallation: () =>
        get().items.some((item) => item.addonId !== null),
    }),
    {
      name: "jazuli-elektronik-cart-v1",
      partialize: (state) => ({ items: state.items }),
    }
  )
);
