# ADR-0004: State Management (TanStack Query + Zustand ແຍກປະເພດ)

ສະຖານະ: Accepted (Roadmap PR5 TanStack + PR6 Cart/Toast/Ui stores)

## ບໍລິບົດ
- ກ່ອນໜ້ານີ້ server state ເປັນ fetch ຊ້ຳໃນ hook ລະໜ້າ (ບໍ່ມີ cache/invalidate) cart ບໍ່ຮູ້ tenant ຈຶ່ງຄ້າງຂ້າມຮ້ານເມື່ອສະຫຼັບບັນຊີຢູ່ເຄື່ອງດຽວ.
- Toast ມີເຄື່ອງຂອງໃຜຂອງມັນໃນ hook (products/categories) ແຕ່ POS ໃຊ້ alert ແລະ delete ໃຊ້ confirm ແນວບໍ່ກົງກັນ.

## ການຕັດສິນ
1. **Server state -> TanStack Query**: products/categories/stats ເປັນ queries ໃນ queryKeys ກາງ (src/lib/api.ts) mutations invalidate ຫຼັງສຳເລັດ staleTime 30s retry 1 (stats retry 0). Hook ຄົງ return shape ເດີມ.
2. **Cart -> Zustand + persist ແບບ manual scoped**: ຕາໜ້າບັນທຶກແຍກ key `cafe-pos-cart:<tenantId>:<userId>` ກັບໄປເປັນເລີ່ມຕົ້ນສະເພາະຕອນ setScope ກົງກັບ session ປັດຈຸບັນ — ສະຫຼັບບັນຊີ/ຮ້ານບໍ່ເຫັນຕາໜ້າຂອງກັນ logout ເຄລຍຕາໜ້າໃນຄວາມຈຳ (clearScope) ແຕ່ຂອງທີ່ບັນທຶກໂຫຼດຄືນສະເພາະຄົນເດີມ.
3. **Toast -> Zustand store ກາງອັນດຽວ** + ToastViewport ໃນ Providers (ໝົດອັດຕະໂນມັດ 3 ວິນາທີ ປິດດ້ວຍມືໄດ້) ທຸກ hook ຍິງ push ອັນດຽວກັນ alert ໃນຕາໜ້າເອົາອອກ (confirm ລຶບສິນຄ້າຍັງຄົງຊົ່ວຄາວ ຈະຍ້າຍເປັນ Modal ໃນ PR ui-primitives).
4. **UI state -> Zustand uiStore**: sidebar ມືຖື ແລະ modal ຊຳລະເງິນ POS ຢູ່ທີ່ດຽວກັນ ແທນ useState ກະຈ່າຍໃນ layout/hook.
5. **Form/session ຄົງເດີມ**: ຟອມ admin ເປັນ local state ໃນ hook ຂອງມັນ session ອ່ານ NextAuth ເທົ່ານັ້ນ (ຫ້າມກ໊ອບ tenantId ເຂົ້າ store ອີກ cart scope ອ່ານຈາກ session ໂດຍກົງຕອນເຊັດ scope).

## ທາງເລືອກທີ່ປະຕິເສດ
- Persist ຕາໜ້າດ້ວຍ key ຄົງທີ່ຂອງ zustand/persist: rehydrate ໂຊຕາໜ້າຮ້ານອື່ນກ່ອນຮູ້ session ແລະຕ້ອງແກ້ຈ່ອຍ.
- ເກັບ server state ໃນ Zustand ທັງໝົດ: ຂາດ cache/inflight dedupe ທີ່ງານຂາຍຕ້ອງການ.
- ເຄລຍຕາໜ້າທີ່ບັນທຶກທີ້ງຕອນ logout: ງ່າຍແຕ່ລູກຄ້າ ພະນັກງານຄົນໃໝ່ເສຍງານກາງຄັນໂດຍບໍ່ຈຳເປັນ — scope ປ້ອງກັນຂ້າມຄົນໃຫ້ແລ້ວ (ເບິ່ງຂໍ້ 2).

## ຜົນທີ່ຕາມມາ
- ຕ້ອງຕັ້ງ cart scope ໃນ usePos ຈາກ session ທຸກຄັ້ງ (ຈຸດດຽວ) ຖ້າໜ້າໃໝ່ໃຊ້ cart ຕ້ອງເຮັດຄືກັນ.
- ຕາອໜ້າທີ່ບັນທຶກຢູ່ localStorage ຂອງເຄື່ອງດຽວ ເຄື່ອງ POS ຮ່ວມກັນຫລາຍຄົນຍັງປອດໄພເພາະແຍກ userId ຄົງເດີມ.
