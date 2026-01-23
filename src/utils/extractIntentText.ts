import { normalizeHeader, normalizeText } from "./normalize";

export function extractIntentText(text: string): string {
  if (!text) return '';

  const normalized = text.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');

  const ALLOWED_HEADERS = [
    'career objective',
    'objective',
    'professional summary',
    'summary',
    'profile',
    'muc tieu nghe nghiep',
    'tom tat',
    'tom tat su nghiep',
    'gioi thieu',
  ];

  const STOP_HEADERS = [
    'skills',
    'technical skills',
    'experience',
    'work experience',
    'projects',
    'education',
    'certifications',
    'ky nang',
    'kinh nghiem',
    'du an',
    'hoc van',
  ];

  let collecting = false;
  const collected: string[] = [];

  for (const line of lines) {
    const clean = normalizeHeader(line);

    if (ALLOWED_HEADERS.some(h => clean.includes(h))) {
      collecting = true;
      continue;
    }

    if (collecting && STOP_HEADERS.some(h => clean.includes(h))) {
      break;
    }

    if (collecting && clean.length > 0) {
      collected.push(line);
    }
  }

  if (collected.length === 0) {
    return lines
      .slice(0, 10)
      .join(' ')
      .toLowerCase();
  }

  return collected.join(' ');
}

export function extractPositionsFromText(text: string): string[] {
  if (!text) return [];

  const normalized = normalizeText(text);
  const positions = new Set<string>();

  console.log("normalized intent text for position extraction:", normalized);

  const RULES: { regex: RegExp; value: string }[] = [
    { regex: /product\s*manager/i, value: 'Product Manager' },
    { regex: /frontend/, value: 'Frontend Developer' },
    { regex: /backend/, value: 'Backend Developer' },
    { regex: /full\s*stack/, value: 'Fullstack Developer' },
    { regex: /react/, value: 'Frontend Developer' },
    { regex: /vue/, value: 'Frontend Developer' },
    { regex: /angular/, value: 'Frontend Developer' },
    { regex: /node(\.js)?/, value: 'Backend Developer' },
    { regex: /java|spring/, value: 'Backend Developer' },
    { regex: /php|laravel/, value: 'Backend Developer' },
    { regex: /python|django|flask/, value: 'Backend Developer' },
    { regex: /mobile|android|ios/, value: 'Mobile Developer' },
    { regex: /thực\s*tập\s*sinh|intern/i, value: 'Intern Developer' },
    { regex: /lập\s*trình\s*viên|developer/i, value: 'Software Developer' },

  ];

  for (const rule of RULES) {
    if (rule.regex.test(normalized)) {
      positions.add(rule.value);
    }
  }

  return Array.from(positions);
}

export function extractLevel(
  text: string
): 'Intern' | 'Junior' | 'Mid' | 'Senior' | 'Lead' | null {
  if (!text) return null;

  const t = text.toLowerCase();

  const RULES: { regex: RegExp; level: 'Intern' | 'Junior' | 'Mid' | 'Senior' | 'Lead' }[] = [
    {
      regex: /(senior|sr)\s+product\s*manager/,
      level: 'Senior',
    },
    {
      regex: /(lead)\s+product\s*manager/,
      level: 'Lead',
    },
    {
      regex: /(junior|jr)\s+product\s*manager/,
      level: 'Junior',
    },
    {
      regex: /(senior|sr)\s+(frontend|backend|full\s*stack|software|web|product\s*manager)?\s*(developer|engineer)/,
      level: 'Senior',
    },
    {
      regex: /(frontend|backend|full\s*stack|software|web|product\s*manager)?\s*(developer|engineer)\s+(senior|sr\b|lead)/,
      level: 'Senior',
    },

    {
      regex: /(mid|middle)\s+(frontend|backend|full\s*stack|software|web|product\s*manager)?\s*(developer|engineer)/,
      level: 'Mid',
    },
    {
      regex: /(frontend|backend|full\s*stack|software|web|product\s*manager)?\s*(developer|engineer)\s+(mid|middle)/,
      level: 'Mid',
    },

    {
      regex: /(junior|jr\b|fresher)\s+(frontend|backend|full\s*stack|software|web|product\s*manager)?\s*(developer|engineer)/,
      level: 'Junior',
    },
    {
      regex: /(frontend|backend|full\s*stack|software|web|product\s*manager)?\s*(developer|engineer)\s+(junior|jr\b|fresher)/,
      level: 'Junior',
    },
    {
      regex: /(frontend|backend|full\s*stack|software|web|product\s*manager)?\s*(developer|engineer)\s+(lead)/,
      level: 'Lead',
    },
    {
      regex: /(intern|thực\s*tập)\s+(developer|engineer)/,
      level: 'Intern',
    },
  ];

  for (const rule of RULES) {
    if (rule.regex.test(t)) {
      return rule.level;
    }
  }

  return null;
}