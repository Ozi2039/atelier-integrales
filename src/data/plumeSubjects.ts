import { EXTRA_WRITING_SUBJECTS } from './plumeSubjectsExtra';

/**
 * Daily writing subjects for La Plume. The bank holds 500 subjects: the 48
 * original ones followed by 452 new ones. The first undone subject in bank
 * order is proposed; completed subjects never come back.
 */
const ORIGINAL_WRITING_SUBJECTS: readonly string[] = [
  'Décris une odeur qui te ramène aussitôt à un souvenir précis.',
  'Raconte une journée où tout a changé en dix minutes.',
  'Prends la défense d’une chose que tout le monde déteste : la file d’attente.',
  'Imagine que ta ville installe un couvre-feu à 21 h. Raconte la première soirée.',
  'Explique à un enfant pourquoi le ciel est bleu, sans utiliser le mot « science ».',
  'Décris ton endroit préféré comme si tu le voyais pour la dernière fois.',
  'Un inconnu te rend un objet perdu depuis dix ans. Raconte la rencontre.',
  'Faut-il toujours dire la vérité ? Argumente en trois paragraphes.',
  'Raconte une dispute dont tu as compris, des années plus tard, que tu avais tort.',
  'Décris le bruit du silence dans une maison vide.',
  'Tu peux passer une seule heure avec une personne disparue. Qui choisis-tu et pourquoi ?',
  'Imagine une loi qui oblige chacun à offrir un livre par mois. Raconte ses effets.',
  'Décris un plat de ton enfance et le moment qui va avec.',
  'Raconte une randonnée où tu t’es perdu, sans paniquer.',
  'Pour ou contre les devoirs à la maison ? Défends l’avis contraire au tien.',
  'Décris une photo que tu n’as jamais prise mais que tu vois encore.',
  'Un matin, tu comprends le langage des oiseaux. Raconte ta journée.',
  'Explique ce qu’est l’amitié à quelqu’un qui n’en a jamais eu.',
  'Raconte la plus belle erreur que tu aies commise.',
  'Décris ta routine du matin comme un reportage sportif.',
  'Imagine le carnet de bord d’un caillou au bord d’une rivière.',
  'Quel objet de ta maison changerais-tu si tu pouvais lui donner une voix ? Pourquoi ?',
  'Raconte un repas de famille qui a dérapé, avec humour.',
  'Décris la ville où tu aimerais vivre dans vingt ans.',
  'Un professeur te demande d’expliquer une règle de grammaire que tu ne comprends pas toi-même. Débrouille-toi.',
  'Raconte ta première fois sur un vélo, vue par tes genoux.',
  'Imagine une journée sans aucun écran. Que fais-tu, heure par heure ?',
  'Décris une personne que tu admires sans jamais l’avoir rencontrée.',
  'Raconte une panne de courant mémorable.',
  'Faut-il apprendre les poésies par cœur ? Donne ton avis.',
  'Décris ton souvenir le plus ancien.',
  'Un chat te confie une mission. Laquelle ? Raconte.',
  'Explique pourquoi on aime avoir peur dans les films ou les livres.',
  'Raconte une arrivée dans une nouvelle école, vue de la porte d’entrée.',
  'Décris un objet cassé que tu refuses de jeter.',
  'Imagine que tu écrives le mode d’emploi de ta journée idéale.',
  'Raconte une rencontre ratée puis réussie dans le même après-midi.',
  'Décris la mer pour quelqu’un qui ne l’a jamais vue.',
  'Vaut-il mieux savoir ou comprendre ? Argumente.',
  'Raconte une soirée où tu as ri au point de ne plus respirer.',
  'Décris ta chambre d’enfance à travers ce que tu entendais le soir.',
  'Imagine une lettre que tu envoies à toi-même dans dix ans.',
  'Raconte une fois où tu as changé d’avis après une conversation.',
  'Décris ton premier jour dans un endroit qui t’intimidait.',
  'Un arbre de ta rue raconte ce qu’il a vu depuis cent ans.',
  'Pourquoi les livres nous font-ils parfois pleurer ? Explique sans te presser.',
  'Raconte une petite victoire du quotidien que personne n’a remarquée.',
  'Décris le goût d’un été de ton enfance.',
];

export const WRITING_SUBJECTS: readonly string[] = [
  ...ORIGINAL_WRITING_SUBJECTS,
  ...EXTRA_WRITING_SUBJECTS,
];

export const TOTAL_WRITING_SUBJECTS = WRITING_SUBJECTS.length;

/** Number of subjects in the old date-rotation bank, used to migrate history. */
export const LEGACY_WRITING_SUBJECT_COUNT = ORIGINAL_WRITING_SUBJECTS.length;

/** Subject at a bank index, or null when the index is out of range. */
export function getWritingSubject(index: number): string | null {
  if (!Number.isInteger(index) || index < 0 || index >= TOTAL_WRITING_SUBJECTS) {
    return null;
  }
  return WRITING_SUBJECTS[index];
}

/** First subject, in bank order, that the user has not completed yet. */
export function findNextUndoneSubjectIndex(doneIds: readonly string[]): number {
  const done = new Set(doneIds);
  for (let index = 0; index < TOTAL_WRITING_SUBJECTS; index += 1) {
    if (!done.has(String(index))) return index;
  }
  return -1;
}

/** Subject index the old date rotation gave for a local date key. */
export function legacySubjectIndexForDateKey(dateKey: string): number {
  const [year, month, day] = dateKey.split('-').map(Number);
  const dayNumber = Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
  const total = LEGACY_WRITING_SUBJECT_COUNT;
  return ((dayNumber % total) + total) % total;
}
