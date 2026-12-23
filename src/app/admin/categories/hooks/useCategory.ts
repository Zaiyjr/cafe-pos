'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, queryKeys, type Category } from '@/lib/api';
import { useToastStore } from '@/store/useToastStore';

export function useCategory() {
  const queryClient = useQueryClient();
  const categoriesQuery = useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => api.get<Category[]>('/api/categories'),
  });
  const categories = categoriesQuery.data ?? [];
  const isLoading = categoriesQuery.isLoading;
  const [newCategoryName, setNewCategoryName] = useState('');

  const pushToast = useToastStore((state) => state.push);
  const showToast = (message: string, type: 'success' | 'error') => pushToast(message, type);
  const showError = (error: unknown, fallback: string) => {
    const message = error instanceof Error ? error.message : '';
    showToast(
      message && !message.startsWith('fetch') ? message : fallback,
      'error',
    );
  };

  const fetchCategories = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.categories });
  };
  const invalidateCategoriesAndProducts = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.categories }),
      queryClient.invalidateQueries({ queryKey: queryKeys.products }),
    ]);
  };

  const createCategoryMutation = useMutation({
    mutationFn: (name: string) => api.post<Category>('/api/categories', { name }),
    onSuccess: fetchCategories,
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
      showError(error, 'ເກີດຂໍ້ຜິດພາດໃນການເຊື່ອມຕໍ່ກັບ Server');
    }
  };

  // แก้ไขหมวดหมู่
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editCategoryName, setEditCategoryName] = useState('');

  const openEditCategory = (category: Category) => {
    setEditingCategory(category);
    setEditCategoryName(category.name);
  };
  const closeEditCategory = () => setEditingCategory(null);

  const updateCategoryMutation = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      api.put<Category>('/api/categories/' + id, { name }),
    onSuccess: invalidateCategoriesAndProducts,
  });

  const handleUpdateCategory = async () => {
    if (!editingCategory || !editCategoryName.trim()) return;
    try {
      await updateCategoryMutation.mutateAsync({ id: editingCategory.id, name: editCategoryName.trim() });
      showToast('ແກ້ໄຂປະເພດສິນຄ້າສຳເລັດ!', 'success');
      closeEditCategory();
    } catch (error) {
      showError(error, 'ເກີດຂໍ້ຜິດພາດໃນການເຊື່ອມຕໍ່ກັບ Server');
    }
  };

  // ຢືນຢັນການລຶບປະເພດສິນຄ້າ
  const [pendingDeleteCategory, setPendingDeleteCategory] = useState<Category | null>(null);
  const deleteCategoryMutation = useMutation({
    mutationFn: (id: string) => api.del('/api/categories/' + id),
    onSuccess: invalidateCategoriesAndProducts,
  });

  const handleConfirmDeleteCategory = async () => {
    if (!pendingDeleteCategory) return;
    try {
      await deleteCategoryMutation.mutateAsync(pendingDeleteCategory.id);
      showToast('ລົບປະເພດສິນຄ້າສຳເລັດ!', 'success');
      setPendingDeleteCategory(null);
    } catch (error) {
      showError(error, 'ເກີດຂໍ້ຜິດພາດໃນການເຊື່ອມຕໍ່ກັບ Server');
    }
  };

  return {
    categories,
    newCategoryName,
    setNewCategoryName,
    isLoading,
    handleCreateCategory,
    isCreating: createCategoryMutation.isPending,
    editingCategory,
    editCategoryName,
    setEditCategoryName,
    openEditCategory,
    closeEditCategory,
    handleUpdateCategory,
    isUpdating: updateCategoryMutation.isPending,
    pendingDeleteCategory,
    setPendingDeleteCategory,
    handleConfirmDeleteCategory,
    isDeleting: deleteCategoryMutation.isPending,
    fetchCategories,
  };
}
