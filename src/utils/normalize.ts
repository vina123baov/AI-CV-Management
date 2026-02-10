export function normalizeText(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/\u00A0/g, ' ')   // NBSP
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function normalizeHeader(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')                    // tách dấu
    .replace(/[\u0300-\u036f]/g, '')     // bỏ dấu
    .replace(/[^a-z0-9\s]/g, '')         // bỏ ký tự rác
    .replace(/\s+/g, ' ')
    .trim();
}