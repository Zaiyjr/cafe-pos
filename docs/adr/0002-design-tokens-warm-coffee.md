# ADR-0002: Design Tokens 3 ຊັ້ນ + Warm Coffee

ສະຖານະ: Accepted (PR4 roadmap — feat/design-tokens-warm-coffee)

## ບໍລິບົດ
- ກ່ອນໜ້ານີ້ globals.css ມີ token ພຽງ 2 ຕົວ ສີກະຈາຍເປັນ class slate/gray/blue ກວ່າ 180 ຈຸດປົນ hex ໃນກຣາຟ ເຮັດໃຫ້ໜ້າໃໝ່ຫຼຸດໂທນງ່າຍ.
- ຕ້ອງການໂທນຮ້ານກາເຟທີ່ແຕກຕ່າງຈາກ POS ທົ່ວໄປ ແຕ່ອ່ານງ່າຍ ແລະໄວເວລາກົດຂາຍ (Dribbble cafe-pos ເປັນອ້າງອີງທ່າທາງ pageເທົ່ານັ້ນ ບໍ່ໄດ້ຄັດລອກ design).
- Tailwind ເວີຊັນປັດຈຸບັນເປັນ v4 (theme ໃນ CSS ບໍ່ແມ່ນຕັ້ງຄ່າ JS).

## ການຕັດສິນ
1. Token ແບບ 3 ຊັ້ນໃນ globals.css: Primitive (@theme ຄ່າດິບຕາມเฉด) -> Semantic (@theme inline ຊື່ຕາມຄວາມໝາຍເຊັ່ນ page/surface/ink/brand) -> Component (ເພີ່ມໃນ PR ui-primitives). ຫ້າມ hex ໃນ component.
2. ແບຣນ Warm Coffee: ພື້ນຄຣີມ coffee-50 ປຸ່ມຫຼັກ coffee-600 #8A5A2B (ຂາວເທິງພື້ນ 5.87:1) hover coffee-700 active coffee-800 accent caramel ໃຊ້ສະເພາະເນັ້ນ/graph ບໍ່ແມ່ນປຸ່ມຫຼັກ.
3. ທຸກຄູ່ຂໍ້ຄວາມ/ພື້ນທີ່ໃຊ້ງານຈິງວັດ contrast ດ້ວຍສູດ WCAG ແລ້ວຜ່ານ AA (ລາຍລະອຽດໃນ design.md) ink-muted ໃຊ້ neutral-600 ບໍ່ແມ່ນ 500 ເພາະຕ້ອງຜ່ານ 4.5:1.
4. Light-only ໃນວົງນີ້: semantic ເປັນຈຸດດຽວທີ່ຈະປ່ຽນສຳລັບ Dark Mode ໃນອະນາຄົດ primitive ຄົງເດີມ.

## ທາງເລືອກທີ່ປະຕິເສດ
- ເກັບສີຟ້າ blue-600 ແລ້ວເຮັດລະບົບ: ຜົນນ້ອຍກວ່າໃນການສ້າງໂຕຕົນຮ້ານ ທັງເຈົ້າຂອງເລືອກ Warm Coffee ແລ້ວ.
- ໃຊ້ external UI kit: ເພີ່ມ dependency ແລະບັງຄັບ style ຂອງຄົນອື່ນ ຂັດກັບ token ເອງ (ເລືອກຂຽນ primitives ເອງໃນ PR ຖັດໄປ).
- ກຳນົດພຽງເອກະສານໂດຍບໍ່ລົງ token: ກວດຫລຸດ scope ຍາກ ຈຳເປັນຕ້ອງມີ @theme ໃຫ້ Tailwind ສ້າງ class ໄດ້ຈິງ.

## ຜົນທີ່ຕາມມາ
- ໜ້າເວັບເກົ່າຍັງໃຊ້ palette ເກົ່າຈຳນວນຫລາຍຈົນກວ່າ PR redesign ແຕ່ລະໜ້າ (ໜີ້ລະບົບເກົ່າໃນ design.md ຫົວຂໍ້ 6) — ຫ້າມເພີ່ມຂອງປົນໃໝ່.
- ປຸ່ມ/ພື້ນທີ່ອອກແບບໃໝ່ຕ້ອງຜ່ານ contrast ຕາມຕາຕະລາງ ຖ້າຈະເພີ່ມສີໃໝ່ຕ້ອງຄິດໄລ່ແລະບັນທຶກໄວ້ໃນ design.md.
