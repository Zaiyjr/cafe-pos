'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, queryKeys, type Product, type Category } from '@/lib/api';
import { useToastStore } from '@/store/useToastStore';

export function useProduct() {
  const queryClient = useQueryClient();
  const productsQuery = useQuery({
    queryKey: queryKeys.products,
    queryFn: () => api.get<Product[]>('/api/products'),
  });
  const categoriesQuery = useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => api.get<Category[]>('/api/categories'),
  });
  const products = productsQuery.data ?? [];
  const categories = categoriesQuery.data ?? [];
  const isLoading = productsQuery.isLoading || categoriesQuery.isLoading;
  const [editingId, setEditingId] = useState<string | null>(null);

  // States ຟອມ
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  
  // States ຮູບພາບ (ລວມກັນເປັນ object ຈະຈັດການງ່າຍກວ່າ)
  const [imageType, setImageType] = useState<'file' | 'url'>('file');
  const [imageUrl, setImageUrl] = useState('');
  const [imageBase64, setImageBase64] = useState('');

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const pushToast = useToastStore((state) => state.push);
  const showToast = (message: string, type: 'success' | 'error') => pushToast(message, type);

  // โหลดข้อมูลผ่าน TanStack Query ด้านบน — mutations invalidate ให้เองเมื่อสำเร็จ

  const resetImages = () => {
    setImageUrl('');
    setImageBase64('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return showToast('ຮູບພາບໃຫຍ່ເກີນ 2MB!', 'error');
    
    const reader = new FileReader();
    reader.onloadend = () => {
      resetImages();
      setImageBase64(reader.result as string);
      setImageType('file');
    };
    reader.readAsDataURL(file);
  };

  const clearForm = () => {
    setEditingId(null);
    setName('');
    setPrice('');
    setCategoryId('');
    setDescription('');
    setImageType('file');
    resetImages();
  };

  const setEditForm = (product: Product) => {
    setEditingId(product.id);
    setName(product.name);
    setPrice(product.price.toString());
    setCategoryId(product.categoryId);
    setDescription(product.description || '');
    
    resetImages();
    if (product.image?.startsWith('data:image')) {
      setImageType('file');
      setImageBase64(product.image);
    } else {
      setImageType('url');
      setImageUrl(product.image || '');
    }
  };

  const saveProductMutation = useMutation({
    mutationFn: (payload: { isEditing: boolean; editingId: string | null; body: Record<string, unknown> }) =>
      payload.isEditing
        ? api.put<Product>(`/api/products/${payload.editingId}`, payload.body)
        : api.post<Product>('/api/products', payload.body),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.products }),
        queryClient.invalidateQueries({ queryKey: ['stats'] }),
      ]);
    },
  });

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !price || !categoryId) return showToast('ກະລຸນາປ້ອນຂໍ້ມູນໃຫ້ຄົບ', 'error');

    const finalImage = (imageType === 'file' ? imageBase64 : imageUrl) || null;
    const isEditing = !!editingId;

    try {
      await saveProductMutation.mutateAsync({
        isEditing,
        editingId,
        body: { name, price: parseFloat(price), categoryId, description, image: finalImage },
      });
      showToast(isEditing ? 'ແກ້ໄຂສຳເລັດ!' : 'ບັນທຶກສຳເລັດ!', 'success');
      clearForm();
    } catch { showToast('ເກີດຂໍ້ຜິດພາດ', 'error'); }
  };

  const deleteProductMutation = useMutation({
    mutationFn: (id: string) => api.del(`/api/products/${id}`),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.products }),
        queryClient.invalidateQueries({ queryKey: ['stats'] }),
        // ບິນທີ່ cache ໄວ້ຕ້ອງໂຫຼດໃໝ່ ເພື່ອໃຫ້ product/category ກົງກັບສະຖານະຫຼ່າສຸດ
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
      ]);
    },
  });

  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  // ปุ่มลบในตารางเรียกตัวนี้ — เปิด Modal ยืนยัน (ไม่มี confirm() native แล้ว)
  const handleDeleteProduct = (id: string) => setPendingDeleteId(id);

  const cancelDeleteProduct = () => setPendingDeleteId(null);

  const confirmDeleteProduct = async () => {
    if (!pendingDeleteId) return;
    try {
      await deleteProductMutation.mutateAsync(pendingDeleteId);
      showToast('ລົບສຳເລັດ!', 'success');
    } catch {
      showToast('ເກີດຂໍ້ຜິດພາດ', 'error');
    } finally {
      setPendingDeleteId(null);
    }
  };

  const createCategoryQuickMutation = useMutation({
    mutationFn: (newName: string) => api.post<Category>('/api/categories', { name: newName }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.categories });
    },
  });

  const handleCreateCategoryQuick = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      const data = await createCategoryQuickMutation.mutateAsync(newCategoryName);
      showToast('ເພີ່ມປະເພດສຳເລັດ!', 'success');
      setNewCategoryName('');
      setIsCategoryModalOpen(false);
      setCategoryId(data.id);
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      showToast(
        message && !message.startsWith('fetch') && !message.startsWith('HTTP')
          ? `ບໍ່ສາມາດເພີ່ມໄດ້: ${message}`
          : 'ຂໍ້ຜິດພາດ Server',
        'error',
      );
    }
  };

  return {
    products, categories, isLoading, editingId,
    form: { 
      name, setName, price, setPrice, categoryId, setCategoryId, description, setDescription,
      imageType, setImageType, imageUrl, setImageUrl, imageBase64, setImageBase64, 
      handleFileChange, clearForm 
    },
    categoryModal: { 
      isOpen: isCategoryModalOpen, setIsOpen: setIsCategoryModalOpen, 
      name: newCategoryName, setName: setNewCategoryName, handleCreate: handleCreateCategoryQuick
    },
    handleSaveProduct, setEditForm, handleDeleteProduct, pendingDeleteId, confirmDeleteProduct, cancelDeleteProduct,
  };
}