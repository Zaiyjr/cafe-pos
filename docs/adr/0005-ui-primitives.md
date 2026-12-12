# ADR-0005: UI Primitives ຂຽນເອງໃນ `src/components/ui/` (ບໍ່ໃຊ້ external UI kit)

ສະຖານະ: Accepted (Roadmap PR7 — feat/ui-primitives)

## ບໍລິບົດ
- ກ່ອນໜ້ານີ້ແຕ່ລະໜ້ານິຍາມ class ປຸ່ມ/input/modal ເອງຊ້ຳກັນ (ເຊັ່ນ Input ທ້ອງຖິ່ນໃນໜ້າ products ໃຊ້ slate/blue) ແລະໃຊ້ native alert/confirm ສຳລັບການຢືນຢັນ.
- Design tokens (ADR-0002) ພ້ອມແລ້ວ ແຕ່ຍັງບໍ່ມີ component ໃຫ້ໜ້າໃໝ່ໃຊ້ ຈຶ່ງມີແນວໂນ້ມ hardcode ສີ/ຂະໜາດຊ້ຳອີກ.

## ການຕັດສິນ
1. ຂຽນ primitives ເອງໃນ src/components/ui/ (Button, Input/Textarea/Select/FormField, Card, Badge, Modal, Table, Skeleton, EmptyState) ໂດຍບໍ່ເພີ່ມ UI library ພາຍນອກ — ມີພຽງ lucide-react ສຳລັບໄອຄອນຕາມເດີມ.
2. ທຸກ component ໃຊ້ semantic tokens ຈາກ globals.css (brand/surface/ink/line/focus…) ແລະ typography scale ຕາມ spec ໃນ design.md ຫົວຂໍ້ 4 — ຫ້າມ hex/palette classes ໃນ ui/.
3. Button ມີ variant primary/secondary/ghost/danger ແລະ size sm/md/lg/pos(pos ຕັ້ງເປົ້າแตะ 48px) ພ້ອມ loading/disabled/focus-ring. Modal ປິດດ້ວຍ Escape/backdrop ຄີກນອກ ແລະມີ role dialog.
4. ພິສູດການໃຊ້ທັນທີໃນໜ້າສິນຄ້າ: Input ກາງແທນ local Input ແລະ Modal ຢືນຢັນແທນ confirm() (hook ເປີດ pendingDeleteId ໃຫ້ page ຄວບຄຸມ) — confirm() native ຖືກຖອດອອກຈາກລະບົບທັງໝົດ.
5. ຍ້າຍໜ້າເວັບທີ່ເຫລືອໄປໃຊ້ primitives ເປັນໜ້າໆໃນ PR redesign ถัดໄປ (POS/Admin/Auth) ບໍ່ແມ່ນໃນ PR ດຽວນີ້.

## ທາງເລືອກທີ່ປະຕິເສດ
- ຕິດຕັ້ງ UI kit สำเร็จรูป (shadcn/ui, MUI ฯลฯ): ໄວກວ່າແຕ່ style ບັງຄັບຂອງຫ້ອງສະໝຸດແລະຂັດ token Warm Coffee ທີ່ລະບຸໄວ້ ພ້ອມ dependency ຕໍ່ເນື່ອງຕ້ອງບຳລຸງ.
- ຄົງໄວ້ໃຫ້ແຕ່ລະໜ້າຂຽນ class ເອງ: ກະຈ່າຍແລະບໍ່ມີບ່ອນກວດຫລຸດ scope.

## ຜົນທີ່ຕາມມາ
- ໜ້າໃໝ່ຕ້ອງ import จาก @/components/ui ຖ້າມີ component ພຽງພໍ ແລ້ວ — ຖ້າຂາດໃຫ້ເພີ່ມໃນ ui/ ໃນ PR ດຽວກັນ.
- ການປ່ຽນຕາຕະລາງ spec ໃຫ້ເກີດຜົນທົ່ວລະບົບຜ່ານ variant ດຽວ ບໍ່ແມ່ນກະຈ່າສແກ້ແຕ່ລະໜ້າ.
