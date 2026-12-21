"use client";

import { useProduct } from "./hooks/useProduct";
import { useSession } from 'next-auth/react';
import { Button, Input, Modal } from '@/components/ui';

export default function AdminProductsPage() {
  const {
    products,
    categories,
    editingId,
    form,
    categoryModal,
    handleSaveProduct,
    setEditForm,
    handleDeleteProduct,
    pendingDeleteId,
    confirmDeleteProduct,
    cancelDeleteProduct,
  } = useProduct();

  const { data: session } = useSession();
  const permissions = session?.user?.permissions || [];
  const isSuperAdmin = !!session?.user?.isSuperAdmin;
  const canCreateProduct = isSuperAdmin || permissions.includes('CREATE_PRODUCT');
  const canEditProduct = isSuperAdmin || permissions.includes('EDIT_PRODUCT');
  const canDeleteProduct = isSuperAdmin || permissions.includes('DELETE_PRODUCT');

  // 🚀 Logic Preview: ໃຊ້ຄ່າທີ່ມີ (imageBase64 ຈະມີຄວາມສຳຄັນກວ່າ imageUrl)
  const previewImage = form.imageBase64 || form.imageUrl;

  return (
    <div className="p-4 md:p-8 bg-page min-h-screen font-sans text-ink antialiased relative w-full max-w-[1600px] mx-auto space-y-6 md:space-y-8">
      
      {/* Toast แสดงผ่าน ToastViewport กลางใน Providers แล้ว */}
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-ink tracking-tight flex items-center gap-2.5">
            <span className="p-2 bg-brand-subtle text-brand-ink rounded-2xl text-xl">📦</span>
            ຈັດການເມນູສິນຄ້າ
          </h1>
          <p className="text-caption md:text-body-sm text-ink-muted mt-1">ເພີ່ມ, ແກ້ໄຂ ແລະ ຄວບຄຸມລາຍການອາຫານ/ເຄື່ອງດື່ມທັງໝົດໃນຮານຂອງທ່ານ</p>
        </div>
      </div>

      {/* Main Grid Layout (ລຽງແນວຕັ້ງໃນມືຖື, ແນວຂວາງໃນຈໍໃຫຍ່) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8 items-start">
        
        {/* ---------------------------------------------------- */}
        {/* 📁 ຝັ່ງຊ້າຍ: ຟອມເພີ່ມ/ແກ້ໄຂເມນູ (ເປັນ Sticky เฉพาะจอใหญ่) */}
        {/* ---------------------------------------------------- */}
        <div className="bg-surface p-5 md:p-6 rounded-xl shadow-card border border-line space-y-5 md:sticky md:top-6">
          <div className="border-b border-line pb-3">
            <h2 className="text-body md:text-lg font-bold text-ink flex items-center gap-2">
              {editingId ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                  ແກ້ໄຂເມນູສິນຄ້າ
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-brand-subtle0" />
                  ເພີ່ມເມນູໃໝ່
                </>
              )}
            </h2>
          </div>

          <form onSubmit={handleSaveProduct} className="space-y-4 md:space-y-5">
            {/* ສ່ວນເລືອກຮູບພາບ */}
            <div>
              <label className="block text-caption font-bold uppercase tracking-wider text-ink-muted mb-2">
                ຮູບພາບສິນຄ້າ
              </label>
              <div className="flex bg-surface-muted p-1 rounded-xl mb-3 border border-line-strong/50">
                <button
                  type="button"
                  onClick={() => form.setImageType("file")}
                  className={`flex-1 py-2 rounded-lg text-caption font-bold transition-all ${
                    form.imageType === "file" 
                      ? "bg-surface text-brand-ink shadow-card" 
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  📁 ອັບໂຫຼດໄຟລ໌
                </button>
                <button
                  type="button"
                  onClick={() => form.setImageType("url")}
                  className={`flex-1 py-2 rounded-lg text-caption font-bold transition-all ${
                    form.imageType === "url" 
                      ? "bg-surface text-brand-ink shadow-card" 
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  🔗 ວາງລິ້ງ URL
                </button>
              </div>

              {form.imageType === "file" ? (
                <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-line-strong rounded-2xl cursor-pointer hover:bg-page hover:border-brand transition-colors group">
                  <span className="text-xl mb-1 group-hover:scale-110 transition-transform">📸</span>
                  <span className="text-caption font-medium text-ink-muted group-hover:text-brand-ink transition-colors">
                    ກົດເພື່ອເລືອກໄຟລ໌ຮູບພາບ
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={form.handleFileChange}
                  />
                </label>
              ) : (
                <input
                  type="text"
                  value={form.imageUrl}
                  onChange={(e) => form.setImageUrl(e.target.value)}
                  placeholder="ວາງ URL ຂອງຮູບພາບຢູ່ບ່ອນນີ້..."
                  className="w-full px-4 py-2.5 bg-surface-muted border border-line-strong rounded-xl focus:outline-none focus:ring-2 focus:ring-focus/20 focus:border-brand text-body-sm transition-all placeholder:text-ink-muted"
                />
              )}

              {/* Preview ຮູບພາບ */}
              {previewImage && (
                <div className="mt-4 relative w-full h-36 rounded-2xl overflow-hidden border border-line group shadow-inner">
                  {/* eslint-disable-next-line @next/next/no-img-element -- preview ຮັບ data URL/URL ຜູ້ໃຊ້ ບໍ່ໄດ້ຜ່ານ next/image */}
                  <img
                    src={previewImage}
                    alt="Preview"
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                  <button
                    type="button"
                    onClick={() => {
                      form.setImageUrl("");
                      form.setImageBase64("");
                    }}
                    className="absolute top-2.5 right-2.5 bg-black/60 hover:bg-danger-ink text-white w-7 h-7 rounded-xl text-caption flex items-center justify-center transition-all shadow-md active:scale-90"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>

            <Input
              label="👑 ຊື່ເມນູສິນຄ້າ"
              placeholder="ຕົວຢ່າງ: ອາເມຣິກາໂນ້ເຢັນ"
              value={form.name}
              onChange={(e) => form.setName(e.target.value)}
            />
            
            <Input
              label="💰 ລາຄາສິນຄ້າ (ກີບ)"
              type="number"
              placeholder="0"
              value={form.price}
              onChange={(e) => form.setPrice(e.target.value)}
            />

            {/* ສ່ວນເລືອກປະເພດ */}
            <div>
              <label className="block text-caption font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                🗂️ ປະເພດເມນູ
              </label>
              <div className="flex gap-2 w-full items-center">
                <div className="flex-1 min-w-0">
                  <select
                    value={form.categoryId}
                    onChange={(e) => form.setCategoryId(e.target.value)}
                    className="w-full px-4 py-2.5 border border-line-strong rounded-xl bg-surface-muted text-ink-secondary text-body-sm font-bold focus:outline-none focus:ring-2 focus:ring-focus/20 focus:border-brand transition-all cursor-pointer"
                  >
                    <option value="" className="text-ink-muted">-- ເລືອກປະເພດ --</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                {canCreateProduct && (
                <button
                  type="button"
                  onClick={() => categoryModal.setIsOpen(true)}
                  className="p-2.5 bg-surface-muted hover:bg-surface-hover text-ink-secondary font-bold rounded-xl transition-all active:scale-95 text-lg h-[42px] w-[42px] flex items-center justify-center flex-shrink-0"
                  title="ເພີ່ມປະເພດໃໝ່"
                >
                  +
                </button>
                )}
              </div>
            </div>

            {/* ປຸ່ມບັນທຶກ — ສະແດງສະເພາະເມື່ອມີສິດສ້າງ (ເພີ່ມໃໝ່) ຫຼື ແກ້ໄຂ (ຕອນແກ້ໄຂ) */}
            {(editingId ? canEditProduct : canCreateProduct) && (
            <Button type="submit" variant="primary" size="lg" className="mt-2 w-full">
              {editingId ? "ອັບເດດຂໍ້ມູນເມນູ" : "ບັນທຶກເມນູເຂົ້າລະບົບ"}
            </Button>
            )}
          </form>
        </div>

        {/* ---------------------------------------------------- */}
        {/* 📊 ຝັ່ງຂວາ: ຕາຕະລາງລາຍການເມນູທັງໝົດ */}
        {/* ---------------------------------------------------- */}
        <div className="lg:col-span-2 bg-surface rounded-xl shadow-card border border-line overflow-hidden">
          <div className="p-4 md:p-6 border-b border-line flex justify-between items-center bg-surface">
            <div>
              <h2 className="text-body md:text-lg font-bold text-ink">
                ລາຍການເມນູທັງໝົດ
              </h2>
              <p className="text-caption text-ink-muted mt-0.5">ລາຍຊື່ສິນຄ້າທີ່ກຳລັງເປີດໃຊ້ງານໃນຮ້ານ</p>
            </div>
            <span className="px-3 py-1 bg-brand-subtle text-brand-ink text-caption font-bold rounded-full">
              {products.length} ລາຍການ
            </span>
          </div>

          {/* 🚀 ປ້ອງກັນຕາຕະລາງແຕກ/ເຍ້ໃນ Mobile ດ້ວຍ overflow-x-auto ແລະ min-w */}
          <div className="w-full overflow-x-auto rounded-b-3xl">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-surface-muted/70 border-b border-line text-ink-muted text-caption font-bold uppercase tracking-wider">
                  <th className="py-4 px-6 text-center w-20">ຮູບ</th>
                  <th className="py-4 px-4">ชື່ເມນູ</th>
                  <th className="py-4 px-4">ປະເພດ</th>
                  <th className="py-4 px-4 text-right">ລາຄາ</th>
                  <th className="py-4 px-6 text-center w-28">ຈັດການ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-ink-secondary text-caption md:text-body-sm font-medium">
                {products.map((product) => (
                  <tr key={product.id} className="hover:bg-page transition-colors group">
                    {/* ບ່ອນສະແດງຮູບ */}
                    <td className="py-3 px-6 text-center">
                      <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl overflow-hidden border border-line shadow-card mx-auto bg-surface-muted">
                        {/* eslint-disable-next-line @next/next/no-img-element -- ຮູບສິນຄ້າເປັນ URL ພາຍນອກ ບໍ່ໄດ້ຕັ້ງ remotePatterns */}
                        <img
                          src={product.image || "https://placehold.co/100"}
                          className="w-full h-full object-cover group-hover:scale-110 transition duration-300"
                          alt={product.name}
                        />
                      </div>
                    </td>
                    
                    {/* ຊື່ເມນູ */}
                    <td className="py-3 px-4 font-bold text-ink">
                      {product.name}
                    </td>
                    
                    {/* ປະເພດເມນູ */}
                    <td className="py-3 px-4">
                      <span className="inline-block bg-surface-muted text-ink-secondary text-caption px-2.5 py-1 rounded-lg font-bold">
                        {product.category?.name || "ທົ່ວໄປ"}
                      </span>
                    </td>
                    
                    {/* ລາຄາ */}
                    <td className="py-3 px-4 text-right font-bold text-brand-ink text-body-sm md:text-body">
                      {product.price.toLocaleString()}{" "}
                      <span className="text-caption font-normal text-ink-muted">ກີບ</span>
                    </td>
                    
                    {/* ປຸ່ມກົດ Action */}
                    <td className="py-3 px-6 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {canEditProduct && (
                        <button
                          onClick={() => setEditForm(product)}
                          className="w-8 h-8 flex items-center justify-center bg-surface-muted hover:bg-accent-subtle text-ink-muted hover:text-accent-ink rounded-xl transition-colors active:scale-90 shadow-card text-caption"
                          title="ແກ້ໄຂ"
                        >
                          ✏️
                        </button>
                        )}
                        {canDeleteProduct && (
                        <button 
                          onClick={() => handleDeleteProduct(product.id)}
                          className="w-8 h-8 flex items-center justify-center bg-surface-muted hover:bg-danger-subtle text-ink-muted hover:text-danger-ink rounded-xl transition-colors active:scale-90 shadow-card text-caption"
                          title="ລຶບ"
                        >
                          🗑️
                        </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {products.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-ink-muted font-medium">
                      📭 ບໍ່ມີລາຍການເມນູສິນຄ້າໃນລະບົບ
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <Modal
          open={categoryModal.isOpen}
          onClose={() => categoryModal.setIsOpen(false)}
          title="ເພີ່ມປະເພດສິນຄ້າໃໝ່"
          size="sm"
        >
          <form onSubmit={categoryModal.handleCreate} className="space-y-4">
            <Input
              label="ຊື່ປະເພດສິນຄ້າ"
              placeholder="ເຊັ່ນ: ກາເຟຮ້ອນ, ເບເກີຣີ"
              value={categoryModal.name}
              onChange={(e) => categoryModal.setName(e.target.value)}
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => categoryModal.setIsOpen(false)}>
                ຍົກເລີກ
              </Button>
              <Button type="submit" variant="primary">
                ບັນທຶກ
              </Button>
            </div>
          </form>
        </Modal>

        <Modal
          open={pendingDeleteId !== null}
          onClose={cancelDeleteProduct}
          title="ຢືນຢັນການລຶບສິນຄ້າ"
          size="sm"
          footer={(
            <>
              <Button variant="secondary" onClick={cancelDeleteProduct}>
                ຍົກເລີກ
              </Button>
              <Button variant="danger" onClick={confirmDeleteProduct}>
                ລຶບສິນຄ້າ
              </Button>
            </>
          )}
        >
          <p className="text-body-sm text-ink-secondary">
            ທ່ານຕ້ອງການລຶບສິນຄ້ານີ້ແທ້ບໍ່? ການກະທຳນີ້ບໍ່ສາມາດຍົກເລີກໄດ້
          </p>
        </Modal>
      </div>
    </div>
  );
}
