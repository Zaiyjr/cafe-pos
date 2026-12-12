"use client";

import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { useCartStore } from "@/store/useCartStore";
import { useToastStore } from "@/store/useToastStore";
import { useUiStore } from "@/store/useUiStore";
import { api, queryKeys, type Product, type Category } from "@/lib/api";

export function usePos() {
  const queryClient = useQueryClient();
  const productsQuery = useQuery({
    queryKey: queryKeys.products,
    queryFn: () => api.get<Product[]>("/api/products"),
  });
  const categoriesQuery = useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => api.get<Category[]>("/api/categories"),
  });
  const products = productsQuery.data ?? [];
  const categories = categoriesQuery.data ?? [];
  const isLoading = productsQuery.isLoading || categoriesQuery.isLoading;
  // Modal ชำระเงินย้ายไป UI store กลาง (sidebar/checkout ใช้ร่วมกัน)
  const isCheckoutModalOpen = useUiStore((state) => state.checkoutOpen);
  const checkoutStatus = useUiStore((state) => state.checkoutStatus);
  const setIsCheckoutModalOpen = useUiStore((state) => state.setCheckoutOpen);
  const setCheckoutStatus = useUiStore((state) => state.setCheckoutStatus);
  const pushToast = useToastStore((state) => state.push);
  const { cart, addToCart, updateQuantity, getTotalPrice, clearCart, setScope } =
    useCartStore();

  // ผูกตะกร้ากับร้าน+ผู้ใช้ปัจจุบันเสมอ (เปลี่ยนบัญชี/ร้าน = โหลดตะกร้าของขอบเขตนั้นแทน)
  const { data: session } = useSession();
  const cartScopeKey = session?.user
    ? `${session.user.tenantId ?? "super"}:${session.user.id}`
    : null;
  useEffect(() => {
    setScope(cartScopeKey);
  }, [cartScopeKey, setScope]);

  // Products/Categories โหลดผ่าน TanStack Query ด้านบนแล้ว

  // 🚀 1. ຟັງຊັນຕອນກົດ Checkout ຢູ່ໜ້າຕະກ້າ: ໃຫ້ເປີດໜ້າຕ່າງ QR Code ຂຶ້ນມາກ່ອນ
  const openCheckoutModal = () => {
    if (cart.length === 0) return;
    setCheckoutStatus("scanning");
    setIsCheckoutModalOpen(true);
  };

  // mutation เดียวสำหรับส่งออเดอร์ (ทั้ง modal และ handleCheckout ใช้ร่วมกัน)
  const submitOrderMutation = useMutation({
    mutationFn: () =>
      api.post("/api/orders", {
        items: cart.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
          price: item.price,
        })),
        totalAmount: getTotalPrice(),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });

  // 🚀 2. ຟັງຊັນຢືນຢັນການຈ່າຍເງິນ (ຕອນພະນັກງານກົດ "ຢືນຢັນການຮັບເງິນ/ສະແກນສຳເລັດ")
  const confirmPayment = async () => {
    try {
      await submitOrderMutation.mutateAsync();
      setCheckoutStatus("success");
      clearCart(); // ລ້າງຕະກ້າ
    } catch (error) {
      console.error("Checkout error:", error);
      setCheckoutStatus("error");
    }
  };

  const closeCheckoutModal = () => {
    setIsCheckoutModalOpen(false);
    setCheckoutStatus("idle");
  };

  // 2. Logic ຕອນກົດຊຳລະເງິນ (Checkout) — ใช้ mutation เดียวกับ confirmPayment
  const handleCheckout = async () => {
    if (cart.length === 0) return;

    try {
      await submitOrderMutation.mutateAsync();
      pushToast("ບັນທຶກອໍເດີ້ ແລະ ອອກໃບບິນສຳເລັດ!", "success");
      clearCart(); // ລ້າງຕະກ້າເມື່ອຈ່າຍເງິນແລ້ວ
    } catch (error) {
      console.error("Checkout error:", error);
      pushToast("ມີຂໍ້ຜິດພາດໃນການຊຳລະເງິນ", "error");
    }
  };

  // 🚀 Return logic ທັງໝົດ ແລະ categories ອອກໄປໃຫ້ UI ໃຊ້
  return {
    products,
    categories, // 👈 ເພີ່ມໂຕນີ້ອອກໄປໃຫ້ໜ້າ page.tsx ຂອງ POS ເອົາໄປເຮັດແທັບເລືອກ
    isLoading,
    cart,
    isCheckoutModalOpen,
    checkoutStatus,
    addToCart,
    updateQuantity,
    getTotalPrice,
    handleCheckout,

    openCheckoutModal,
    confirmPayment,
    closeCheckoutModal,
  };
}
