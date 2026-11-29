import type { BoardSpec, ComponentSpec } from '../types/hardware';

function normalize(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Simple Levenshtein distance for typo-tolerant search (e.g. "audrino" -> "arduino") */
export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = i - 1;
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[b.length];
}

function tokenMatches(queryToken: string, candidateTokens: string[]): number {
  let best = 0;
  for (const cand of candidateTokens) {
    if (cand === queryToken) return 100;
    if (cand.startsWith(queryToken)) {
      best = Math.max(best, 80);
    } else if (cand.includes(queryToken) && queryToken.length >= 2) {
      best = Math.max(best, 65);
    } else if (queryToken.length >= 4) {
      const dist = editDistance(queryToken, cand);
      const maxAllowed = queryToken.length >= 6 ? 2 : 1;
      if (dist <= maxAllowed) {
        best = Math.max(best, 55 - dist * 10);
      }
    }
  }
  return best;
}

export function searchBoards(boards: BoardSpec[], rawQuery: string): BoardSpec[] {
  const q = normalize(rawQuery);
  if (!q) return boards;

  const queryTokens = q.split(' ').filter(Boolean);
  const scored = boards
    .map((board) => {
      const corpus = normalize(
        [board.name, board.shortName, board.family, board.category, board.mcu, ...board.aliases].join(' '),
      );
      const candTokens = corpus.split(' ').filter(Boolean);
      let total = 0;
      let matchedAll = true;
      for (const qt of queryTokens) {
        const score = tokenMatches(qt, candTokens);
        if (score === 0) {
          matchedAll = false;
        }
        total += score;
      }
      if (corpus.includes(q)) total += 120;
      return { board, total, matchedAll };
    })
    .filter((item) => item.total > 0 && (item.matchedAll || item.total >= 65))
    .sort((a, b) => b.total - a.total);

  return scored.map((s) => s.board);
}

export function searchComponents(components: ComponentSpec[], rawQuery: string): ComponentSpec[] {
  const q = normalize(rawQuery);
  if (!q) return components;

  const queryTokens = q.split(' ').filter(Boolean);
  return components
    .map((comp) => {
      const corpus = normalize([comp.name, comp.shortName, comp.category, comp.summary.en, comp.summary.hinglish].join(' '));
      const candTokens = corpus.split(' ').filter(Boolean);
      let score = 0;
      for (const qt of queryTokens) {
        score += tokenMatches(qt, candTokens);
      }
      if (corpus.includes(q)) score += 100;
      return { comp, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.comp);
}
