/**
 * Vietnamese banking abbreviations used across VAB documents. Staff ask with either form ("KHDN" or
 * "khách hàng doanh nghiệp") while a document may use only one, so retrieval searches for both.
 * Keys and phrases are written without diacritics because matching runs on accent-folded text.
 */
const GLOSSARY: Record<string, string> = {
  khdn: "khach hang doanh nghiep",
  khtc: "khach hang to chuc",
  khcn: "khach hang ca nhan",
  tktt: "tai khoan thanh toan",
  qlkh: "quan ly khach hang",
  qhkh: "quan he khach hang",
  qttd: "quan tri tin dung",
  httd: "ho tro tin dung",
  tsc: "tru so chinh",
  pgd: "phong giao dich",
  dvkd: "don vi kinh doanh",
  ttdvkh: "trung tam dich vu khach hang",
  nhs: "ngan hang so",
  nhdt: "ngan hang dien tu",
  tsbd: "tai san bao dam",
  tsdb: "tai san dam bao",
  hdtd: "hop dong tin dung",
  hdtg: "hop dong tien gui",
  gttt: "giay to tuy than",
  nsnn: "ngan sach nha nuoc",
  tgtt: "trung gian thanh toan",
  nhnn: "ngan hang nha nuoc",
  tctd: "to chuc tin dung",
  cks: "chu ky so",
  nccdv: "nha cung cap dich vu",
  hcsn: "hanh chinh su nghiep",
  tprl: "trai phieu rieng le",
  gtgt: "gia tri gia tang",
  cif: "ma khach hang",
  otp: "mat khau mot lan",
  casa: "tien gui khong ky han"
};

export function foldVietnamese(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[đĐ]/g, (match) => (match === "đ" ? "d" : "D"))
    .toLowerCase();
}

/**
 * Returns the query followed by the other form of every abbreviation or full phrase it contains,
 * e.g. "phí KHDN" → "phí KHDN khach hang doanh nghiep". The original wording always comes first.
 */
export function expandQuery(query: string): string {
  const folded = ` ${foldVietnamese(query).replace(/[^\p{L}\p{N}]+/gu, " ")} `;
  const additions = new Set<string>();
  for (const [abbreviation, phrase] of Object.entries(GLOSSARY)) {
    if (folded.includes(` ${abbreviation} `) && !folded.includes(` ${phrase} `))
      additions.add(phrase);
    if (folded.includes(` ${phrase} `) && !folded.includes(` ${abbreviation} `))
      additions.add(abbreviation);
  }
  return additions.size ? `${query} ${[...additions].join(" ")}` : query;
}
