'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, queryKeys, type PermissionItem, type TenantRole } from '@/lib/api';
import { useToastStore } from '@/store/useToastStore';

interface RoleFormInput {
  name: string;
  description: string;
  permissions: string[];
}

const DEFAULT_ERROR = 'ເກີດຂໍ້ຜິດພາດໃນການເຊື່ອມຕໍ່ກັບ Server';

export function useRoles(enabled = true) {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((state) => state.push);

  const rolesQuery = useQuery({
    queryKey: queryKeys.roles,
    queryFn: () => api.get<TenantRole[]>('/api/roles'),
    enabled,
  });
  const permissionsQuery = useQuery({
    queryKey: queryKeys.permissions,
    queryFn: () => api.get<PermissionItem[]>('/api/permissions'),
    enabled,
  });

  const roles = rolesQuery.data ?? [];
  const permissions = permissionsQuery.data ?? [];
  const isLoading = rolesQuery.isLoading || permissionsQuery.isLoading;

  const showError = (error: unknown, fallback = DEFAULT_ERROR) => {
    const message = error instanceof Error ? error.message : '';
    pushToast(message && !message.startsWith('fetch') ? message : fallback, 'error');
  };

  const invalidateRolesAndUsers = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.roles }),
      queryClient.invalidateQueries({ queryKey: queryKeys.users }),
    ]);
  };

  // ຟອມສ້າງບົດບາດໃໝ່
  const [createForm, setCreateForm] = useState<RoleFormInput>({
    name: '',
    description: '',
    permissions: [],
  });

  const toggleCreatePermission = (permName: string) => {
    setCreateForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(permName)
        ? prev.permissions.filter((p) => p !== permName)
        : [...prev.permissions, permName],
    }));
  };

  const createRoleMutation = useMutation({
    mutationFn: (input: RoleFormInput) => api.post<TenantRole>('/api/roles', input),
    onSuccess: invalidateRolesAndUsers,
  });

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.name.trim()) return;
    try {
      await createRoleMutation.mutateAsync({
        name: createForm.name.trim(),
        description: createForm.description.trim(),
        permissions: createForm.permissions,
      });
      pushToast('ສ້າງບົດບາດສຳເລັດ!', 'success');
      setCreateForm({ name: '', description: '', permissions: [] });
    } catch (error) {
      showError(error);
    }
  };

  // ຟອມແກ້ໄຂບົດບາດ
  const [editingRole, setEditingRole] = useState<TenantRole | null>(null);
  const [editForm, setEditForm] = useState<RoleFormInput>({
    name: '',
    description: '',
    permissions: [],
  });

  const openEditRole = (role: TenantRole) => {
    setEditingRole(role);
    setEditForm({
      name: role.name,
      description: role.description ?? '',
      permissions: [...role.permissions],
    });
  };
  const closeEditRole = () => setEditingRole(null);

  const toggleEditPermission = (permName: string) => {
    setEditForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(permName)
        ? prev.permissions.filter((p) => p !== permName)
        : [...prev.permissions, permName],
    }));
  };

  const updateRoleMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: RoleFormInput }) =>
      api.put<TenantRole>('/api/roles/' + id, data),
    onSuccess: invalidateRolesAndUsers,
  });

  const handleUpdateRole = async () => {
    if (!editingRole || !editForm.name.trim()) return;
    try {
      await updateRoleMutation.mutateAsync({
        id: editingRole.id,
        data: {
          name: editForm.name.trim(),
          description: editForm.description.trim(),
          permissions: editForm.permissions,
        },
      });
      pushToast('ແກ້ໄຂບົດບາດສຳເລັດ!', 'success');
      closeEditRole();
    } catch (error) {
      showError(error);
    }
  };

  // ຢືນຢັນການລຶບບົດບາດ
  const [pendingDeleteRole, setPendingDeleteRole] = useState<TenantRole | null>(null);
  const deleteRoleMutation = useMutation({
    mutationFn: (id: string) => api.del('/api/roles/' + id),
    onSuccess: invalidateRolesAndUsers,
  });

  const handleConfirmDeleteRole = async () => {
    if (!pendingDeleteRole) return;
    try {
      await deleteRoleMutation.mutateAsync(pendingDeleteRole.id);
      pushToast('ລຶບບົດບາດສຳເລັດ!', 'success');
      setPendingDeleteRole(null);
    } catch (error) {
      showError(error);
    }
  };

  return {
    roles,
    permissions,
    isLoading,
    createForm,
    setCreateForm,
    toggleCreatePermission,
    handleCreateRole,
    isCreating: createRoleMutation.isPending,
    editingRole,
    editForm,
    setEditForm,
    openEditRole,
    closeEditRole,
    toggleEditPermission,
    handleUpdateRole,
    isUpdating: updateRoleMutation.isPending,
    pendingDeleteRole,
    setPendingDeleteRole,
    handleConfirmDeleteRole,
    isDeleting: deleteRoleMutation.isPending,
  };
}
