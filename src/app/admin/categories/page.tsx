'use client';

import { useCategory } from './hooks/useCategory';
import { useSession } from 'next-auth/react';
import { Pencil, Tags, Trash2 } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Modal, Table, TableWrap, TBody, TD, THead, TH, TR } from '@/components/ui';

export default function AdminCategoriesPage() {
  const {
    categories,
    newCategoryName,
    setNewCategoryName,
    isLoading,
    handleCreateCategory,
    isCreating,
    editingCategory,
    editCategoryName,
    setEditCategoryName,
    openEditCategory,
    closeEditCategory,
    handleUpdateCategory,
    isUpdating,
    pendingDeleteCategory,
    setPendingDeleteCategory,
    handleConfirmDeleteCategory,
    isDeleting,
  } = useCategory();
  const { data: session } = useSession();
  const canManageCategories =
    !!session?.user?.isSuperAdmin || (session?.user?.permissions || []).includes('MANAGE_CATEGORIES');

  return (
    <div className='mx-auto w-full max-w-[1600px] space-y-6 p-4 md:p-8'>
      <div className='flex items-center gap-3'>
        <span className='inline-flex h-12 w-12 items-center justify-center rounded-lg bg-brand-subtle text-brand-ink'>
          <Tags size={24} />
        </span>
        <div>
          <h1 className='text-2xl font-bold tracking-tight text-ink'>ຈັດການປະເພດສິນຄ້າ</h1>
          <p className='mt-0.5 text-body-sm text-ink-muted'>ໝວດໝູ່ຂອງເມນູໃນຮ້ານ — ໃຊ້ຈັດລະບຽບໜ້າ POS</p>
        </div>
      </div>

      <div className='grid grid-cols-1 gap-6 md:grid-cols-3'>
        {canManageCategories && (
          <Card className='h-fit'>
            <h2 className='mb-4 text-lg font-bold text-ink'>ເພີ່ມປະເພດໃໝ່</h2>
            <form onSubmit={handleCreateCategory} className='space-y-4'>
              <Input
                label='ຊື່ປະເພດສິນຄ້າ'
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder='ເຊັ່ນ: ກາເຟຮ້ອນ, ເບເກີຣີ'
              />
              <Button type='submit' variant='primary' size='lg' className='w-full' loading={isCreating}>
                ບັນທຶກ
              </Button>
            </form>
          </Card>
        )}

        <Card padded={false} className={canManageCategories ? 'overflow-hidden md:col-span-2' : 'overflow-hidden md:col-span-3'}>
          <div className='flex items-center gap-3 border-b border-line px-5 py-4'>
            <h2 className='text-lg font-bold text-ink'>ລາຍການທັງໝົດ</h2>
            <Badge tone='brand'>{categories.length}</Badge>
          </div>
          {isLoading ? (
            <p className='px-5 py-10 text-center text-body-sm font-semibold text-ink-muted'>ກຳລັງໂຫຼດ...</p>
          ) : categories.length === 0 ? (
            <EmptyState
              icon={<Tags size={26} />}
              title='ບໍ່ມີປະເພດສິນຄ້າ'
              description='ເພີ່ມປະເພດໃໝ່ຈາກຟອມດ້ານຊ້າຍເພື່ອຈັດເມນູໃນຮ້ານ'
            />
          ) : (
            <TableWrap>
              <Table>
                <THead>
                  <TR>
                    <TH className='w-20'>#</TH>
                    <TH>ຊື່ປະເພດ</TH>
                    {canManageCategories && <TH className='text-right'>ການຈັດການ</TH>}
                  </TR>
                </THead>
                <TBody>
                  {categories.map((category, index) => (
                    <TR key={category.id}>
                      <TD className='tabular-nums text-ink-muted'>{index + 1}</TD>
                      <TD className='font-semibold text-ink'>{category.name}</TD>
                      {canManageCategories && (
                        <TD>
                          <div className='flex flex-wrap items-center justify-end gap-2'>
                            <Button size='sm' variant='secondary' leftIcon={<Pencil size={16} />} onClick={() => openEditCategory(category)}>
                              ແກ້ໄຂ
                            </Button>
                            <Button
                              size='sm'
                              variant='ghost'
                              className='text-danger-ink'
                              leftIcon={<Trash2 size={16} />}
                              onClick={() => setPendingDeleteCategory(category)}
                            >
                              ລຶບ
                            </Button>
                          </div>
                        </TD>
                      )}
                    </TR>
                  ))}
                </TBody>
              </Table>
            </TableWrap>
          )}
        </Card>
      </div>

      <Modal
        open={editingCategory !== null}
        onClose={closeEditCategory}
        title='ແກ້ໄຂປະເພດສິນຄ້າ'
        footer={(
          <>
            <Button variant='secondary' onClick={closeEditCategory}>
              ຍົກເລີກ
            </Button>
            <Button variant='primary' loading={isUpdating} onClick={handleUpdateCategory}>
              ບັນທຶກ
            </Button>
          </>
        )}
      >
        <Input
          label='ຊື່ປະເພດສິນຄ້າ'
          value={editCategoryName}
          onChange={(e) => setEditCategoryName(e.target.value)}
        />
      </Modal>

      <Modal
        open={pendingDeleteCategory !== null}
        onClose={() => setPendingDeleteCategory(null)}
        title='ຢືນຢັນການລຶບປະເພດສິນຄ້າ'
        size='sm'
        footer={(
          <>
            <Button variant='secondary' onClick={() => setPendingDeleteCategory(null)}>
              ຍົກເລີກ
            </Button>
            <Button variant='danger' loading={isDeleting} onClick={handleConfirmDeleteCategory}>
              ລຶບປະເພດ
            </Button>
          </>
        )}
      >
        <p className='text-body-sm text-ink-secondary'>
          ທ່ານກຳລັງຈະລຶບປະເພດ <span className='font-bold text-ink'>{pendingDeleteCategory?.name}</span> — ການກະທຳນີ້ບໍ່ສາມາດຍົກເລີກໄດ້
        </p>
      </Modal>
    </div>
  );
}
