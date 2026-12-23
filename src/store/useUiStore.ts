import { create } from 'zustand';

export type CheckoutStatus = 'idle' | 'scanning' | 'success' | 'error';

interface UiState {
  // Sidebar มือถือ (Admin layout)
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  closeSidebar: () => void;

  // Modal ชำระเงิน POS
  checkoutOpen: boolean;
  checkoutStatus: CheckoutStatus;
  setCheckoutOpen: (open: boolean) => void;
  setCheckoutStatus: (status: CheckoutStatus) => void;
}

export const useUiStore = create<UiState>((set) => ({
  sidebarOpen: false,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  closeSidebar: () => set({ sidebarOpen: false }),

  checkoutOpen: false,
  checkoutStatus: 'idle',
  setCheckoutOpen: (open) => set({ checkoutOpen: open }),
  setCheckoutStatus: (status) => set({ checkoutStatus: status }),
}));
