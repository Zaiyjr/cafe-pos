/** ດຶງຂໍ້ຄວາມຈາກ error ທີ່ບໍ່ຮູ້ຊະນິດ (catch ແບບ unknown) ໂດຍບໍ່ throw ຊ້ຳ */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return '';
}
