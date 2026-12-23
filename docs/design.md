# Cafe POS Design System (DESIGN)

ເອກະສານນີ້ແມ່ນ **ແຫຼ່ງຄວາມຈິງດຽວ** ຂອງສີ ຕົວອັກສອນ ໄລຍະຫ່າງ ມຸມ ແລະ ຮູບແບບ component ທົ່ວລະບົບ.
ລຳດັບຄວາມສຳຄັນ: token ໃນ `src/app/globals.css` > ເອກະສານນີ້ > ໂຄ້ດໜ້າເວັບ. ໜ້າໃໝ່/ການແກ້ໄຂໃດໆຕ້ອງອ້າງ token ດ້ານລຸ່ມນີ້ — ຫ້າມຄິດສີ/ຂະໜາດຕົວເລກເອງໃນ component.

ບໍລິບົດ: ພາສາລາວກ່ອນ (Noto Sans Lao), ໜ້າຮ້ານ POS ໃຊ້ແຕະສຳຜັດ (touch) ໄວແລະຊັດ, ຮ້ານກາເຟໂທນ Warm Coffee ອົບອຸ່ນ.

## 1. ສີ — 3 ຊັ້ນ (Primitive, Semantic, Component)

ຫ້າມໃຊ້ hex ໂດຍກົງໃນ component. ໜ້າເວັບໃຊ້ **semantic** ເທົ່ານັ້ນ primitive ນິຍາມສະເພາະໃນ globals.css (@theme) ສ່ວນ semantic (@theme inline) ເປັນຕົວ map ຄວາມໝາຍ.
Semantic ເປັນຈຸດດຽວທີ່ຈະປ່ຽນເມື່ອເຮັດ Dark Mode ໃນອະນາຄົດ (Light-only ໃນວົງນີ້ ແຕ່ token ພ້ອມແລ້ວ).

| Semantic token | Utility ທີ່ໃຊ້ | ຄວາມໝາຍ | ອ້າງ primitive |
|---|---|---|---|
| `--color-page` | `bg-page` | พื้นหลังหน้า | coffee-50 #FBF7F0 |
| `--color-surface` | `bg-surface` | การ์ด/แผงหลัก | paper #FFFDF8 |
| `--color-surface-muted` | `bg-surface-muted` | พื้นรอง/ส่วนปิดใช้งาน | coffee-100 #F3EAD9 |
| `--color-surface-hover` | `hover:bg-surface-hover` | สถานะ hover พื้นผิว | neutral-100 #F3EFE8 |
| `--color-ink` | `text-ink` | ข้อความหลัก | neutral-900 #2B211A |
| `--color-ink-secondary` | `text-ink-secondary` | ข้อความรอง | neutral-700 #524639 |
| `--color-ink-muted` | `text-ink-muted` | ข้อความจาง/คำอธิบาย | neutral-600 #6B5D4A |
| `--color-line` | `border-line` | เส้นขอบทั่วไป | coffee-200 #E7D7BC |
| `--color-line-strong` | `border-line-strong` | ขอบ input ที่ต้องเห็นชัด | tan-500 #A98F6D |
| `--color-brand` | `bg-brand` | ปุ่มหลัก/CTA | coffee-600 #8A5A2B |
| `--color-brand-hover` / `-active` | `hover:bg-brand-hover` | hover/กด | coffee-700 / coffee-800 |
| `--color-brand-subtle` / `-ink` | `bg-brand-subtle` `text-brand-ink` | พื้นอ่อนแบรนด์ + ตัวอักษร | coffee-100 / coffee-700 |
| `--color-accent` (+ink/subtle) | `bg-accent` | เน้นเฉพาะจุด/ป้าย/กราฟเส้นที่สอง | caramel-500 / 700 / 100 |
| `--color-success` (+ink/subtle) | `bg-success` | สำเร็จ | #257A44 / #1F6B3A / #E5F2E6 |
| `--color-warning` (+ink/subtle) | `bg-warning` | คำเตือน | #9A6A12 / #7A520A / #FBF0D3 |
| `--color-danger` (+ink/subtle) | `bg-danger` | ลบ/ผิดพลาด | #B42318 / #9B2C1F / #FDECE8 |
| `--color-info` (+ink/subtle) | `bg-info` | ข้อมูล/ลิงก์รอง | #1B6AC0 / #185FA3 / #E3EFFA |
| `--color-focus` | `ring-focus` | วงโฟกัส | caramel-600 #B7791F |

Primitive scales (ນິຍາມສະເພາະໃນ globals.css): coffee 50-950 (ນ້ຳຕານກາເຟ), caramel 100/300/400/500/600/700, neutral 50-900 (ເທົາອຸ່ນແທນ slate/gray), tan-500, paper, ແລະ success/warning/danger/info 100/600/700.
ກົດຫ້າມສະເພາະ: coffee-500 ແລະ caramel-600 ໃຊ້ເປັນພື້ນປຸ່ມຂໍ້ຄວາມຂາວ **ບໍ່ຜ່ານ AA** (3.99:1) — ໃຊ້ໄດ້ສະເພາະຂອງແຕ່ງ/graph ທີ່ບໍ່ແມ່ນຂໍ້ຄວາມຂະໜາດນ້ອຍ.

### Contrast ທີ່ກວດແລ້ວ (WCAG AA)

| ຄູ່ສີ | ອັດຕາສ່ວນ | ຜ່ານລະດັບ |
|---|---|---|
| ink #2B211A บน page | 14.73:1 | AAA |
| ink-secondary บน page | 8.57:1 | AAA |
| ink-muted บน page / บน surface | 5.98:1 / 6.38:1 | AA |
| ขาว บน brand (ปุ่มหลัก) | 5.87:1 | AA |
| ขาว บน brand-hover | 8.24:1 | AAA |
| brand-ink บน brand-subtle | 6.90:1 | AA |
| success-ink บน success-subtle / ขาว บน success | 5.64:1 / 5.32:1 | AA |
| danger-ink บน danger-subtle / ขาว บน danger | 6.61:1 / 6.57:1 | AA |
| warning-ink บน warning-subtle / ขาว บน warning | 6.09:1 / 4.73:1 | AA |
| info-ink บน info-subtle / ขาว บน info | 5.61:1 / 5.43:1 | AA |
| focus บน page (ชิ้นส่วน UI) | 3.41:1 | ผ่านเกณฑ์ 3:1 |
| line-strong บน surface (ขอบ input) | 3.07:1 | ผ่านเกณฑ์ 3:1 |

## 2. ຕົວອັກສອນ (Typography)

ຟອນດຽວທົ່ວລະບົບ: **Noto Sans Lao** (ຕັ້ງເປັນ font-sans ໃນ layout) ນ້ຳໜັກທີ່ໂຫຼດ 300-700.
ນ້ຳໜັກໃຊ້ງານຈິງ: body 400, label/ປຸ່ມ 500-600, ຫົວຂໍ້ 600-700. ຫ້າມໃຊ້ 300 ສຳລັບເນື້ອຫາ.

| Token | Utility | ຂະໜາດ / line-height | ໃຊ້ສຳລັບ |
|---|---|---|---|
| `--text-caption` | `text-caption` | 12px / 1.5 | ປ້າຍກຳກັບນ້ອຍ/ໝາຍເຫດ (ນ້ອຍສຸດ) |
| `--text-body-sm` | `text-body-sm` | 14px / 1.571 | ເນື້ອຄວາມທົ່ວໄປໃນຕາຕະລາງ/ຟອມ |
| `--text-body` | `text-body` | 16px / 1.75 | ເນື້ອຄວາມຫຼັກ |
| `--text-lg` | `text-lg` | 18px / 1.667 | ເນັ້ນຮອງ |
| `--text-xl` | `text-xl` | 20px / 1.6 | ຫົວຂໍ້ການິດ |
| `--text-2xl` | `text-2xl` | 24px / 1.5 | ຫົວຂໍ້ໜ້າ/ຍອດລວມ |
| `--text-3xl` | `text-3xl` | 30px / 1.4 | ຕົວເລກສະຫຼຸບໃຫຍ່ |
| `--text-display` | `text-display` | 36px / 1.334 | ຍອດຊຳລະເງິນ POS |

- **ຫ້າມຕົວອັກສອນຕ່ຳກວ່າ 12px** — ຫ້າມ text-[9px]/[10px]/[11px] ໃນຂໍ້ຄວາມໃດໆ.
- ລາຄາ/ຍອດເງິນ/ຕົວເລກຕາຕະລາງ ໃຊ້ `tabular-nums` ສະເໝີ.
- Label ຕົວພິມໃຫຍ່+tracking ໄວ້ສະເພາະປ້າຍອັງກິດ — ພາສາລາວໃຊ້ປົກກະຕິ 12px semibold.

## 3. ໄລຍະຫ່າງ, ມຸມ, ເງົາ (Spacing, Radius, Shadow)

- Spacing: ພື້ນຖານ 4px ໃຊ້ Tailwind scale ທີ່ມີຢູ່ — ໜ້າໃໝ່ຫ້າມ arbitrary pixel spacing ເພື່ອແຕ້ມຮູບ (ຍົກເວັ້ນກໍລະນີ layout ພິເສດທີ່ລະບຸໃນ PR).
- Container ເນື້ອຫາ Admin/POS: `max-w-[1600px] mx-auto px-4 md:px-8` ເປັນມາດຕະຖານດຽວທຸກໜ້າ.
- Radius: `rounded-md` 12px ປຸ່ມ/input, `rounded-lg` 16px ການິດນ້ອຍ/ຮູບສິນຄ້າ, `rounded-xl` 20px ການິດ/ແຜງ POS, `rounded-2xl` 24px modal/hero card, `rounded-pill` 999px ສຳລັບ badge ພຽງຢ່າງດຽວ. ຫ້າມ rounded-3xl ໃນວຽກໃໝ່.
- Shadow: `shadow-card` · `shadow-pop` (dropdown/toast) · `shadow-modal`. ຫ້າມ shadow arbitrary.
- Motion: transition 150-200ms ປຸ່ມ POS ມີ active press ຊັດ.

## 4. ຂໍ້ກຳນົດ Component (ລາຍລະອຽດປະຕິບັດໃນ PR ui-primitives)

| Component | ພື້ນຖານ (semantic) | Hover | Active/Pressed | Disabled |
|---|---|---|---|---|
| Button primary | `bg-brand text-white` | `bg-brand-hover` | `bg-brand-active` + press | `bg-surface-muted text-ink-muted` |
| Button secondary | `bg-surface border-line-strong text-ink` | `bg-surface-hover` | — | ເນື້ອສີຈາງກວ່າ |
| Button danger | `bg-danger text-white` | ເຂັ້ມຂຶ້ນເລັກນ້ອຍ | — | ເນື້ອສີຈາງ |
| Input | `bg-surface border-line-strong text-ink` | `border-ink-muted` | focus: `ring-2 ring-focus` | `bg-surface-muted` |
| Card | `bg-surface border-line shadow-card rounded-xl` | — | — | — |
| Badge | subtle bg + ink ຄູ່ກັນ | — | — | — |

- ຂະໜາດປຸ່ມທົ່ວໄປສູງ 40-44px; ປຸັ້ມ POS (ເລືອກສິນຄ້າ/ຈຳນວນ/ຊຳລະ) **ຢ່າງໜ້ອຍ 48px**.
- ໄອຄອນ Lucide ເທົ່ານັ້ນ ຂະໜາດ 16/20/24.
- Chart ເສັ້ນສອງຊຸດ ໃຊ້ brand ກ່ອນ accent ຮອງ; ເສັ້ນແບ່ງຕາຕະລາງ line; ຫ້າມ hex ໃນ graph ເມື່ອ migrate ໜ້ານັ້ນແລ້ວ ໃຫ້ refs ຈາກ token.

ສ່ວນປະຕິບັດແລ້ວໃນ `src/components/ui/` (PR ui-primitives): Button, Input/Textarea/Select/FormField, Card (+Header/Title), Badge, Modal, Table (+TableWrap/THead/TBody/TR/TH/TD), Skeleton (+SkeletonCard), EmptyState, ແລະ `cx` helper — import ຈາກ `@/components/ui` ໃຊ້ໄດ້ເລີຍ ໜ້າໃໝ່ຫ້າມແຕ້ມປຸ່ມ/input ເອງນອກຈາກນີ້.

## 5. ກົດທີ່ຫ້າມ (ວຽກໃໝ່ທຸກ PR)

1. ຫ້າມ hex/rgb ໃນ `src/**` ນອກ globals.css (ຍົກເວັ້ນ overlay ດຳຂາວເຊັ່ນ bg-black/50 ແລະ ໄອຄອນ G ຂອງ Google).
2. ຫ້າມ palette ເກົ່າ slate-*/gray-*/blue-600 ໃນວຽກໃໝ່ — ໃຊ້ semantic ແທນ.
3. ຫ້າມຕົວອັກສອນຕ່ຳກວ່າ 12px ແລະ arbitrary text-[Npx].
4. ຫ້າມປຸ່ມ POS ຕ່ຳກວ່າ 44px ແລະຂໍ້ຄວາມສີຂາວບົນພື້ນທີ່ contrast ບໍ່ຜ່ານ AA ຕາມຕາຕະລາງຂ້າງເທິງ.
5. ຈຸດໃດບໍ່ມີ token ຮອງຮັບ ໃຫ້ເພີ່ມໃນ globals.css + ອັບເດດເອກະສານນີ້ໃນ PR ດຽວກັນ ຫ້າມ hardcode ຊົ່ວຄາວ.

## 6. ການກວດຫ້າມຫຼຸດ Scope (Guardrails) — ເຄລຍໜີ້ເກົ່າໝົດແລ້ວ (PR11)

- ໜີ້ລະບົບເກົ່າທັງໝົດ (palette ເກົ່າ/ຕົວນ້ອຍກວ່າ 12px/hex ໃນກຣາຟ) ຖືກເຄລຍໃນລະຫວ່າງ PR redesign POS/Admin/Auth ແລ້ວ — ທົ່ວ `src/` เหลือ 0 ລາຍການ (ກວດດ້ວຍ script ຂ້າງລຸ່ມ).
- `npm run check:design` (scripts/check-design-guardrails.mjs) ກວດ 6 ກົດ: hex ໂດຍກົງ, palette ເກົ່າ, ຕົວອັກສອນຕ່ຳກວ່າ 12px, font-black/extrabold, rounded-3xl, shadow arbitrary — ຂໍ້ຍົກເວັ້ນດຽວແມ່ນ globals.css (ນິຍາມ tokens) ແລະ SVG ໂລໂກ້ Google.
- CI: workflow `.github/workflows/design-guardrails.yml` ຮັນ script ດຽວກັນນີ້ທຸກ push/PR ເຂົ້າ develop ບໍ່ມີໃຜ merge ຖ້າ guardrail ຟ້ອງ.
- ກ່ອນ commit ງານ UI ໃຫ້ຮັນ `npm run check:design` ເສີຍກ່ອນ — ງ່າຍກວ່າລໍຖ້າ CI.

## 7. ADR ທີ່ກ່ຽວຂ້ອງ

- [ADR-0001](adr/0001-google-oauth-onboarding.md) — Google OAuth (ນອກຂອບເຂດສີ/ຕົວອັກສອນ)
- [ADR-0002](adr/0002-design-tokens-warm-coffee.md) — token 3 ຊັ້ນ + Warm Coffee + light-only/dark-ready
- [ADR-0003](adr/0003-typography-scale.md) — Noto Sans Lao + scale + ຫ້າມຕ່ຳກວ່າ 12px
