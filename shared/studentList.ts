export interface ParsedRow { fullName: string; className: string }

const norm = (v: string) => v.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Finds the header row (it may sit under title rows) and maps columns to students. */
export function toStudents(rows: string[][]): ParsedRow[] {
  if (!rows.length) return [];
  const isSurname = (h: string) => /^(ho|hodem|holot|hovadem|hotendem|hovatendem|hovatenlot)$/.test(h);
  const isOther = (h: string) => /^(stt|lop|tenlop|sbd|sobaodanh|ngaysinh|gioitinh)$/.test(h);
  // A title such as "Họ và tên GVCN: …" must not pass for the header: a loosely worded one needs a known column beside it.
  const isName = (h: string, _i: number, row: string[]) =>
    /^((hovaten|hoten)(hocsinh|thisinh|hs)?(batbuoc)?|ten(hocsinh|hs)?)$/.test(h) || (/^(hovaten|hoten)/.test(h) && !isSurname(h) && row.some(isOther));
  let name = 0, cls = 1, start = 0, surname = -1, extra = -1;
  const at = rows.slice(0, 10).findIndex((r) => r.map(norm).some(isName));
  if (at >= 0) {
    const head = rows[at]!.map(norm);
    name = head.findIndex(isName);
    cls = head.findIndex((h) => h === 'lop' || h === 'tenlop');
    start = at + 1;
    surname = head.findIndex(isSurname);
    if (surname >= 0 && head.indexOf('ten') >= 0) name = head.indexOf('ten');
    else {
      surname = -1;
      // "Họ và tên" merged over two columns: the given name sits under an empty or repeated header.
      if (head[name + 1] === '' || head[name + 1] === head[name]) extra = name + 1;
    }
  } else if (rows[0]!.map(norm).some((h) => h === 'stt' || h === 'lop') || rows.some((r) => /^\d*$/.test(r[0] ?? ''))) {
    // Without a header the first column must be the name; guessing here would create accounts named "1", "2"…
    throw new Error('Không tìm thấy cột “Họ và tên”. Hãy thêm dòng tiêu đề “Họ và tên, Lớp” vào tệp.');
  }
  // That column is a given name only if most rows hold capitalised words there; otherwise it is an unlabelled note.
  const given = (v = '') => /^\p{Lu}[\p{L}\p{M}]*( \p{Lu}[\p{L}\p{M}]*)?$/u.test(v);
  const data = rows.slice(start).filter((r) => r[name]);
  if (extra >= 0 && data.filter((r) => given(r[extra])).length * 2 <= data.length) extra = -1;
  const full = (r: string[]) => {
    const tail = extra >= 0 && given(r[extra]) ? r[extra] : '';
    return [surname >= 0 ? r[surname] : '', r[name], tail].filter(Boolean).join(' ').replace(/\s+/g, ' ');
  };
  return data.map((r) => ({
    fullName: full(r),
    className: (cls >= 0 ? r[cls] : '') || '12A4',
  }));
}
