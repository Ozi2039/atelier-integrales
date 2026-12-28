import { afterEach, describe, expect, it, vi } from 'vitest';
import { WRITING_SUBJECTS, getDailyWritingSubject } from '../data/plumeSubjects';
import {
  CURATED_PUZZLES,
  TOTAL_PUZZLES,
  getBankPuzzle,
} from '../data/puzzleBank';
import { getGeneratedPuzzle } from '../data/generatedPuzzles';
import { getDailyPuzzle, getPuzzleCycleIndex } from './puzzleDaily';
import {
  PLUME_SYSTEM_PROMPT,
  countWords,
  isCorrectionOf,
  normalizePlumeType,
  parsePlumeReport,
  requestPlumeReport,
} from './plume';
import {
  getStoredActivity,
  getStoredKey,
  loadPlumeGoal,
  loadPuzzleProgress,
  puzzleProgressKey,
  removePuzzleProgress,
  removeStoredKey,
  savePlumeGoal,
  savePuzzleProgress,
  saveStoredActivity,
} from './storage';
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
      requestPlumeReport({ apiKey: 'sk-or-test', text: 'Un texte.' }),
    ).rejects.toMatchObject({ kind: 'credits' satisfies TutorErrorKind });
  });
});

describe('sujets d’écriture du jour', () => {
  it('propose 48 sujets non vides et un choix stable par date', () => {
    expect(WRITING_SUBJECTS.length).toBe(48);
    expect(WRITING_SUBJECTS.every((subject) => subject.trim().length > 10)).toBe(true);
    const day = new Date(2026, 11, 28, 12);
    const first = getDailyWritingSubject(day);
    const second = getDailyWritingSubject(new Date(2026, 11, 28, 23, 59));
    expect(first).toEqual(second);
    expect(first.subject).toBe(WRITING_SUBJECTS[first.index]);
    expect(first.total).toBe(48);
  });

  it('change de sujet le lendemain', () => {
    const a = getDailyWritingSubject(new Date(2026, 11, 28, 12));
    const b = getDailyWritingSubject(new Date(2026, 11, 29, 12));
    expect(a.index).not.toBe(b.index);
  });
});

describe('banque d’énigmes', () => {
  const ALL_PUZZLES = Array.from({ length: TOTAL_PUZZLES }, (_, index) =>
    getBankPuzzle(index),
  );

  it('contient les énigmes classiques et les énigmes générées, toutes uniques', () => {
    expect(CURATED_PUZZLES.length).toBe(23);
    expect(TOTAL_PUZZLES).toBe(750);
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
    expect(first.statement).toContain('3 cm et 4 cm');
    expect(first.answer).toBe('5');

    const second = getGeneratedPuzzle(1);
    expect(second.statement).toContain('6 cm et 8 cm');
    expect(second.answer).toBe('10');

    // 36 énigmes de Pythagore, puis la famille somme et produit (x = 2, y = 3).
    const sumProduct = getGeneratedPuzzle(36);
    expect(sumProduct.statement).toContain('somme 5');
    expect(sumProduct.statement).toContain('produit 6');
    expect(sumProduct.answer).toBe('13');
  });

  it('choisit une énigme par jour à partir du 24 décembre 2026', () => {
    const anchor = getDailyPuzzle(new Date(2026, 11, 24, 12));
    expect(anchor.index).toBe(0);
    expect(anchor.puzzle.id).toBe(CURATED_PUZZLES[0].id);
    expect(getPuzzleCycleIndex(new Date(2026, 11, 25, 12))).toBe(1);
    expect(getPuzzleCycleIndex(new Date(2026, 11, 23, 12))).toBe(TOTAL_PUZZLES - 1);
    expect(getPuzzleCycleIndex(new Date(2026, 11, 24 + TOTAL_PUZZLES, 12))).toBe(0);
    expect(anchor.total).toBe(TOTAL_PUZZLES);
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
      validatePuzzleAnswer({ apiKey: 'sk-or-test', puzzle: CURATED_PUZZLES[0], answer: '20' }),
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

    savePlumeGoal({ date: '2026-12-28', mots: 150, textes: ['abc-3'], dernierTexte: 'Texte' });
    expect(loadPlumeGoal('2026-12-28').mots).toBe(150);
    expect(loadPlumeGoal('2026-12-29').mots).toBe(0);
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
