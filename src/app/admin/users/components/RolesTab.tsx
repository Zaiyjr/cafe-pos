'use client';

import { Pencil, Shield, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Table,
  TableWrap,
  TBody,
  TD,
  THead,
  TH,
  TR,
} from '@/components/ui';
import { useRoles } from '../hooks/useRoles';

interface RolesTabProps {
  enabled: boolean;
}

export function RolesTab({ enabled }: RolesTabProps) {
  const {
    roles,
    permissions,
    isLoading,
    createForm,
    setCreateForm,
    toggleCreatePermission,
    handleCreateRole,
    isCreating,
    editingRole,
    editForm,
    setEditForm,
    openEditRole,
    closeEditRole,
    toggleEditPermission,
    handleUpdateRole,
    isUpdating,
    pendingDeleteRole,
    setPendingDeleteRole,
    handleConfirmDeleteRole,
    isDeleting,
  } = useRoles(enabled);

  return (
    <>
      <div className='grid grid-cols-1 gap-6 md:grid-cols-3'>
        <Card className='h-fit'>
          <h2 className='mb-4 text-lg font-bold text-ink'>ສ້າງບົດບາດໃໝ່</h2>
          <form onSubmit={handleCreateRole} className='space-y-4'>
            <Input
              label='ຊື່ບົດບາດ'
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
              placeholder='ເຊັ່ນ: Cashier, Manager'
            />
            <Input
              label='ຄຳອະທິບາຍ (ບໍ່ບັງຄັບ)'
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              placeholder='ໜ້າທີ່ຂອງບົດບາດນີ້'
            />
            <div>
              <p className='mb-2 text-body-sm font-semibold text-ink'>ສິດທິການເຂົ້າເຖິງ</p>
              <div className='space-y-2 rounded-md border border-line bg-surface-muted p-3'>
                {permissions.map((perm) => (
                  <label key={perm.id} className='flex cursor-pointer items-start gap-2.5 text-body-sm text-ink'>
                    <input
                      type='checkbox'
                      className='mt-0.5 h-4 w-4 rounded border-line accent-brand'
                      checked={createForm.permissions.includes(perm.name)}
                      onChange={() => toggleCreatePermission(perm.name)}
                    />
                    <span className='min-w-0'>
                      <span className='block font-medium'>{perm.name}</span>
                      {perm.description && (
                        <span className='block text-caption text-ink-muted'>{perm.description}</span>
                      )}
                    </span>
                  </label>
                ))}
              </div>
            </div>
            <Button type='submit' variant='primary' size='lg' className='w-full' loading={isCreating}>
              ສ້າງບົດບາດ
            </Button>
          </form>
        </Card>

        <Card padded={false} className='overflow-hidden md:col-span-2'>
          <div className='flex items-center gap-3 border-b border-line px-5 py-4'>
            <h2 className='text-lg font-bold text-ink'>ບົດບາດໃນຮ້ານ</h2>
            <Badge tone='brand'>{roles.length}</Badge>
          </div>
          {isLoading ? (
            <p className='px-5 py-10 text-center text-body-sm font-semibold text-ink-muted'>ກຳລັງໂຫຼດ...</p>
          ) : roles.length === 0 ? (
            <EmptyState
              icon={<Shield size={24} />}
              title='ບໍ່ມີບົດບາດ'
              description='ສ້າງບົດບາດໃໝ່ຈາກຟອມດ້ານຊ້າຍເພື່ອກຳນົດສິດພະນັກງານ'
            />
          ) : (
            <TableWrap>
              <Table>
                <THead>
                  <TR>
                    <TH>ບົດບາດ</TH>
                    <TH>ສິດທິ</TH>
                    <TH className='text-right'>ຜູ້ໃຊ້</TH>
                    <TH className='text-right'>ການຈັດການ</TH>
                  </TR>
                </THead>
                <TBody>
                  {roles.map((role) => {
                    const userCount = role.userCount ?? 0;
                    const canDelete = !role.isDefault && userCount === 0;
                    return (
                      <TR key={role.id}>
                        <TD>
                          <div className='flex items-center gap-2'>
                            <span className='font-semibold text-ink'>{role.name}</span>
                            {role.isDefault && <Badge tone='neutral'>ເລີ່ມຕົ້ນ</Badge>}
                          </div>
                          {role.description && (
                            <div className='text-caption text-ink-muted'>{role.description}</div>
                          )}
                        </TD>
                        <TD>
                          <div className='flex flex-wrap gap-1.5'>
                            {role.permissions.length === 0 ? (
                              <span className='text-caption text-ink-muted'>ບໍ່ມີສິດ</span>
                            ) : (
                              role.permissions.map((perm) => (
                                <Badge key={perm} tone='neutral'>
                                  {perm}
                                </Badge>
                              ))
                            )}
                          </div>
                        </TD>
                        <TD className='text-right tabular-nums text-ink-muted'>{userCount}</TD>
                        <TD className='text-right'>
                          <div className='flex justify-end gap-2'>
                            <Button
                              variant='secondary'
                              size='sm'
                              onClick={() => openEditRole(role)}
                              aria-label='ແກ້ໄຂບົດບາດ'
                            >
                              <Pencil size={16} />
                            </Button>
                            <Button
                              variant='danger'
                              size='sm'
                              disabled={!canDelete}
                              onClick={() => setPendingDeleteRole(role)}
                              aria-label='ລຶບບົດບາດ'
                            >
                              <Trash2 size={16} />
                            </Button>
                          </div>
                        </TD>
                      </TR>
                    );
                  })}
                </TBody>
              </Table>
            </TableWrap>
          )}
        </Card>
      </div>

      <Modal
        open={Boolean(editingRole)}
        onClose={closeEditRole}
        title='ແກ້ໄຂບົດບາດ'
        footer={
          <div className='flex justify-end gap-2'>
            <Button variant='secondary' onClick={closeEditRole}>
              ຍົກເລີກ
            </Button>
            <Button variant='primary' loading={isUpdating} onClick={handleUpdateRole}>
              ບັນທຶກ
            </Button>
          </div>
        }
      >
        <div className='space-y-4'>
          <Input
            label='ຊື່ບົດບາດ'
            value={editForm.name}
            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
          />
          <Input
            label='ຄຳອະທິບາຍ'
            value={editForm.description}
            onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
          />
          <div>
            <p className='mb-2 text-body-sm font-semibold text-ink'>ສິດທິການເຂົ້າເຖິງ</p>
            <div className='max-h-60 space-y-2 overflow-y-auto rounded-md border border-line bg-surface-muted p-3'>
              {permissions.map((perm) => (
                <label key={perm.id} className='flex cursor-pointer items-start gap-2.5 text-body-sm text-ink'>
                  <input
                    type='checkbox'
                    className='mt-0.5 h-4 w-4 rounded border-line accent-brand'
                    checked={editForm.permissions.includes(perm.name)}
                    onChange={() => toggleEditPermission(perm.name)}
                  />
                  <span className='min-w-0'>
                    <span className='block font-medium'>{perm.name}</span>
                    {perm.description && (
                      <span className='block text-caption text-ink-muted'>{perm.description}</span>
                    )}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(pendingDeleteRole)}
        onClose={() => setPendingDeleteRole(null)}
        title='ຢືນຢັນການລຶບບົດບາດ'
        footer={
          <div className='flex justify-end gap-2'>
            <Button variant='secondary' onClick={() => setPendingDeleteRole(null)}>
              ຍົກເລີກ
            </Button>
            <Button variant='danger' loading={isDeleting} onClick={handleConfirmDeleteRole}>
              ລຶບບົດບາດ
            </Button>
          </div>
        }
      >
        <p className='text-body-sm text-ink-secondary'>
          ຕ້ອງການລຶບບົດບາດ <strong className='text-ink'>{pendingDeleteRole?.name}</strong> ແທ້ບໍ່?
        </p>
      </Modal>
    </>
  );
}
