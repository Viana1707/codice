const KEY = 'codice_exercises_solved_v1';
const LEGACY_SQL_KEY = 'codice_sql_solved_v1';

function readList(key: string): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Ids of every exercise (SQL or code) the reader has solved in this browser. */
export function readSolvedExercises(): Set<string> {
  return new Set([...readList(KEY), ...readList(LEGACY_SQL_KEY)]);
}

export function markExerciseSolved(id: string): void {
  try {
    const set = new Set(readList(KEY));
    set.add(id);
    localStorage.setItem(KEY, JSON.stringify([...set]));
  } catch {
    // storage cheio ou bloqueado: só não lembra o acerto
  }
}
