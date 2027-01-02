export type NoteNames = 'german' | 'international';

const GERMAN: Readonly<Record<string, string>> = {
  B: 'H',
  Bb: 'B',
  Eb: 'Es',
  Ab: 'As',
  Db: 'Des',
  Gb: 'Ges'
};

/** Translates a note of the tuning catalog, e.g. "B" to the German "H" and "Bb" to "B". */
export function noteName(note: string, names: NoteNames): string {
  return names === 'german' ? (GERMAN[note] ?? note) : note;
}
