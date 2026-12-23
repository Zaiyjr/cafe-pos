-- Snapshot ຊື່ສິນຄ້າໃນບິນ + ເປີດໃຫ້ລຶບສິນຄ້າທີ່ເຄີຍຂາຍໂດຍບໍ່ທຳລາຍປະຫວັດ
-- NOTE: ຄົງ DEFAULT '' ໄວ້ຊົ່ວຄາວ ເພື່ອໃຫ້ app ເວີຊັນເກົ່າທີ່ຍັງແລ່ນຢູ່ລະຫວ່າງ rollout ສ້າງບິນໄດ້
ALTER TABLE "OrderItem" ADD COLUMN "productName" TEXT NOT NULL DEFAULT '';

-- Backfill ຊື່ສິນຄ້າໃຫ້ບິນເກົ່າທັງໝົດ
UPDATE "OrderItem" AS oi
SET "productName" = p."name"
FROM "Product" AS p
WHERE oi."productId" = p."id" AND oi."productName" = '';

-- ລຶບສິນຄ້າໄດ້ ແຕ່ OrderItem ຍັງຢູ່ (productId = NULL + snapshot ຊື່)
ALTER TABLE "OrderItem" DROP CONSTRAINT "OrderItem_productId_fkey";
ALTER TABLE "OrderItem" ALTER COLUMN "productId" DROP NOT NULL;
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;
