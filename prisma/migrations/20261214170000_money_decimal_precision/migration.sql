-- ເງິນທັງໝົດເປັນ DECIMAL(12,2) ເພື່ອບໍ່ໃຫ້ Float ສະສົມຄວາມຜິດພາດຂອງເງິນ
-- ຄ່າເກົ່າຖືກປັດເປັນ 2 ຕຳແໜ່ງຕອນແປງປະເພດ
ALTER TABLE "Product"
  ALTER COLUMN "price" TYPE DECIMAL(12, 2) USING round("price"::numeric, 2);

ALTER TABLE "Order"
  ALTER COLUMN "totalAmount" TYPE DECIMAL(12, 2) USING round("totalAmount"::numeric, 2),
  ALTER COLUMN "discount" TYPE DECIMAL(12, 2) USING round("discount"::numeric, 2),
  ALTER COLUMN "finalAmount" TYPE DECIMAL(12, 2) USING round("finalAmount"::numeric, 2),
  ALTER COLUMN "cashReceived" TYPE DECIMAL(12, 2) USING round("cashReceived"::numeric, 2),
  ALTER COLUMN "changeAmount" TYPE DECIMAL(12, 2) USING round("changeAmount"::numeric, 2);

ALTER TABLE "OrderItem"
  ALTER COLUMN "price" TYPE DECIMAL(12, 2) USING round("price"::numeric, 2);
