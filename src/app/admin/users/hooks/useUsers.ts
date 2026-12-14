'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, queryKeys, type TenantRole, type TenantUser } from '@/lib/api';
import { useToastStore } from '@/store/useToastStore';

interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  roleId: string;
}

interface UpdateUserInput {
  name: string;
  roleId: string | null;
  password?: string;
}

export function useUsers(enabled = true) {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((state) => state.push);

  const usersQuery = useQuery({
    queryKey: queryKeys.users,
    queryFn: () => api.get<TenantUser[]>('/api/users'),
    enabled,
  });
  const rolesQuery = useQuery({
    queryKey: queryKeys.roles,
    queryFn: () => api.get<TenantRole[]>('/api/roles'),
    enabled,
  });
  const users = usersQuery.data ?? [];
  const roles = rolesQuery.data ?? [];
  const isLoading = usersQuery.isLoading || rolesQuery.isLoading;

  const showError = (error: unknown, fallback: string) => {
    const message = error instanceof Error ? error.message : '';
    pushToast(
      message && !message.startsWith('fetch') ? message : fallback,
      'error',
    );
  };
  const invalidateUsers = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.users });
  };

  // ຟອມສ້າງຜູ້ໃຊ້ໃໝ່
  const [createForm, setCreateForm] = useState<CreateUserInput>({
    name: '',
    email: '',
    password: '',
    roleId: '',
  });
  // role ທີ່ເລືອກໃຊ້ຈິງ: ຖ້າຜູ້ໃຊ້ຍັງບໍ່ເລືອກ ໃຫ້ໃຊ້ role default ຂອງຮ້ານ (derive — ບໍ່ຕ້ອງ effect)
  const selectedRoleId =
    createForm.roleId || roles.find((role) => role.isDefault)?.id || roles[0]?.id || '';

  const createUserMutation = useMutation({
    mutationFn: (input: CreateUserInput) => api.post<TenantUser>('/api/users', input),
    onSuccess: invalidateUsers,
  });

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.name.trim() || !createForm.email.trim() || !createForm.password || !selectedRoleId) return;
    try {
      await createUserMutation.mutateAsync({
        name: createForm.name.trim(),
        email: createForm.email.trim(),
        password: createForm.password,
        roleId: selectedRoleId,
      });
      pushToast('ເພີ່ມຜູ້ໃຊ້ສຳເລັດ!', 'success');
      setCreateForm((prev) => ({ name: '', email: '', password: '', roleId: prev.roleId }));
    } catch (error) {
      showError(error, 'ເກີດຂໍ້ຜິດພາດໃນການເຊື່ອມຕໍ່ກັບ Server');
    }
  };

  // ຟອມແກ້ໄຂຜູ້ໃຊ້ (password ຫວ່າງ = ບໍ່ປ່ຽນ)
  const [editingUser, setEditingUser] = useState<TenantUser | null>(null);
  const [editForm, setEditForm] = useState<UpdateUserInput>({ name: '', roleId: null, password: '' });

  const openEditUser = (user: TenantUser) => {
    setEditingUser(user);
    setEditForm({ name: user.name, roleId: user.roleId, password: '' });
  };
  const closeEditUser = () => setEditingUser(null);

  const updateUserMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateUserInput }) =>
      api.put<TenantUser>('/api/users/' + id, data),
    onSuccess: invalidateUsers,
  });

  const handleUpdateUser = async () => {
    if (!editingUser || !editForm.name.trim()) return;
    const data: UpdateUserInput = {
      name: editForm.name.trim(),
      roleId: editForm.roleId,
    };
    if (editForm.password) data.password = editForm.password;
    try {
      await updateUserMutation.mutateAsync({ id: editingUser.id, data });
      pushToast('ແກ້ໄຂຜູ້ໃຊ້ສຳເລັດ!', 'success');
      closeEditUser();
    } catch (error) {
      showError(error, 'ເກີດຂໍ້ຜິດພາດໃນການເຊື່ອມຕໍ່ກັບ Server');
    }
  };

  // ຢືນຢັນການລຶບຜູ້ໃຊ້
  const [pendingDeleteUser, setPendingDeleteUser] = useState<TenantUser | null>(null);
  const deleteUserMutation = useMutation({
    mutationFn: (id: string) => api.del('/api/users/' + id),
    onSuccess: invalidateUsers,
  });

  const handleConfirmDeleteUser = async () => {
    if (!pendingDeleteUser) return;
    try {
      await deleteUserMutation.mutateAsync(pendingDeleteUser.id);
      pushToast('ລົບຜູ້ໃຊ້ສຳເລັດ!', 'success');
      setPendingDeleteUser(null);
    } catch (error) {
      showError(error, 'ເກີດຂໍ້ຜິດພາດໃນການເຊື່ອມຕໍ່ກັບ Server');
    }
  };

  return {
    users,
    roles,
    isLoading,
    createForm,
    setCreateForm,
    selectedRoleId,
    handleCreateUser,
    isCreating: createUserMutation.isPending,
    editingUser,
    editForm,
    setEditForm,
    openEditUser,
    closeEditUser,
    handleUpdateUser,
    isUpdating: updateUserMutation.isPending,
    pendingDeleteUser,
    setPendingDeleteUser,
    handleConfirmDeleteUser,
    isDeleting: deleteUserMutation.isPending,
  };
}
