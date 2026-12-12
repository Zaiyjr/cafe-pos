# ADR-0001: Google OAuth + PrismaAdapter + Onboarding provisioning

สถานะ: Accepted (PR3 — feat/google-oauth-onboarding)

## บริบท
- เดิมมีเฉพาะ Credentials (อีเมล+รหัสผ่าน) และ User.password เป็น required จึงรองรับบัญชี OAuth ที่ไม่มีรหัสผ่านไม่ได้
- ร้านกาแฟจำนวนมากมีอีเมล Google อยู่แล้ว การบังคับตั้งรหัสผ่านใหม่เป็นอุปสรรคตอนสมัคร
- Multi-tenant: การสร้าง Tenant ต้องไม่เกิดซ้ำจากอีเมลเดียวกัน และบัญชีเดิมต้องกลับเข้า tenant เดิมของตนเอง

## การตัดสินใจ
1. ใช้ PrismaAdapter (@auth/prisma-adapter) + โมเดลมาตรฐาน Account/Session/VerificationToken; User.password nullable + emailVerified/image (migration เดียวใน PR3)
2. Session คง JWT strategy เดิม (Session table มีไว้ตามสเปก adapter / อนาคต ไม่ได้ใช้ตอนนี้)
3. เปิด Google provider เฉพาะเมื่อมี GOOGLE_CLIENT_ID/SECRET ใน env; ปุ่ม UI เช็ก /api/auth/providers ก่อนแสดง
4. allowDangerousEmailAccountLinking เฉพาะ Google: อีเมลที่ตรงกับบัญชีเดิม (และ Google ยืนยัน email_verified แล้ว) จะ link เข้า tenant เดิม ไม่สร้างร้านซ้ำ
5. ยังไม่มีร้าน -> ห้ามสร้าง Tenant อัตโนมัติ: redirect /onboarding ให้ตั้งชื่อร้านก่อน แล้วสร้าง Tenant+Owner Role แบบ atomic ผ่าน POST /api/onboarding (slug ใช้ slugifyStoreName ร่วมกับ register)

## ทางเลือกที่ปฏิเสธ
- Manual signIn callback ไม่ใช้ adapter: ไม่ต้อง migration แต่ดูแลยาก เสี่ยงพฤติกรรม link/account เพี้ยน และขัดกับแนวทาง Auth.js
- สร้าง Tenant อัตโนมัติจากชื่อ Google profile: เร็วกว่าแต่ชื่อร้านผิดเพี้ยนและสร้างร้านขยะจากผู้ใช้ที่ยังไม่ตั้งใจเปิดร้าน
- บล็อกไม่ link (บังคับใช้รหัสผ่านเดิม): ปลอดภัยเชิงทฤษฎีแต่แย่สำหรับร้านที่จำรหัสผ่านไม่ได้ ทั้งที่ Google ยืนยันเจ้าของอีเมลให้แล้ว

## ผลที่ตามมา
- ต้องตั้งค่า Google Cloud Console + env เอง (docs/auth-setup.md) redirect URI ต้องตรงทุก environment
- บัญชี Google-only login ด้วยฟอร์มไม่ได้ (password ว่าง) — authorize คืน null อย่างปลอดภัย
- พนักงานคนที่สองของร้านเดียวกันที่ login Google เองจะกลายเป็นผู้ใช้ไม่มีร้าน -> onboarding (ยังไม่มี staff invite ใน scope นี้)
- JWT claims window: 60s revalidation ของ PR2 ยังทำงาน ทำให้ tenant ใหม่/การปิด tenant มีผลเอง
