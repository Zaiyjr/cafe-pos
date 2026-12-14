"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { useCartStore } from "@/store/useCartStore";
import { useUiStore } from "@/store/useUiStore";
import { api, queryKeys, type Product, type Category, type PaymentMethod } from "@/lib/api";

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
  const { cart, addToCart, updateQuantity, getTotalPrice, clearCart, setScope } =
    useCartStore();

  // ການຊຳລະເງິນ: ເງິນສົດ (ຮັບ/ທອນ) ຫຼື ໂອນຜ່ານ QR
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
  const [cashReceived, setCashReceived] = useState("");
  const total = getTotalPrice();
  const receivedAmount = cashReceived.trim() === "" ? 0 : Number(cashReceived);
  const changeAmount = Number.isFinite(receivedAmount) ? Math.max(0, receivedAmount - total) : 0;
  const shortfall = Number.isFinite(receivedAmount) ? Math.max(0, total - receivedAmount) : 0;
  const insufficientCash =
    paymentMethod === "CASH" && Number.isFinite(receivedAmount) && receivedAmount < total;
  const canConfirmPayment =
    cart.length > 0 && (paymentMethod === "TRANSFER" || (Number.isFinite(receivedAmount) && receivedAmount >= total));

  // ผูกตะกร้ากับร้าน+ผู้ใช้ปัจจุบันเสมอ (เปลี่ยนบัญชี/ร้าน = โหลดตะกร้าของขอบเขตนั้นแทน)
  const { data: session } = useSession();
  const cartScopeKey = session?.user
    ? `${session.user.tenantId ?? "super"}:${session.user.id}`
    : null;
  useEffect(() => {
    setScope(cartScopeKey);
  }, [cartScopeKey, setScope]);

  // 🚀 1. ຕອນກົດ Checkout: ເປີດໜ້າຕ່າງຮັບເງິນ (default ເງິນສົດພໍດີ)
  const openCheckoutModal = () => {
    if (cart.length === 0) return;
    setPaymentMethod("CASH");
    setCashReceived(String(getTotalPrice()));
    setCheckoutStatus("scanning");
    setIsCheckoutModalOpen(true);
  };

  // mutation เดียวสำหรับส่งออเดอร์ — server ຄິດໄລ່ລາຄາ ແລະ ເງິນທອນເອງ
  const submitOrderMutation = useMutation({
    mutationFn: (payload: { paymentMethod: PaymentMethod; cashReceived?: number }) =>
      api.post<{ success: boolean }>("/api/orders", {
        items: cart.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
        })),
        paymentMethod: payload.paymentMethod,
        cashReceived: payload.cashReceived,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["stats"] }),
        queryClient.invalidateQueries({ queryKey: ["orders"] }),
      ]);
    },
  });

  // 🚀 2. ຢືນຢັນການຮັບເງິນ — ກວດເງິນສົດພໍກ່ອນສົ່ງ API
  const confirmPayment = async () => {
    if (!canConfirmPayment) return;
    try {
      await submitOrderMutation.mutateAsync({
        paymentMethod,
        cashReceived: paymentMethod === "CASH" ? receivedAmount : undefined,
      });
      setCheckoutStatus("success");
      clearCart();
    } catch (error) {
      console.error("Checkout error:", error);
      setCheckoutStatus("error");
    }
  };

  const closeCheckoutModal = () => {
    setIsCheckoutModalOpen(false);
    setCheckoutStatus("idle");
    setPaymentMethod("CASH");
    setCashReceived("");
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
    total,
    paymentMethod,
    setPaymentMethod,
    cashReceived,
    setCashReceived,
    changeAmount,
    shortfall,
    insufficientCash,
    canConfirmPayment,
    isSubmitting: submitOrderMutation.isPending,

    openCheckoutModal,
    confirmPayment,
    closeCheckoutModal,
  };
}
