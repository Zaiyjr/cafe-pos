import { create } from 'zustand';

// ນິຍາມປະເພດຂໍ້ມູນຂອງສິນຄ້າໃນຕະກ້າ
export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image?: string | null;
  categoryId?: string;
  category?: { id: string; name: string } | null;
  description?: string | null;
}

interface CartState {
  cart: CartItem[];
  // ຂອບເຂດຕະກ້າ (tenantId:userId) — ຕາໜ້າຕໍ່ໄປຈະໂຫຼດຄືນໄດ້ສະເພາະຄົນ/ຮ້ານດຽວກັນ
  scopeKey: string | null;
  setScope: (scopeKey: string | null) => void;
  // ລ້າງຕະກ້າໃນຄວາມຈຳຕອນ logout (ບັນທຶກທີ່ບັນທຶກໄວ້ຍັງຢູ່ ແຕ່ຈະໂຫຼດຄືນສະເພາະຕອນເຂົ້າດ້ວຍບັນຊີເດີມ)
  clearScope: () => void;
  addToCart: (product: CartItemInput) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  getTotalPrice: () => number;
}

type CartItemInput = Pick<CartItem, 'id' | 'name' | 'price'> & Partial<Omit<CartItem, 'id' | 'name' | 'price' | 'quantity'>>;

const STORAGE_PREFIX = 'cafe-pos-cart:';

function isValidCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.name === 'string' &&
    typeof item.price === 'number' &&
    Number.isFinite(item.price) &&
    typeof item.quantity === 'number' &&
    item.quantity > 0
  );
}

function loadCart(scopeKey: string): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + scopeKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isValidCartItem) : [];
  } catch {
    return [];
  }
}

function saveCart(scopeKey: string, cart: CartItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    const key = STORAGE_PREFIX + scopeKey;
    if (cart.length === 0) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(cart));
  } catch {
    // localStorage เต็ม/ถูกบล็อก — ตะกร้าในหน่วยความจำยังใช้ต่อได้
  }
}

export const useCartStore = create<CartState>((set, get) => {
  const persistCurrent = () => {
    const { scopeKey, cart } = get();
    if (scopeKey) saveCart(scopeKey, cart);
  };

  return {
    cart: [],
    scopeKey: null,

    setScope: (scopeKey) => {
      const current = get();
      if (current.scopeKey === scopeKey) return;
      if (current.scopeKey) saveCart(current.scopeKey, current.cart);
      set({ scopeKey: scopeKey, cart: scopeKey ? loadCart(scopeKey) : [] });
    },

    clearScope: () => {
      const current = get();
      if (current.scopeKey) saveCart(current.scopeKey, current.cart);
      set({ scopeKey: null, cart: [] });
    },

    addToCart: (product) => {
      const currentCart = get().cart;
      const existingItem = currentCart.find((item) => item.id === product.id);
      if (existingItem) {
        set({
          cart: currentCart.map((item) =>
            item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
          ),
        });
      } else {
        set({ cart: [...currentCart, { ...product, quantity: 1 }] });
      }
      persistCurrent();
    },

    removeFromCart: (productId) => {
      set({ cart: get().cart.filter((item) => item.id !== productId) });
      persistCurrent();
    },

    updateQuantity: (productId, quantity) => {
      if (quantity <= 0) {
        get().removeFromCart(productId);
        return;
      }
      set({
        cart: get().cart.map((item) =>
          item.id === productId ? { ...item, quantity } : item,
        ),
      });
      persistCurrent();
    },

    clearCart: () => {
      set({ cart: [] });
      persistCurrent();
    },

    getTotalPrice: () => {
      return get().cart.reduce((total, item) => total + item.price * item.quantity, 0);
    },
  };
});
