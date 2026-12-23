# ການຕັ້ງຄ່າ Google Sign-In

## ພາບລວມ
ປຸ່ມ Google ຈະປາກົດຢູ່ໜ້າ Login/Register ພຽງເມື່ອຕັ້ງ GOOGLE_CLIENT_ID ແລະ GOOGLE_CLIENT_SECRET ແລ້ວເທົ່ານັ້ນ (ກວດຜ່ານ /api/auth/providers) ຖ້າບໍ່ຕັ້ງຄ່າ ໜ້າຍັງໃຊ້ງານດ້ວຍອີເມວ+ລະຫັດຜ່ານໄດ້ປົກກະຕິ

## ຂັ້ນຕອນ (Google Cloud Console)
1. ໄປທີ່ console.cloud.google.com ສ້າງ Project ໃໝ່ (ຫຼືເລືອກອັນເກົ່າ)
2. APIs & Services -> OAuth consent screen: User type External, ຊື່ແອັບ Cafe POS, Support email ຂອງເຈົ້າ; ຕັ້ງ Publishing status ເປັນ In production (ຫຼືເພີ່ມ test users ກ່ອນຖ້າຍັງທົດລອງ)
3. APIs & Services -> Credentials -> Create Credentials -> OAuth client ID: Application type = Web application
4. Authorized redirect URIs:
   - http://localhost:3000/api/auth/callback/google (local)
   - https://<production-domain>/api/auth/callback/google (ເມື່ອ deploy ຈິງ ເພີ່ມແຍກພາຍຫຼັງ)
5. ໃສ່ຄ່າໃນ .env (ຫ້າມ commit, ຫ້າມສົ່ງໃນ chat): GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET ແລະ AUTH_URL=http://localhost:3000
6. Restart dev server ແລ້ວກົດປຸ່ມ Google ເພື່ອທົດສອບ

## ພຶດຕິກຳຕາມກໍລະນີ
| ກໍລະນີ | ຜົນ |
|---|---|
| ຮ້ານໃໝ່ (ບໍ່ເຄີຍໃຊ້ Google) | ສ້າງ User ຊົ່ວຄາວ (ບໍ່ມີຮ້ານ) -> ໄປ /onboarding ຕັ້ງຊື່ຮ້ານ -> ສ້າງ Tenant+Owner -> ເຂົ້າ POS |
| ອີເມວກົງກັບບັນຊີລະຫັດຜ່ານເກົ່າ | Link ທັນທີ ເຂົ້າ tenant ເດີມ (ບໍ່ສ້າງຮ້ານຊ້ຳ) |
| ເຂົ້າ Google ເຄີຍແລ້ວ ມີຮ້ານແລ້ວ | ເຂົ້າ POS ປົກກະຕິ |
| Tenant ປິດໃຊ້ງານ (isActive=false) | ປະຕິເສດການເຂົ້າ |
| ຍົກເລີກ consent | ກັບ Login ພ້ອມຂໍ້ຄວາມຜິດພາດ |

## ຄວາມປອດໄພ
- ຫ້າມ commit .env (ຢູ່ໃນ .gitignore ແລ້ວ) ສ່ວນ .env.example ແມ່ນໄຟລ໌ຕົວຢ່າງຄ່າຫວ່າງເທົ່ານັ້ນ
- ຖ້າ Client Secret ຮົ່ວ ໃຫ້ rotate ທັນທີໃນ Google Cloud Console
- ຮັບສະເພາະອີເມວທີ່ Google ຢັ້ງຢືນແລ້ວ (email_verified=true ເຊັກໃນ signIn callback)

## Troubleshooting
- ປຸ່ມ Google ບໍ່ປາກົດ: ເຊັກວ່າໃສ່ env ຄົບທັງຄູ່ແລ້ວ restart server, ເປີດ /api/auth/providers ຕ້ອງເຫັນ google
- redirect_uri_mismatch: redirect URI ໃນ Google Console ບໍ່ກົງກັບ domain/port ທີ່ແລ່ນ
- access_blocked / testing: ແອັບຍັງເປັນ Testing ແລະບັນຊີບໍ່ຢູ່ໃນ test users
