export const MAX_NICKNAME_LENGTH = 18;

/** Curated humorous Sheng & Kenyan/East African pop-culture team nicknames (each <= 18 chars). */
const SIGNATURE_COMBOS: readonly string[] = [
  'Wazito wa Rongai',
  'Squad ya Mchele',
  'Team Smocha Moto',
  'Kikosi ya Kanairo',
  'Gengetone Wizards',
  'Onyi wa Stage',
  'Kamati ya Roho',
  'Vioja Mahakamani',
  'Papa Shirandula',
  'Mabeste wa Westy',
  'Team Chapo Dondo',
  'Nganya ya Pipeline',
  'Mandazi Cartel',
  'Matatu Sound Crew',
  'Msupa wa Kilimani',
  'Kales & Kichapo',
  'BodaBoda Express',
  'Watu wa Githu 45',
  'Mpesa Alert Squad',
  'Chai ya Saa Nne',
  'Nyama Choma Lords',
  'Mafisi Sacco',
  'Sherehe Ministers',
  'Kibanda Chefs',
  'Githeri Avengers',
  'Roysambu Royalty',
  'Baze ya Maboyz',
  'Kasarani Stunners',
  'Pesa Otas Gang',
  'Makmende Forever',
  'Benga Legends',
  'Zimenice Crew',
  'Ngori Bila Stress',
  'Wajanja wa CBD',
  'Mutura Masters',
  'Samosa Syndicate',
  'Ugali & Mayai',
  'KDF Survivors',
  'Tahidi High Crew',
  'Inspecta Mwala',
  'Kibandaski VIPs',
  'Tuko Sawa Gang',
  'Omena & Ugali',
  'Rift Valley Kings',
  'Swahili Coast VIP',
  'Machakos Finest',
  'Eldy Marathoners',
  'Mbogi ya Chaji',
  'Kuzoza Crew',
  'Oteroh Legends',
  'Siaka Express',
  'Akorino Squad',
  'Kiblanda Club',
  'Ondole Strikers',
  'Ndao & Chai',
  'Bazu wa Kanairo',
  'Diglo Wizards',
  'Vako Detectors',
  'Packe Heavy',
];

const SHENG_PREFIXES: readonly string[] = [
  'Team',
  'Kikosi',
  'Bazenga',
  'Wazito',
  'Mbogi',
  'Sacco',
  'Sherehe',
  'Kanairo',
  'Nganya',
  'Kibanda',
  'Msupa',
  'Boda',
  'Chapo',
  'Smocha',
  'Makmende',
  'Genge',
  'Matatu',
  'Wajanja',
  'Chaji',
  'Oteroh',
  'Bazu',
  'Ndao',
  'Siaka',
  'Ondole',
];

const POP_CULTURE_SUFFIXES: readonly string[] = [
  'Gang',
  'Crew',
  'Sacco',
  'VIPs',
  'Rulers',
  'Legends',
  'Express',
  'Wizards',
  'Cartel',
  'Royals',
  'Chefs',
  'Ninjas',
  'Baze',
  'Otas',
  'Mob',
  'Squad',
  'Kings',
];

function buildAllCombos(): string[] {
  const seen = new Set<string>();
  const out: string[] = [];

  for (const name of SIGNATURE_COMBOS) {
    const clean = name.trim();
    if (clean.length > 0 && clean.length <= MAX_NICKNAME_LENGTH && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }

  for (const prefix of SHENG_PREFIXES) {
    for (const suffix of POP_CULTURE_SUFFIXES) {
      if (prefix.toLowerCase() === suffix.toLowerCase()) continue;
      const combo = `${prefix} ${suffix}`;
      if (combo.length <= MAX_NICKNAME_LENGTH && !seen.has(combo)) {
        seen.add(combo);
        out.push(combo);
      }
    }
  }

  return out;
}

export const ALL_EAST_AFRICAN_NICKNAMES: readonly string[] = buildAllCombos();

/**
 * Picks a random humorous East African Sheng / Kenyan pop-culture team nickname
 * fitting cleanly within the 18-character room limit.
 */
export function generateEastAfricanNickname(options?: {
  exclude?: string[];
  random?: () => number;
}): string {
  const excludeSet = new Set(
    (options?.exclude ?? []).map((n) => n.trim().toLowerCase()).filter(Boolean)
  );
  const candidates = ALL_EAST_AFRICAN_NICKNAMES.filter(
    (name) => !excludeSet.has(name.toLowerCase())
  );
  const pool = candidates.length > 0 ? candidates : ALL_EAST_AFRICAN_NICKNAMES;
  const rng = options?.random ?? Math.random;
  const idx = Math.min(pool.length - 1, Math.max(0, Math.floor(rng() * pool.length)));
  return pool[idx];
}
