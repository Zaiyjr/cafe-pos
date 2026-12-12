'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, queryKeys, type Category } from '@/lib/api';

export function useCategory() {
  const queryClient = useQueryClient();
  const categoriesQuery = useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => api.get<Category[]>('/api/categories'),
  });
  const categories = categoriesQuery.data ?? [];
  const isLoading = categoriesQuery.isLoading;
  const [newCategoryName, setNewCategoryName] = useState('');

  // 🚀 ເພີ່ມ State ສຳລັບ Custom Toast Alert
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // โหลดหมวดหมู่ผ่าน TanStack Query ด้านบนแล้ว — fetchCategories เก็บไว้ให้ผู้เรียกเดิม (สั่ง invalidate แทน)

  const fetchCategories = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.categories });
  };

  const createCategoryMutation = useMutation({
    mutationFn: (name: string) => api.post<Category>('/api/categories', { name }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.categories });
    },
  });

  // ສ້າງ Category ໃໝ່
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;

    try {
      await createCategoryMutation.mutateAsync(newCategoryName);
      showToast('ເພີ່ມປະເພດສິນຄ້າສຳເລັດ!', 'success');
      setNewCategoryName('');
    } catch (error) {
      console.error(error);
      const message = error instanceof Error ? error.message : '';
      showToast(
        message && !message.startsWith('fetch')
          ? `ບໍ່ສາມາດເພີ່ມໄດ້: ${message}`
          : 'ເກີດຂໍ້ຜິດພາດໃນການເຊື່ອມຕໍ່ກັບ Server',
        'error',
      );
    }
  };

  return {
    categories,
    newCategoryName,
    setNewCategoryName,
    isLoading,
    toast, // 🚀 ສົ່ງ Toast ອອກໄປໃຫ້ໜ້າ UI render
    handleCreateCategory,
    fetchCategories
  };
}