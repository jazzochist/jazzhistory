const LETTERS: Record<string, string> = { ı: 'i', ł: 'l', ø: 'o', đ: 'd', ð: 'd', þ: 'th', ß: 'ss', æ: 'ae', œ: 'oe' };

/** 'İsmet Sıral' as somebody without a Turkish keyboard types it: 'ismet siral'. */
export const plain = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[ıłøđðþßæœ]/g, (c) => LETTERS[c]);
