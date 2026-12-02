const BASE = import.meta.env.BASE_URL;

export interface MenCharListFile {
  version: number;
  count: number;
  chars: string[];
}

let menPromise: Promise<ReadonlySet<string>> | null = null;
let menSync: ReadonlySet<string> | null = null;

export function setMenCharsSync(chars: string[]): void {
  menSync = new Set(chars);
}

export async function loadMenChars(): Promise<ReadonlySet<string>> {
  if (menSync) return menSync;
  if (!menPromise) {
    menPromise = fetch(`${BASE}data/men-keyboard-chars.json`)
      .then((r) => {
        if (!r.ok) throw new Error('men-keyboard-chars load failed');
        return r.json() as Promise<MenCharListFile>;
      })
      .then((f) => new Set(f.chars));
  }
  return menPromise;
}