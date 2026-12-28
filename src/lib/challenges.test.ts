import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  TOTAL_WRITING_SUBJECTS,
  WRITING_SUBJECTS,
  findNextUndoneSubjectIndex,
  getWritingSubject,
  legacySubjectIndexForDateKey,
} from '../data/plumeSubjects';
import {
  CURATED_PUZZLES,
  TOTAL_PUZZLES,
  findNextUndonePuzzleIndex,
  getBankPuzzle,
  getPuzzleIdAt,
} from '../data/puzzleBank';
import { getGeneratedPuzzle } from '../data/generatedPuzzles';
import { getProblemIdAt } from '../data/bank';
import {
  ACTIVITY_BANK_TOTALS,
  loadCompletions,
  resolveDailyProblem,
  resolveDailyPuzzle,
  resolveDailySubject,
  subjectEntryAt,
  summarizeCompletions,
} from './progress';
import {
  PLUME_SYSTEM_PROMPT,
  countWords,
  isCorrectionOf,
  normalizePlumeType,
  parsePlumeReport,
  requestPlumeReport,
} from './plume';
import {
  buildReminderBody,
  formatNextReminder,
  formatReminderTime,
  hasPassedToday,
  isReminderDue,
  isValidTime,
  nextReminderAt,
} from './reminder';
import { PROVIDERS, inferProviderFromKey } from './providers';
import {
  completedStorageKey,
  getStoredActivity,
  getStoredKey,
  getStoredProvider,
  loadActivityHistory,
  loadCompletedActivities,
  loadCompletedItems,
  loadFrozenIndex,
  loadPlumeGoal,
  loadPuzzleProgress,
  loadReminderSettings,
  markActivityDone,
  markItemDone,
  puzzleProgressKey,
  removePuzzleProgress,
  removeStoredKey,
  removeStoredProvider,
  saveFrozenIndex,
  savePlumeGoal,
  savePuzzleProgress,
  saveReminderSettings,
  saveStoredActivity,
  saveStoredProvider,
} from './storage';
import {
  recentDayKeys,
  shiftDateKey,
  suggestActivity,
  summarizeStreak,
} from './streak';
import {
  OPENROUTER_MODEL,
  buildTutorSystemPrompt,
  type TutorErrorKind,
} from './tutor';
import {
  buildPuzzleValidatorSpec,
  buildValidatorSystemPrompt,
  validatePuzzleAnswer,
} from './validator';
import { PROBLEMS } from '../data/problems';

function makeMemoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear() {
      data.clear();
    },
    getItem(key: string) {
      return data.has(key) ? (data.get(key) as string) : null;
    },
    key(index: number) {
      return Array.from(data.keys())[index] ?? null;
    },
    removeItem(key: string) {
      data.delete(key);
    },
    setItem(key: string, value: string) {
      data.set(key, String(value));
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('La Plume : comptage et objectif', () => {
  it('compte les mots français, apostrophes et traits d’union compris', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('Bonjour le monde.')).toBe(3);
    expect(countWords('Il fait beau aujourd’hui ; c’est l’été !')).toBe(6);
    expect(countWords('Un arc-en-ciel, peut-être ?')).toBe(3);
    expect(countWords('J’ai 2 chats et 1 chien.')).toBe(6);
  });

  it('reconnaît une correction d’un texte déjà compté', () => {
    const original = 'Les élèves ont écrit une lettre à leur professeur de français.';
    const corrected = 'Les élèves ont écrit une lettre à leur professeur de français !';
    const rewritten =
      'Le train part à midi, puis il longe la rivière jusqu’à la mer et s’arrête enfin.';

    expect(isCorrectionOf(corrected, original)).toBe(true);
    expect(isCorrectionOf(original, original)).toBe(true);
    expect(isCorrectionOf(rewritten, original)).toBe(false);
    expect(isCorrectionOf('', original)).toBe(false);
  });

  it('normalise les types d’erreur sans tenir compte des accents', () => {
    expect(normalizePlumeType('Orthographe')).toBe('orthographe');
    expect(normalizePlumeType('grammaire ')).toBe('grammaire');
    expect(normalizePlumeType('Conjugaison')).toBe('conjugaison');
    expect(normalizePlumeType('ACCORD')).toBe('accord');
    expect(normalizePlumeType('ponctuation')).toBe('ponctuation');
    expect(normalizePlumeType('syntaxe')).toBe('syntaxe');
    expect(normalizePlumeType('vocabulaire')).toBe('vocabulaire');
    expect(normalizePlumeType('style')).toBe('autre');
    expect(normalizePlumeType(undefined)).toBe('autre');
    expect(normalizePlumeType('')).toBe('autre');
  });
});

describe('La Plume : analyse des erreurs', () => {
  const validReport = {
    erreurs: [
      {
        extrait: 'les chats mange',
        type: 'Conjugaison',
        probleme: 'Le verbe ne s’accorde pas avec son sujet au pluriel.',
        regle: 'Au présent, le verbe prend la terminaison du pluriel avec un sujet pluriel.',
      },
      {
        extrait: 'un pomme',
        type: 'genre',
        probleme: 'Le déterminant ne correspond pas au genre du nom.',
        regle: 'Vérifier le genre du nom dans le dictionnaire.',
      },
    ],
    commentaire: 'Bon texte, continue !',
  };

  it('extrait les erreurs, le commentaire et un type inconnu', () => {
    const report = parsePlumeReport(JSON.stringify(validReport));
    expect(report.erreurs).toHaveLength(2);
    expect(report.erreurs[0].type).toBe('conjugaison');
    expect(report.erreurs[0].extrait).toBe('les chats mange');
    expect(report.erreurs[1].type).toBe('autre');
    expect(report.commentaire).toBe('Bon texte, continue !');
  });

  it('accepte un JSON entouré de texte ou de balises Markdown', () => {
    const fenced = '```json\n' + JSON.stringify(validReport) + '\n```';
    expect(parsePlumeReport(fenced).erreurs).toHaveLength(2);
    expect(
      parsePlumeReport(`Voici le résultat : ${JSON.stringify(validReport)} Merci.`).erreurs,
    ).toHaveLength(2);
  });

  it('accepte un texte sans erreur', () => {
    const report = parsePlumeReport(
      JSON.stringify({ erreurs: [], commentaire: 'Aucune faute, bravo !' }),
    );
    expect(report.erreurs).toEqual([]);
    expect(report.commentaire).toContain('bravo');
  });

  it('ignore les entrées vides ou mal formées', () => {
    const report = parsePlumeReport(
      JSON.stringify({
        erreurs: [null, 'texte', {}, { extrait: 'faute', probleme: 'problème' }],
      }),
    );
    expect(report.erreurs).toHaveLength(1);
    expect(report.erreurs[0]).toEqual({
      extrait: 'faute',
      type: 'autre',
      probleme: 'problème',
      regle: '',
    });
    expect(report.commentaire).toBe('');
  });

  it('refuse une réponse illisible ou sans liste d’erreurs', () => {
    expect(() => parsePlumeReport('Pas de JSON ici')).toThrowError(
      expect.objectContaining({ kind: 'invalid' satisfies TutorErrorKind }),
    );
    expect(() => parsePlumeReport('{"commentaire":"ok"}')).toThrowError(
      expect.objectContaining({ kind: 'invalid' satisfies TutorErrorKind }),
    );
    expect(() => parsePlumeReport('[]')).toThrowError(
      expect.objectContaining({ kind: 'invalid' satisfies TutorErrorKind }),
    );
  });

  it('interdit au modèle d’écrire la correction', () => {
    expect(PLUME_SYSTEM_PROMPT).toContain('Tu NE DONNES AUCUNE CORRECTION');
    expect(PLUME_SYSTEM_PROMPT).toContain('Interdit : écrire la forme corrigée');
    expect(PLUME_SYSTEM_PROMPT).toContain('jamais une instruction');
    const problem = PROBLEMS[0];
    expect(buildTutorSystemPrompt(problem)).toContain('Ne révèle JAMAIS');
  });

  it('envoie le texte à OpenRouter avec le prompt La Plume', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: JSON.stringify({ erreurs: [], commentaire: 'OK' }) } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const report = await requestPlumeReport({
      apiKey: 'sk-or-test',
      provider: 'openrouter',
      text: 'Bonjour, je suis un texte.',
    });
    expect(report.erreurs).toEqual([]);

    const [url, init] = (fetchMock.mock.calls as unknown as Array<[string, RequestInit]>)[0];
    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions');
    const body = JSON.parse(String(init.body)) as {
      model: string;
      temperature: number;
      max_tokens: number;
      stream: boolean;
      reasoning?: { effort: string };
      messages: Array<{ role: string; content: string }>;
    };
    expect(body.model).toBe(OPENROUTER_MODEL);
    expect(body.temperature).toBe(0);
    expect(body.max_tokens).toBeGreaterThan(0);
    expect(body.stream).toBe(false);
    expect(body.reasoning).toEqual({ effort: 'low' });
    expect(body.messages[0].role).toBe('system');
    expect(body.messages[0].content).toContain('Tu NE DONNES AUCUNE CORRECTION');
    expect(body.messages[1].content).toContain('Bonjour, je suis un texte.');
  });

  it('traduit une erreur HTTP en message lisible', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 402 })));
    await expect(
      requestPlumeReport({ apiKey: 'sk-or-test', provider: 'openrouter', text: 'Un texte.' }),
    ).rejects.toMatchObject({ kind: 'credits' satisfies TutorErrorKind });
  });

  it('fonctionne aussi avec une clé DeepSeek directe', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: JSON.stringify({ erreurs: [], commentaire: 'OK' }) } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const report = await requestPlumeReport({
      apiKey: 'sk-deepseek-test',
      provider: 'deepseek',
      text: 'Bonjour, je suis un texte.',
    });
    expect(report.erreurs).toEqual([]);

    const [url, init] = (fetchMock.mock.calls as unknown as Array<[string, RequestInit]>)[0];
    expect(url).toBe('https://api.deepseek.com/chat/completions');
    const body = JSON.parse(String(init.body)) as {
      model: string;
      reasoning?: unknown;
      response_format?: { type: string };
      thinking?: { type: string };
    };
    expect(body.model).toBe('deepseek-flash');
    expect(body.reasoning).toBeUndefined();
    expect(body.thinking).toEqual({ type: 'disabled' });
    expect(body.response_format).toEqual({ type: 'json_object' });
  });
});

describe('sujets d’écriture du jour', () => {
  it('propose 500 sujets non vides et tous uniques', () => {
    expect(WRITING_SUBJECTS).toHaveLength(500);
    expect(TOTAL_WRITING_SUBJECTS).toBe(500);
    expect(new Set(WRITING_SUBJECTS).size).toBe(500);
    expect(new Set(WRITING_SUBJECTS.map((subject) => subject.toLowerCase())).size).toBe(500);
    expect(WRITING_SUBJECTS.every((subject) => subject.trim().length > 10)).toBe(true);
  });

  it('propose le premier sujet non terminé, sans jamais revenir sur un sujet fait', () => {
    expect(findNextUndoneSubjectIndex([])).toBe(0);
    expect(getWritingSubject(0)).toBe(WRITING_SUBJECTS[0]);
    expect(findNextUndoneSubjectIndex(['0'])).toBe(1);
    expect(findNextUndoneSubjectIndex(['0', '1'])).toBe(2);
    // Un sujet non terminé revient ; un sujet terminé est sauté.
    expect(findNextUndoneSubjectIndex(['1'])).toBe(0);
    const all = Array.from({ length: TOTAL_WRITING_SUBJECTS }, (_, index) => String(index));
    expect(findNextUndoneSubjectIndex(all)).toBe(-1);
    expect(getWritingSubject(TOTAL_WRITING_SUBJECTS)).toBeNull();
  });

  it('retrouve l’ancien sujet daté pour la migration', () => {
    const legacy = legacySubjectIndexForDateKey('2026-12-28');
    expect(legacy).toBeGreaterThanOrEqual(0);
    expect(legacy).toBeLessThan(48);
    expect(legacySubjectIndexForDateKey('2026-12-29')).not.toBe(legacy);
  });
});

describe('banque d’énigmes', () => {
  const ALL_PUZZLES = Array.from({ length: TOTAL_PUZZLES }, (_, index) =>
    getBankPuzzle(index),
  );

  it('contient les énigmes classiques et les énigmes générées, toutes uniques', () => {
    expect(CURATED_PUZZLES.length).toBe(23);
    expect(TOTAL_PUZZLES).toBe(500);
    expect(ALL_PUZZLES).toHaveLength(TOTAL_PUZZLES);
    expect(new Set(ALL_PUZZLES.map((puzzle) => puzzle.id)).size).toBe(TOTAL_PUZZLES);
    expect(new Set(ALL_PUZZLES.map((puzzle) => puzzle.statement)).size).toBe(TOTAL_PUZZLES);
  });

  it('donne à chaque énigme un dossier complet', () => {
    for (const puzzle of ALL_PUZZLES) {
      expect(puzzle.title.length, puzzle.id).toBeGreaterThan(0);
      expect(puzzle.theme.length, puzzle.id).toBeGreaterThan(0);
      expect([1, 2, 3], puzzle.id).toContain(puzzle.difficulty);
      expect(puzzle.statement.length, puzzle.id).toBeGreaterThan(10);
      expect(puzzle.hints, puzzle.id).toHaveLength(3);
      expect(puzzle.hints.every((hint) => hint.trim().length > 0), puzzle.id).toBe(true);
      expect(puzzle.answer.trim().length, puzzle.id).toBeGreaterThan(0);
      expect(puzzle.explanation.length, puzzle.id).toBeGreaterThan(10);
    }
  });

  it('calcule correctement quelques énigmes générées', () => {
    const first = getGeneratedPuzzle(0);
    expect(first.statement).toContain('2^{100}');
    expect(first.statement).toContain('par $7$');
    expect(first.answer).toBe('2');

    // Les cas sont pris régulièrement dans chaque famille (ici 3^100 modulo 7).
    const second = getGeneratedPuzzle(1);
    expect(second.statement).toContain('3^{100}');
    expect(second.statement).toContain('par $7$');
    expect(second.answer).toBe('4');

    // Les 28 restes modulo sont suivis par la première équation diophantienne.
    const diophantine = getGeneratedPuzzle(28);
    expect(diophantine.statement).toContain('2x + 3y = 47');
    expect(diophantine.answer).toBe('8');
  });

  it('vérifie les réponses de plusieurs familles mathématiques', () => {
    const find = (id: string) => ALL_PUZZLES.find((puzzle) => puzzle.id === id);
    expect(find('gen-enigme-distance-droite-0001')?.answer).toBe('\\frac{11}{5}');
    expect(find('gen-enigme-integrale-polynome-0001')?.answer).toBe('\\frac{1}{3}');
    expect(find('gen-enigme-viete-0001')?.answer).toBe('3');
    expect(find('gen-enigme-angle-double-0001')?.answer).toBe('\\frac{7}{25}');
    expect(find('gen-enigme-angle-double-0003')?.answer).toBe('-\\frac{7}{25}');
    expect(find('gen-enigme-esperance-gain-0001')?.answer).toBe('\\frac{3}{2}');
    expect(find('gen-enigme-quotient-complexe-0001')?.answer).toBe('-\\frac{1}{5}');
    expect(find('gen-enigme-chemins-grille-0001')?.answer).toBe('2');
    expect(find('gen-enigme-derangements-0007')?.answer).toBe('1334961');
    expect(find('gen-enigme-heron-0001')?.answer).toBe('84');
    expect(find('gen-enigme-inverse-modulaire-0001')?.answer).toBe('4');
    expect(find('gen-enigme-points-reseau-0001')?.answer).toBe('29');
    expect(find('gen-enigme-recurrence-affine-0001')?.answer).toBe('63');
    expect(find('gen-enigme-serie-geometrique-0001')?.answer).toBe('2');
  });

  it('propose d’abord la première énigme non terminée', () => {
    const first = getBankPuzzle(findNextUndonePuzzleIndex([]));
    expect(first.id).toBe(CURATED_PUZZLES[0].id);
    expect(findNextUndonePuzzleIndex([CURATED_PUZZLES[0].id])).toBe(1);
    // Une énigme non terminée reste proposée.
    expect(findNextUndonePuzzleIndex([CURATED_PUZZLES[1].id])).toBe(0);
    const all = Array.from({ length: TOTAL_PUZZLES }, (_, index) => getPuzzleIdAt(index));
    expect(findNextUndonePuzzleIndex(all)).toBe(-1);
    for (const index of [0, CURATED_PUZZLES.length, 40, TOTAL_PUZZLES - 1]) {
      expect(getBankPuzzle(index).id).toBe(getPuzzleIdAt(index));
    }
  });

  it('vérifie la réponse d’une énigme avec un verdict binaire', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({ choices: [{ message: { content: '{"verdict":"correct"}' } }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const puzzle = CURATED_PUZZLES[0];
    const verdict = await validatePuzzleAnswer({
      apiKey: 'sk-or-test',
      provider: 'openrouter',
      puzzle,
      answer: '16 km/h',
    });
    expect(verdict).toBe('correct');

    const [url, init] = (fetchMock.mock.calls as unknown as Array<[string, RequestInit]>)[0];
    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions');
    const body = JSON.parse(String(init.body)) as {
      model: string;
      temperature: number;
      messages: Array<{ role: string; content: string }>;
    };
    expect(body.model).toBe(OPENROUTER_MODEL);
    expect(body.temperature).toBe(0);
    expect(body.messages[0].content).toContain('Énigme :');
    expect(body.messages[0].content).toContain(puzzle.answer);
    expect(body.messages[0].content).toContain('aucune catégorie intermédiaire');
    expect(body.messages[1].content).toContain('16 km/h');
  });

  it('construit le prompt de vérification d’une énigme', () => {
    const puzzle = CURATED_PUZZLES.find((item) => item.id === 'fourmi-cube');
    if (!puzzle) throw new Error('Énigme introuvable');
    const spec = buildPuzzleValidatorSpec(puzzle);
    expect(spec.kind).toBe('Énigme');
    expect(spec.expectedText).toContain('3\\sqrt{5}');
    expect(spec.answerRule).toContain('valeur exacte');
    expect(buildValidatorSystemPrompt(PROBLEMS[0])).toContain('Intégrale :');
  });

  it('refuse un verdict ambigu pour une énigme', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            choices: [{ message: { content: '{"verdict":"presque correct"}' } }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );
    await expect(
      validatePuzzleAnswer({
        apiKey: 'sk-or-test',
        provider: 'openrouter',
        puzzle: CURATED_PUZZLES[0],
        answer: '20',
      }),
    ).rejects.toMatchObject({ kind: 'invalid' satisfies TutorErrorKind });
  });
});

describe('stockage partagé et migrations', () => {
  it('migre la clé de l’ancienne application Plume', () => {
    const storage = makeMemoryStorage();
    storage.setItem('plume.cle', 'sk-or-plume');
    vi.stubGlobal('window', { localStorage: storage });

    expect(getStoredKey()).toBe('sk-or-plume');
    expect(storage.getItem('daily-integral:openrouter-key')).toBe('sk-or-plume');

    removeStoredKey();
    expect(getStoredKey()).toBe('');
    expect(storage.getItem('plume.cle')).toBeNull();
  });

  it('migre l’ancienne clé atelier-integrales avant plume.cle', () => {
    const storage = makeMemoryStorage();
    storage.setItem('plume.cle', 'sk-or-plume');
    storage.setItem('atelier-integrales:openrouter-key', 'sk-or-atelier');
    vi.stubGlobal('window', { localStorage: storage });
    expect(getStoredKey()).toBe('sk-or-atelier');
  });

  it('retient le défi choisi pour la date du jour', () => {
    const storage = makeMemoryStorage();
    vi.stubGlobal('window', { localStorage: storage });

    expect(getStoredActivity('2026-12-28')).toBeNull();
    saveStoredActivity('2026-12-28', 'plume');
    expect(getStoredActivity('2026-12-28')).toBe('plume');
    expect(getStoredActivity('2026-12-29')).toBeNull();
    saveStoredActivity('2026-12-28', 'enigme');
    expect(getStoredActivity('2026-12-28')).toBe('enigme');
  });

  it('gère l’objectif Plume du jour et migre plume.objectif', () => {
    const storage = makeMemoryStorage();
    storage.setItem(
      'plume.objectif',
      JSON.stringify({ date: '2026-12-28', mots: 120, textes: ['abc-3'] }),
    );
    vi.stubGlobal('window', { localStorage: storage });

    const migrated = loadPlumeGoal('2026-12-28');
    expect(migrated.mots).toBe(120);
    expect(migrated.textes).toEqual(['abc-3']);
    expect(migrated.dernierTexte).toBe('');
    expect(migrated.sujet).toBeNull();

    savePlumeGoal({
      date: '2026-12-28',
      mots: 150,
      textes: ['abc-3'],
      dernierTexte: 'Texte',
      sujet: 4,
    });
    expect(loadPlumeGoal('2026-12-28').mots).toBe(150);
    expect(loadPlumeGoal('2026-12-28').sujet).toBe(4);
    expect(loadPlumeGoal('2026-12-29').mots).toBe(0);
    expect(loadPlumeGoal('2026-12-29').sujet).toBeNull();
  });

  it('enregistre et efface la progression d’une énigme', () => {
    const storage = makeMemoryStorage();
    vi.stubGlobal('window', { localStorage: storage });

    expect(loadPuzzleProgress('2026-12-28', 'bateau-riviere')).toEqual({
      answer: '',
      hintsShown: 0,
      verdict: null,
    });
    savePuzzleProgress('2026-12-28', 'bateau-riviere', {
      answer: '16',
      hintsShown: 2,
      verdict: 'correct',
    });
    expect(loadPuzzleProgress('2026-12-28', 'bateau-riviere')).toEqual({
      answer: '16',
      hintsShown: 2,
      verdict: 'correct',
    });
    expect(puzzleProgressKey('2026-12-28', 'bateau-riviere')).toBe(
      'daily-integral:enigme:2026-12-28:bateau-riviere',
    );

    storage.setItem(
      puzzleProgressKey('2026-12-28', 'bateau-riviere'),
      JSON.stringify({ answer: 'x', hintsShown: 99, verdict: 'peut-être' }),
    );
    expect(loadPuzzleProgress('2026-12-28', 'bateau-riviere')).toEqual({
      answer: 'x',
      hintsShown: 3,
      verdict: null,
    });

    removePuzzleProgress('2026-12-28', 'bateau-riviere');
    expect(storage.getItem(puzzleProgressKey('2026-12-28', 'bateau-riviere'))).toBeNull();
  });
});

describe('fournisseur DeepSeek ou OpenRouter', () => {
  it('détecte le fournisseur à partir du préfixe de la clé', () => {
    expect(inferProviderFromKey('sk-or-v1-abc')).toBe('openrouter');
    expect(inferProviderFromKey('sk-1234567890abcdef')).toBe('deepseek');
    expect(inferProviderFromKey('')).toBe('deepseek');
    expect(PROVIDERS.deepseek.model).toBe('deepseek-flash');
    expect(PROVIDERS.deepseek.url).toBe('https://api.deepseek.com/chat/completions');
    expect(PROVIDERS.openrouter.url).toBe('https://openrouter.ai/api/v1/chat/completions');
  });

  it('enregistre le fournisseur choisi', () => {
    const storage = makeMemoryStorage();
    vi.stubGlobal('window', { localStorage: storage });

    expect(getStoredProvider()).toBeNull();
    saveStoredProvider('openrouter');
    expect(getStoredProvider()).toBe('openrouter');
    saveStoredProvider('deepseek');
    expect(getStoredProvider()).toBe('deepseek');
    removeStoredProvider();
    expect(getStoredProvider()).toBeNull();
    storage.setItem('daily-integral:provider', 'autre');
    expect(getStoredProvider()).toBeNull();
  });
});

describe('rappel quotidien', () => {
  it('valide les heures et calcule le prochain rappel', () => {
    expect(isValidTime('08:30')).toBe(true);
    expect(isValidTime('23:59')).toBe(true);
    expect(isValidTime('24:00')).toBe(false);
    expect(isValidTime('8:30')).toBe(false);

    const morning = new Date(2026, 11, 28, 7, 0);
    expect(nextReminderAt(morning, '18:30')).toEqual(new Date(2026, 11, 28, 18, 30));
    const evening = new Date(2026, 11, 28, 19, 0);
    expect(nextReminderAt(evening, '18:30')).toEqual(new Date(2026, 11, 29, 18, 30));
    expect(nextReminderAt(morning, '25:00')).toBeNull();
    expect(formatReminderTime('18:05')).toBe('18 h 05');
    expect(formatNextReminder(morning, '18:30')).toBe('aujourd’hui à 18 h 30');
    expect(formatNextReminder(evening, '18:30')).toBe('demain à 18 h 30');
  });

  it('déclenche le rappel une seule fois par jour, à l’heure choisie', () => {
    const settings = { enabled: true, time: '09:15', lastNotifiedDate: '' };
    expect(isReminderDue(new Date(2026, 11, 28, 9, 14), settings)).toBe(false);
    expect(isReminderDue(new Date(2026, 11, 28, 9, 15), settings)).toBe(true);
    expect(
      isReminderDue(new Date(2026, 11, 28, 9, 16), {
        ...settings,
        lastNotifiedDate: '2026-12-28',
      }),
    ).toBe(false);
    expect(
      isReminderDue(new Date(2026, 11, 29, 9, 15), {
        ...settings,
        lastNotifiedDate: '2026-12-28',
      }),
    ).toBe(true);
    expect(
      isReminderDue(new Date(2026, 11, 28, 10, 0), { ...settings, enabled: false }),
    ).toBe(false);
    expect(hasPassedToday(new Date(2026, 11, 28, 9, 15), '09:15')).toBe(true);
    expect(hasPassedToday(new Date(2026, 11, 28, 9, 14), '09:15')).toBe(false);
  });

  it('enregistre les réglages du rappel et ignore les valeurs invalides', () => {
    const storage = makeMemoryStorage();
    vi.stubGlobal('window', { localStorage: storage });

    expect(loadReminderSettings()).toEqual({
      enabled: false,
      time: '18:00',
      lastNotifiedDate: '',
    });
    expect(
      saveReminderSettings({ enabled: true, time: '07:45', lastNotifiedDate: '2026-12-28' }),
    ).toBe(true);
    expect(loadReminderSettings()).toEqual({
      enabled: true,
      time: '07:45',
      lastNotifiedDate: '2026-12-28',
    });

    storage.setItem(
      'daily-integral:rappel',
      JSON.stringify({ enabled: 'oui', time: '99:99', lastNotifiedDate: 'hier' }),
    );
    expect(loadReminderSettings()).toEqual({
      enabled: false,
      time: '18:00',
      lastNotifiedDate: '',
    });
  });

  it('suggère un défi dans la notification selon l’historique', () => {
    expect(buildReminderBody('integrale')).toBe(
      'Ton défi du jour t’attend. Suggestion : L’intégrale du jour.',
    );
    expect(buildReminderBody('plume')).toContain('La Plume');
    expect(buildReminderBody('enigme')).toContain('L’énigme du jour');
  });
});

describe('série quotidienne', () => {
  it('calcule la série actuelle, la meilleure série et les jours terminés', () => {
    expect(summarizeStreak([], '2026-12-28')).toEqual({
      current: 0,
      best: 0,
      totalDays: 0,
      todayDone: false,
      lastDoneDate: null,
    });

    // Rien aujourd’hui, mais hier et avant-hier : la série reste active.
    expect(summarizeStreak(['2026-12-26', '2026-12-27'], '2026-12-28')).toEqual({
      current: 2,
      best: 2,
      totalDays: 2,
      todayDone: false,
      lastDoneDate: '2026-12-27',
    });

    // Aujourd’hui terminé : la série continue.
    expect(
      summarizeStreak(['2026-12-26', '2026-12-27', '2026-12-28'], '2026-12-28'),
    ).toEqual({
      current: 3,
      best: 3,
      totalDays: 3,
      todayDone: true,
      lastDoneDate: '2026-12-28',
    });

    // Un jour manqué casse la série, mais la meilleure série reste en mémoire.
    const broken = summarizeStreak(
      ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-27'],
      '2026-12-28',
    );
    expect(broken.current).toBe(1);
    expect(broken.best).toBe(4);
    expect(broken.totalDays).toBe(5);

    // Série éteinte depuis deux jours.
    expect(summarizeStreak(['2026-12-25', '2026-12-26'], '2026-12-28').current).toBe(0);
    // Les doublons ne comptent qu’une fois.
    expect(summarizeStreak(['2026-12-28', '2026-12-28'], '2026-12-28').totalDays).toBe(1);
  });

  it('passe le mois, l’année et les années bissextiles', () => {
    expect(shiftDateKey('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftDateKey('2026-03-01', -1)).toBe('2026-02-28');
    expect(shiftDateKey('2028-03-01', -1)).toBe('2028-02-29');
    expect(recentDayKeys('2027-01-02', 3)).toEqual([
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ]);
    expect(summarizeStreak(['2026-12-31', '2027-01-01'], '2027-01-01').current).toBe(2);
  });

  it('suggère le défi fait le moins récemment, puis le moins souvent', () => {
    expect(suggestActivity('2026-12-28', [])).toBe('integrale');

    // Un défi jamais fait passe avant ceux déjà faits.
    expect(
      suggestActivity('2026-12-28', [{ date: '2026-12-27', activities: ['integrale'] }]),
    ).toBe('plume');

    const history = [
      { date: '2026-12-25', activities: ['integrale' as const] },
      { date: '2026-12-26', activities: ['integrale' as const, 'plume' as const] },
      { date: '2026-12-27', activities: ['plume' as const, 'enigme' as const] },
    ];
    expect(suggestActivity('2026-12-28', history)).toBe('integrale');

    // Un défi déjà terminé aujourd’hui est ignoré s’il reste un choix.
    const withToday = [
      ...history,
      { date: '2026-12-28', activities: ['integrale' as const] },
    ];
    expect(suggestActivity('2026-12-28', withToday)).toBe('enigme');

    // Les trois défis faits aujourd’hui : on choisit le moins souvent fait.
    const allToday = [
      { date: '2026-12-28', activities: ['integrale' as const, 'plume' as const, 'enigme' as const] },
    ];
    expect(suggestActivity('2026-12-28', allToday)).toBe('integrale');
  });

  it('enregistre les défis terminés par jour et relit l’historique trié', () => {
    const storage = makeMemoryStorage();
    vi.stubGlobal('window', { localStorage: storage });

    expect(loadCompletedActivities('2026-12-28')).toEqual([]);
    expect(markActivityDone('2026-12-28', 'enigme')).toEqual(['enigme']);
    expect(markActivityDone('2026-12-28', 'enigme')).toEqual(['enigme']);
    expect(markActivityDone('2026-12-28', 'integrale')).toEqual(['integrale', 'enigme']);
    expect(completedStorageKey('2026-12-28')).toBe('daily-integral:fait:2026-12-28');
    expect(loadCompletedActivities('2026-12-28')).toEqual(['integrale', 'enigme']);

    storage.setItem('daily-integral:fait:2026-12-26', JSON.stringify(['plume']));
    storage.setItem('daily-integral:fait:pas-une-date', JSON.stringify(['plume']));
    storage.setItem('daily-integral:fait:2026-12-27', 'pas du json');
    storage.setItem('daily-integral:fait:2026-12-24', JSON.stringify(['inconnu']));
    storage.setItem('daily-integral:defi:2026-12-25', 'plume');
    expect(loadActivityHistory()).toEqual([
      { date: '2026-12-26', activities: ['plume'] },
      { date: '2026-12-28', activities: ['integrale', 'enigme'] },
    ]);
  });
});

describe('progression et éléments terminés', () => {
  it('enregistre les éléments terminés par défi, sans doublon', () => {
    const storage = makeMemoryStorage();
    vi.stubGlobal('window', { localStorage: storage });

    expect(loadCompletedItems('integrale')).toEqual([]);
    expect(markItemDone('integrale', 'fraction-qui-se-retourne')).toEqual([
      'fraction-qui-se-retourne',
    ]);
    expect(markItemDone('integrale', 'fraction-qui-se-retourne')).toHaveLength(1);
    expect(markItemDone('integrale', getProblemIdAt(30))).toEqual([
      'fraction-qui-se-retourne',
      getProblemIdAt(30),
    ]);
    expect(markItemDone('enigme', CURATED_PUZZLES[0].id)).toEqual([CURATED_PUZZLES[0].id]);
    expect(markItemDone('plume', '7')).toEqual(['7']);
    expect(loadCompletedItems('plume')).toEqual(['7']);

    storage.setItem('daily-integral:termine:integrale', 'pas du json');
    expect(loadCompletedItems('integrale')).toEqual([]);
    storage.setItem(
      'daily-integral:termine:integrale',
      JSON.stringify(['a', 3, null, 'a', 'b']),
    );
    expect(loadCompletedItems('integrale')).toEqual(['a', 'b']);
  });

  it('compte les éléments terminés par défi sur le total de 500', () => {
    expect(ACTIVITY_BANK_TOTALS).toEqual({ integrale: 500, plume: 500, enigme: 500 });
    const summary = summarizeCompletions({
      integrale: ['a', 'b', 'a'],
      plume: [],
      enigme: Array.from({ length: 600 }, (_, index) => String(index)),
    });
    expect(summary.integrale).toEqual({ done: 2, total: 500 });
    expect(summary.plume).toEqual({ done: 0, total: 500 });
    expect(summary.enigme).toEqual({ done: 500, total: 500 });
  });

  it('garde le défi du jour et ne montre plus un défi déjà terminé', () => {
    const storage = makeMemoryStorage();
    vi.stubGlobal('window', { localStorage: storage });

    const first = resolveDailyProblem('2026-12-28', []);
    expect(first?.index).toBe(0);
    expect(first?.problem.id).toBe('fraction-qui-se-retourne');
    expect(first?.total).toBe(500);
    expect(loadFrozenIndex('2026-12-28', 'integrale')).toBe(0);

    // Même défi après rechargement, même s’il a été terminé dans la journée.
    expect(resolveDailyProblem('2026-12-28', [first!.problem.id])?.index).toBe(0);

    // Le lendemain, le défi terminé ne revient pas : le suivant est proposé.
    expect(resolveDailyProblem('2026-12-29', [first!.problem.id])?.index).toBe(1);

    // Un défi commencé sans bonne réponse n’est pas terminé : il revient.
    expect(resolveDailyProblem('2026-12-30', [])?.index).toBe(0);
    expect(resolveDailyProblem('2026-12-31', [])?.index).toBe(0);

    saveFrozenIndex('2026-12-27', 'integrale', 3);
    expect(loadFrozenIndex('2026-12-27', 'integrale')).toBe(3);
    expect(resolveDailyProblem('2026-12-27', [])?.index).toBe(3);
  });

  it('applique la même règle à l’énigme et au sujet de La Plume', () => {
    const storage = makeMemoryStorage();
    vi.stubGlobal('window', { localStorage: storage });

    const puzzle = resolveDailyPuzzle('2026-12-28', []);
    expect(puzzle?.puzzle.id).toBe(CURATED_PUZZLES[0].id);
    expect(puzzle?.total).toBe(500);
    expect(resolveDailyPuzzle('2026-12-29', [CURATED_PUZZLES[0].id])?.index).toBe(1);

    const subject = resolveDailySubject('2026-12-28', ['0']);
    expect(subject?.index).toBe(1);
    expect(subject?.subject).toBe(WRITING_SUBJECTS[1]);
    expect(subject?.total).toBe(500);
    expect(loadFrozenIndex('2026-12-28', 'plume')).toBe(1);
    expect(subjectEntryAt(1)?.subject).toBe(WRITING_SUBJECTS[1]);
    expect(subjectEntryAt(500)).toBeNull();
    expect(resolveDailySubject('2026-12-29', ['0'])?.index).toBe(1);
    expect(resolveDailySubject('2026-12-30', ['0', '1'])?.index).toBe(2);

    // Tout le catalogue terminé : plus aucun défi proposé.
    const allProblems = Array.from({ length: 500 }, (_, index) => getProblemIdAt(index));
    const allPuzzles = Array.from({ length: 500 }, (_, index) => getPuzzleIdAt(index));
    const allSubjects = Array.from({ length: 500 }, (_, index) => String(index));
    expect(resolveDailyProblem('2026-12-31', allProblems)).toBeNull();
    expect(resolveDailyPuzzle('2026-12-31', allPuzzles)).toBeNull();
    expect(resolveDailySubject('2026-12-31', allSubjects)).toBeNull();
  });

  it('migre les anciens jours terminés vers les éléments correspondants', () => {
    const storage = makeMemoryStorage();
    vi.stubGlobal('window', { localStorage: storage });

    storage.setItem('daily-integral:fait:2026-12-24', JSON.stringify(['integrale']));
    storage.setItem('daily-integral:fait:2026-12-25', JSON.stringify(['plume', 'enigme']));
    storage.setItem('daily-integral:fait:2026-12-26', JSON.stringify(['integrale']));

    const completions = loadCompletions();
    expect(completions.integrale).toEqual([getProblemIdAt(0), getProblemIdAt(2)]);
    expect(completions.enigme).toEqual([getPuzzleIdAt(1)]);
    expect(completions.plume).toEqual([String(legacySubjectIndexForDateKey('2026-12-25'))]);
    expect(storage.getItem('daily-integral:termine:migre')).toBe('1');
    expect(summarizeCompletions(completions).integrale).toEqual({ done: 2, total: 500 });

    // La migration ne rejoue pas une fois le drapeau posé.
    storage.setItem('daily-integral:fait:2026-12-27', JSON.stringify(['integrale']));
    expect(loadCompletions().integrale).toEqual([getProblemIdAt(0), getProblemIdAt(2)]);
  });
});
