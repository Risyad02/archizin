export function deriveTahunBulan(tanggalTerbit: string | null): { tahun: number | null; bulan: number | null } {
  if (!tanggalTerbit) return { tahun: null, bulan: null };
  const [tahunStr, bulanStr] = tanggalTerbit.split("-");
  return { tahun: Number(tahunStr), bulan: Number(bulanStr) };
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function daysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const match = ISO_DATE.exec(dateStr.trim());
  let target: Date;
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    target = new Date(year, month - 1, day);
    if (
      target.getFullYear() !== year ||
      target.getMonth() !== month - 1 ||
      target.getDate() !== day
    ) {
      return null;
    }
  } else {
    target = new Date(dateStr);
    if (Number.isNaN(target.getTime())) return null;
    target.setHours(0, 0, 0, 0);
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffMs = target.getTime() - today.getTime();
  const days = Math.round(diffMs / (1000 * 60 * 60 * 24));
  return Object.is(days, -0) ? 0 : days;
}