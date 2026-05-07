// Maps single Indonesian and English number words to their values
const units: Record<string, number> = {
  // Indonesian
  nol: 0, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5,
  enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10,
  sebelas: 11, 'dua belas': 12, 'tiga belas': 13, 'empat belas': 14,
  'lima belas': 15, 'enam belas': 16, 'tujuh belas': 17,
  'delapan belas': 18, 'sembilan belas': 19,
  'dua puluh': 20, 'tiga puluh': 30, 'empat puluh': 40,
  'lima puluh': 50, 'enam puluh': 60, 'tujuh puluh': 70,
  'delapan puluh': 80, 'sembilan puluh': 90,
  seratus: 100, seribu: 1000,
  // English fallback
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100,
};

// Negative indicators in Indonesian and English
const negativeWords = ['minus', 'negatif', 'negative', 'kurang', 'min'];

function isNegativePrefix(text: string): boolean {
  return negativeWords.some(w => text.startsWith(w));
}

function stripNegative(text: string): string {
  for (const w of negativeWords) {
    if (text.startsWith(w)) {
      return text.slice(w.length).trim();
    }
  }
  return text.replace(/^-\s*/, '').trim();
}

function parseIndonesianNumber(text: string): number | null {
  // Try direct numeric string first ("50", "25", "-30")
  const direct = parseFloat(text.replace(',', '.'));
  if (!isNaN(direct)) return direct;

  // Try multi-word phrases from longest to shortest (greedy match)
  const sortedPhrases = Object.keys(units).sort((a, b) => b.length - a.length);
  let remaining = text.trim();
  let total = 0;
  let matched = false;

  while (remaining.length > 0) {
    let found = false;
    for (const phrase of sortedPhrases) {
      if (remaining.startsWith(phrase)) {
        const val = units[phrase];
        // Handle "seratus lima puluh" → 100 + 50 = 150
        if (val === 100 || val === 1000) {
          // multiplier: e.g. "dua ratus" → 2 * 100
          total += val;
        } else {
          total += val;
        }
        remaining = remaining.slice(phrase.length).trim();
        found = true;
        matched = true;
        break;
      }
    }
    if (!found) break;
  }

  return matched ? total : null;
}

export function parseScoreFromText(raw: string): number | null {
  const lower = raw.toLowerCase().trim();
  if (!lower) return null;

  const negative = isNegativePrefix(lower) || lower.startsWith('-');
  const cleaned = negative ? stripNegative(lower) : lower;

  const value = parseIndonesianNumber(cleaned);
  if (value === null) return null;

  return negative ? -Math.abs(value) : value;
}
