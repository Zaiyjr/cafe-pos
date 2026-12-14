'use client';

import { useState } from 'react';
import { useUsers } from './hooks/useUsers';
import { RolesTab } from './components/RolesTab';
import { useSession } from 'next-auth/react';
import { Pencil, Shield, ShieldAlert, Trash2, Users } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Modal, Select, Table, TableWrap, TBody, TD, THead, TH, TR } from '@/components/ui';

export default function AdminUsersPage() {
  const [activeTab, setActiveTab] = useState<'users' | 'roles'>('users');
  const { data: session, status } = useSession();
  const canManageUsers =
    !!session?.user?.isSuperAdmin || (session?.user?.permissions || []).includes('MANAGE_USERS');
  const currentUserId = session?.user?.id;

  const {
    users,
    roles,
    isLoading,
    createForm,
    setCreateForm,
    selectedRoleId,
    handleCreateUser,
    isCreating,
    editingUser,
    editForm,
    setEditForm,
    openEditUser,
    closeEditUser,
    handleUpdateUser,
    isUpdating,
    pendingDeleteUser,
    setPendingDeleteUser,
    handleConfirmDeleteUser,
    isDeleting,
  } = useUsers(canManageUsers);

  if (status === 'authenticated' && !canManageUsers) {
    return (
      <div className='mx-auto w-full max-w-[1600px] space-y-6 p-4 md:p-8'>
        <EmptyState
          icon={<ShieldAlert size={24} />}
          title='ບໍ່ມີສິດເຂົ້າເຖິງ'
          description='ການຈັດການຜູ້ໃຊ້ຕ້ອງມີສິດ MANAGE_USERS — ຕິດຕໍ່ເຈົ້າຂອງຮ້ານຖ້າຕ້ອງການເພີ່ມຜູ້ໃຊ້'
        />
      </div>
    );
  }

  return (
    <div className='mx-auto w-full max-w-[1600px] space-y-6 p-4 md:p-8'>
      <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
        <div className='flex items-center gap-3'>
          <span className='inline-flex h-12 w-12 items-center justify-center rounded-lg bg-brand-subtle text-brand-ink'>
            <Users size={24} />
          </span>
          <div>
            <h1 className='text-2xl font-bold tracking-tight text-ink'>ຈັດການຜູ້ໃຊ້ & ບົດບາດ</h1>
            <p className='mt-0.5 text-body-sm text-ink-muted'>ຜູ້ໃຊ້ທຸກຄົນໃນຮ້ານ, ບົດບາດ ແລະ ສິດທິການເຂົ້າເຖິງ</p>
          </div>
        </div>
        <div className='flex gap-2'>
          <Button
            variant={activeTab === 'users' ? 'primary' : 'secondary'}
            size='md'
            onClick={() => setActiveTab('users')}
          >
            <Users size={16} />
            ຜູ້ໃຊ້ ({users.length})
          </Button>
          <Button
            variant={activeTab === 'roles' ? 'primary' : 'secondary'}
            size='md'
            onClick={() => setActiveTab('roles')}
          >
            <Shield size={16} />
            ບົດບາດ & ສິດ ({roles.length})
          </Button>
        </div>
      </div>

      {activeTab === 'roles' ? (
        <RolesTab enabled={canManageUsers} />
      ) : (
        <>

      <div className='grid grid-cols-1 gap-6 md:grid-cols-3'>
        <Card className='h-fit'>
          <h2 className='mb-4 text-lg font-bold text-ink'>ເພີ່ມຜູ້ໃຊ້ໃໝ່</h2>
          <form onSubmit={handleCreateUser} className='space-y-4'>
            <Input
              label='ຊື່ຜູ້ໃຊ້'
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
              placeholder='ເຊັ່ນ: ພະນັກງານຂາຍ'
            />
            <Input
              label='ອີເມວ'
              type='email'
              autoComplete='email'
              value={createForm.email}
              onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
              placeholder='name@shop.com'
            />
            <Input
              label='ລະຫັດຜ່ານ'
              type='password'
              autoComplete='new-password'
              value={createForm.password}
              onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
              placeholder='ຢ່າງໜ້ອຍ 6 ຕົວອັກສອນ'
            />
            <Select
              label='ບົດບາດ'
              required
              value={selectedRoleId}
              onChange={(e) => setCreateForm({ ...createForm, roleId: e.target.value })}
            >
              <option value='' disabled>
                {roles.length === 0 ? '— ບໍ່ມີບົດບາດໃນຮ້ານ —' : 'ເລືອກບົດບາດ'}
              </option>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </Select>
            <Button type='submit' variant='primary' size='lg' className='w-full' loading={isCreating} disabled={roles.length === 0}>
              ເພີ່ມຜູ້ໃຊ້
            </Button>
          </form>
        </Card>

        <Card padded={false} className='overflow-hidden md:col-span-2'>
          <div className='flex items-center gap-3 border-b border-line px-5 py-4'>
            <h2 className='text-lg font-bold text-ink'>ຜູ້ໃຊ້ໃນຮ້ານ</h2>
            <Badge tone='brand'>{users.length}</Badge>
          </div>
          {isLoading ? (
            <p className='px-5 py-10 text-center text-body-sm font-semibold text-ink-muted'>ກຳລັງໂຫຼດ...</p>
          ) : users.length === 0 ? (
            <EmptyState
              icon={<Users size={24} />}
              title='ບໍ່ມີຜູ້ໃຊ້'
              description='ເພີ່ມຜູ້ໃຊ້ໃໝ່ຈາກຟອມດ້ານຊ້າຍເພື່ອເລີ່ມງານ'
            />
          ) : (
            <TableWrap>
              <Table>
                <THead>
                  <TR>
                    <TH>ຜູ້ໃຊ້</TH>
                    <TH>ບົດບາດ</TH>
                    <TH>ສ້າງເມື່ອ</TH>
                    <TH className='text-right'>ການຈັດການ</TH>
                  </TR>
                </THead>
                <TBody>
                  {users.map((user) => (
                    <TR key={user.id}>
                      <TD>
                        <div className='flex items-center gap-2'>
                          <span className='font-semibold text-ink'>{user.name}</span>
                          {user.id === currentUserId && <Badge tone='neutral'>ທ່ານ</Badge>}
                        </div>
                        <div className='text-caption text-ink-muted'>{user.email}</div>
                      </TD>
                      <TD>
                        {user.role ? (
                          <Badge tone={user.role.isDefault ? 'accent' : 'brand'}>{user.role.name}</Badge>
                        ) : (
                          <span className='text-ink-muted'>—</span>
                        )}
                      </TD>
                      <TD className='tabular-nums text-ink-muted'>
                        {new Date(user.createdAt).toLocaleDateString('lo-LA', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </TD>
                      <TD>
                        <div className='flex flex-wrap items-center justify-end gap-2'>
                          <Button size='sm' variant='secondary' leftIcon={<Pencil size={16} />} onClick={() => openEditUser(user)}>
                            ແກ້ໄຂ
                          </Button>
                          <Button
                            size='sm'
                            variant='ghost'
                            className='text-danger-ink'
                            leftIcon={<Trash2 size={16} />}
                            disabled={user.id === currentUserId}
                            title={user.id === currentUserId ? 'ລຶບບັນຊີຕົນເອງບໍ່ໄດ້' : undefined}
                            onClick={() => setPendingDeleteUser(user)}
                          >
                            ລຶບ
                          </Button>
                        </div>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </TableWrap>
          )}
        </Card>
      </div>

      <Modal
        open={editingUser !== null}
        onClose={closeEditUser}
        title='ແກ້ໄຂຜູ້ໃຊ້'
        footer={(
          <>
            <Button variant='secondary' onClick={closeEditUser}>
              ຍົກເລີກ
            </Button>
            <Button variant='primary' loading={isUpdating} onClick={handleUpdateUser}>
              ບັນທຶກ
            </Button>
          </>
        )}
      >
        <div className='space-y-4'>
          <Input
            label='ຊື່ຜູ້ໃຊ້'
            value={editForm.name}
            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
          />
          <Select
            label='ບົດບາດ'
            value={editForm.roleId ?? ''}
            onChange={(e) => setEditForm({ ...editForm, roleId: e.target.value || null })}
          >
            <option value=''>— ບໍ່ມີບົດບາດ —</option>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </Select>
          <Input
            label='ລະຫັດຜ່ານໃໝ່'
            hint='ປ່ອຍຫວ່າງໄວ້ຖ້າບໍ່ຕ້ອງການປ່ຽນ'
            type='password'
            autoComplete='new-password'
            value={editForm.password ?? ''}
            onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
          />
        </div>
      </Modal>

      <Modal
        open={pendingDeleteUser !== null}
        onClose={() => setPendingDeleteUser(null)}
        title='ຢືນຢັນການລຶບຜູ້ໃຊ້'
        size='sm'
        footer={(
          <>
            <Button variant='secondary' onClick={() => setPendingDeleteUser(null)}>
              ຍົກເລີກ
            </Button>
            <Button variant='danger' loading={isDeleting} onClick={handleConfirmDeleteUser}>
              ລຶບຜູ້ໃຊ້
            </Button>
          </>
        )}
      >
        <p className='text-body-sm text-ink-secondary'>
          ທ່ານກຳລັງຈະລຶບຜູ້ໃຊ້{' '}
          <span className='font-bold text-ink'>{pendingDeleteUser?.name}</span>
          {pendingDeleteUser ? ' (' + pendingDeleteUser.email + ')' : ''} — ການກະທຳນີ້ບໍ່ສາມາດຍົກເລີກໄດ້
        </p>
      </Modal>
        </>
      )}
    </div>
  );
}
