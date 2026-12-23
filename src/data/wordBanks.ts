import { WordBankId } from '../types';

export const ENGLISH_200 = [
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'it',
  'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at', 'this',
  'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she', 'or',
  'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what', 'so',
  'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me', 'when',
  'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know', 'take', 'people',
  'into', 'year', 'your', 'good', 'some', 'could', 'them', 'see', 'other', 'than',
  'then', 'now', 'look', 'only', 'come', 'its', 'over', 'think', 'also', 'back',
  'after', 'use', 'two', 'how', 'our', 'work', 'first', 'well', 'way', 'even',
  'new', 'want', 'because', 'any', 'these', 'give', 'day', 'most', 'us', 'flow',
  'hand', 'high', 'every', 'near', 'add', 'food', 'between', 'own', 'below', 'plant',
  'last', 'school', 'keep', 'tree', 'never', 'start', 'city', 'earth', 'eye', 'light',
  'thought', 'head', 'under', 'story', 'saw', 'left', 'few', 'while', 'along', 'might',
  'close', 'sound', 'seem', 'next', 'hard', 'open', 'begin', 'life', 'always', 'those',
  'both', 'paper', 'often', 'run', 'line', 'turn', 'cause', 'much', 'mean', 'before',
  'move', 'right', 'too', 'same', 'tell', 'does', 'set', 'three', 'air', 'play',
  'small', 'end', 'put', 'home', 'read', 'large', 'spell', 'land', 'here', 'must',
  'big', 'follow', 'act', 'why', 'ask', 'change', 'went', 'kind', 'off', 'need',
  'house', 'picture', 'try', 'again', 'point', 'world', 'build', 'self', 'stand', 'should',
  'still', 'learn', 'found', 'answer', 'grow', 'study', 'still', 'between', 'form', 'fast',
];

export const ENGLISH_1K_EXTRA = [
  'rhythm', 'velvet', 'horizon', 'clarity', 'measure', 'quiet', 'craft', 'surface', 'gesture', 'pattern',
  'signal', 'balance', 'cadence', 'texture', 'current', 'prism', 'moment', 'carbon', 'canvas', 'window',
  'motion', 'timber', 'silver', 'lantern', 'harbor', 'valley', 'copper', 'meadow', 'mirror', 'pencil',
  'syntax', 'bridge', 'compass', 'whisper', 'amber', 'marble', 'chapter', 'gallery', 'shadow', 'breeze',
  'anchor', 'crystal', 'thread', 'voyage', 'canyon', 'ribbon', 'beacon', 'autumn', 'spring', 'winter',
  'summer', 'forest', 'island', 'garden', 'market', 'studio', 'engine', 'vector', 'margin', 'column',
  'letter', 'phrase', 'detail', 'format', 'system', 'module', 'stream', 'cursor', 'matrix', 'radius',
  'smooth', 'bright', 'calm', 'gentle', 'subtle', 'crisp', 'vivid', 'steady', 'fluent', 'silent',
  'swift', 'sharp', 'clean', 'fresh', 'broad', 'solid', 'noble', 'warm', 'cool', 'clear',
  'explore', 'gather', 'create', 'refine', 'render', 'sketch', 'design', 'listen', 'wander', 'notice',
  'capture', 'polish', 'weave', 'shift', 'drift', 'glide', 'spark', 'focus', 'trace', 'align',
  'adapt', 'solve', 'shape', 'reach', 'dwell', 'enter', 'leave', 'carry', 'offer', 'remember',
  'beyond', 'within', 'across', 'toward', 'around', 'during', 'through', 'against', 'without', 'beneath',
];

export const CODE_WORDS = [
  'const', 'let', 'return', 'async', 'await', 'function', 'import', 'export', 'default', 'interface',
  'type', 'extends', 'boolean', 'string', 'number', 'Record', 'Promise', 'Array', 'Object', 'filter',
  'reduce', 'map', 'forEach', 'switch', 'case', 'break', 'continue', 'throw', 'catch', 'finally',
  'module', 'window', 'document', 'useState', 'useEffect', 'useRef', 'useMemo', 'callback', 'handler', 'payload',
  'response', 'request', 'headers', 'status', 'buffer', 'stream', 'socket', 'worker', 'cache', 'index',
  'offset', 'length', 'height', 'width', 'margin', 'radius', 'transform', 'opacity', 'canvas', 'context',
  'render', 'commit', 'effect', 'dispatch', 'action', 'reducer', 'schema', 'query', 'cursor', 'timeout',
  'interval', 'promise', 'resolve', 'reject', 'strict', 'typeof', 'keyof', 'readonly', 'partial', 'unknown',
  '=>', '===', '!==', '&&', '||', '?.', '??', '()', '{}', '[]',
];

export const LITERATURE_WORDS = [
  'silhouette', 'twilight', 'meridian', 'solstice', 'almanac', 'parchment', 'echoes', 'labyrinth', 'reverie', 'cadence',
  'horizon', 'solitude', 'wanderer', 'lantern', 'courtyard', 'pavilion', 'tapestry', 'cascade', 'driftwood', 'limestone',
  'obsidian', 'alabaster', 'verdigris', 'cerulean', 'saffron', 'vellum', 'inkwell', 'manuscript', 'chronicle', 'prologue',
  'epilogue', 'sonnet', 'stanza', 'refrain', 'overture', 'nocturne', 'prelude', 'allegro', 'murmur', 'stillness',
  'morning', 'evening', 'starlight', 'sunbeam', 'footstep', 'threshold', 'passage', 'archway', 'compass', 'astrolabe',
  'latitude', 'longitude', 'harbor', 'lighthouse', 'current', 'estuary', 'meadow', 'thicket', 'orchard', 'trellis',
  'porcelain', 'mahogany', 'foundry', 'atelier', 'gallery', 'archive', 'conservatory', 'observatory', 'library', 'alcove',
  'memory', 'wonder', 'silence', 'presence', 'clarity', 'grace', 'patience', 'courage', 'honesty', 'craft',
];

export interface QuoteEntry {
  text: string;
  author: string;
}

export const QUOTES: QuoteEntry[] = [
  {
    text: 'Simplicity is about subtracting the obvious and adding the meaningful. Every keystroke becomes clearer when the surface stops competing for your attention.',
    author: 'John Maeda',
  },
  {
    text: 'Details are not the details. They make the design. When motion settles cleanly and typography breathes, tools stop feeling like machines and start feeling like instruments.',
    author: 'Charles Eames',
  },
  {
    text: 'First make it work, then make it right, then make it fast. Speed is rarely a single dramatic trick; it is a hundred small frictions quietly removed.',
    author: 'Kent Beck',
  },
  {
    text: 'Good design is as little design as possible. Less, but better, because it concentrates on the essential aspects and leaves nothing superfluous in your way.',
    author: 'Dieter Rams',
  },
  {
    text: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit practiced calmly one line at a time until rhythm replaces hesitation.',
    author: 'Will Durant',
  },
  {
    text: 'Typography is what language looks like. Crisp letterforms, balanced spacing, and honest contrast turn a simple screen into a quiet studio for focused thought.',
    author: 'Ellen Lupton',
  },
  {
    text: 'The secret of getting ahead is getting started. The secret of keeping pace is listening to your cadence, softening your shoulders, and letting accuracy lead speed.',
    author: 'Mark Twain',
  },
  {
    text: 'Perfection is achieved not when there is nothing more to add, but when there is nothing left to take away from the moment between thought and expression.',
    author: 'Antoine de Saint-Exupery',
  },
];

function getPool(bank: WordBankId): string[] {
  switch (bank) {
    case 'english1k':
      return [...ENGLISH_200, ...ENGLISH_1K_EXTRA];
    case 'code':
      return CODE_WORDS;
    case 'literature':
      return LITERATURE_WORDS;
    case 'english':
    default:
      return ENGLISH_200;
  }
}

export function generateWords(
  count: number,
  bank: WordBankId,
  punctuation: boolean,
  numbers: boolean,
): string[] {
  const pool = getPool(bank);
  const result: string[] = [];
  let lastWord = '';
  let sentenceStart = true;

  for (let i = 0; i < count; i++) {
    if (numbers && bank !== 'code' && Math.random() < 0.11) {
      const len = Math.random() < 0.4 ? 2 : Math.random() < 0.75 ? 3 : 4;
      const num = Math.floor(Math.pow(10, len - 1) + Math.random() * 9 * Math.pow(10, len - 1));
      result.push(String(num));
      sentenceStart = false;
      continue;
    }

    let word = pool[Math.floor(Math.random() * pool.length)];
    let guard = 0;
    while (word === lastWord && guard++ < 8) {
      word = pool[Math.floor(Math.random() * pool.length)];
    }
    lastWord = word;

    if (punctuation && bank !== 'code') {
      if (sentenceStart && word.length > 0) {
        word = word[0].toUpperCase() + word.slice(1);
        sentenceStart = false;
      }
      const r = Math.random();
      if (r < 0.08 && i > 0 && i < count - 1) {
        word += ',';
      } else if (r < 0.15 || i === count - 1) {
        const end = r < 0.125 ? '.' : r < 0.14 ? '?' : '!';
        word += end;
        sentenceStart = true;
      } else if (r < 0.17 && i < count - 2) {
        word += ';';
      }
    }

    result.push(word);
  }

  return result;
}

export function pickRandomQuote(excludeAuthor?: string): QuoteEntry {
  const candidates = QUOTES.filter((q) => q.author !== excludeAuthor);
  return candidates[Math.floor(Math.random() * candidates.length)] || QUOTES[0];
}
