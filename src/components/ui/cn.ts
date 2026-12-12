// รวม class names แบบมีเงื่อนไข (ไม่พึ่ง dependency เพิ่ม)
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}
