-- Index ສຳລັບ FK ຂອງ OrderItem: ລາຍລະອຽດບິນ ແລະ ON DELETE SET NULL ຕອນລຶບສິນຄ້າ
CREATE INDEX "OrderItem_orderId_idx" ON "OrderItem"("orderId");
CREATE INDEX "OrderItem_productId_idx" ON "OrderItem"("productId");
