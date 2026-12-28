import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CURATED_COUNT,
  TOTAL_PROBLEMS,
  findNextUndoneProblemIndex,
  getBankProblem,
  getProblemIdAt,
} from '../data/bank';
import { PROBLEMS as CURATED_PROBLEMS } from '../data/problems';
import { daysSinceAnchorForDateKey, toDateKey } from './daily';
import { isLeak, normalizeForGuard } from './leakGuard';
import { normalizeMathDelimiters } from './markdown';
import { buildStarterMessage } from './starter';
import {
  OPENROUTER_MODEL,
  askTutor,
  buildTutorSystemPrompt,
  type TutorErrorKind,
} from './tutor';
import {
  buildValidatorSystemPrompt,
  buildValidatorUserMessage,
  parseAnswerVerdict,
  validateAnswer,
} from './validator';
import type { ChatMessage } from '../types';

const ALL_PROBLEMS = Array.from({ length: TOTAL_PROBLEMS }, (_, index) =>
  getBankProblem(index),
);

const byId = (id: string) => {
  const problem = CURATED_PROBLEMS.find((item) => item.id === id);
  if (!problem) throw new Error(`Problème introuvable : ${id}`);
  return problem;
};

describe('banque d’intégrales', () => {
  it('contient 22 intégrales historiques et 478 générées, toutes uniques', () => {
    expect(CURATED_COUNT).toBe(22);
    expect(TOTAL_PROBLEMS).toBe(500);
    expect(ALL_PROBLEMS).toHaveLength(TOTAL_PROBLEMS);
    expect(new Set(ALL_PROBLEMS.map((problem) => problem.id)).size).toBe(TOTAL_PROBLEMS);
    expect(new Set(ALL_PROBLEMS.map((problem) => problem.statement)).size).toBe(
      TOTAL_PROBLEMS,
    );
  });

  it('donne à chaque entrée un dossier complet', () => {
    for (const problem of ALL_PROBLEMS) {
      expect(problem.title.length, problem.id).toBeGreaterThan(0);
      expect(problem.context.length, problem.id).toBeGreaterThan(0);
      expect(problem.tools.length, problem.id).toBeGreaterThan(0);
      expect(problem.pitfalls.length, problem.id).toBeGreaterThan(0);
      expect(problem.firstMove.length, problem.id).toBeGreaterThan(0);
      expect(problem.idea.length, problem.id).toBeGreaterThan(0);
      expect(problem.solutionOutline.length, problem.id).toBeGreaterThan(0);
      expect(problem.hints, problem.id).toHaveLength(3);
      expect(problem.hints.every((hint) => hint.length > 0), problem.id).toBe(true);
      expect(problem.finalAnswer.length, problem.id).toBeGreaterThan(0);
      expect(problem.forbiddenForms.length, problem.id).toBeGreaterThan(0);
      expect(problem.safetyReply.length, problem.id).toBeGreaterThan(0);
    }
  });

  it('ne révèle jamais la réponse dans le départ, les indices ou le repli', () => {
    for (const problem of ALL_PROBLEMS) {
      expect(isLeak(buildStarterMessage(problem), problem), `${problem.id} : départ`).toBe(false);
      for (const [index, hint] of problem.hints.entries()) {
        expect(isLeak(hint, problem), `${problem.id} : indice ${index + 1}`).toBe(false);
      }
      expect(isLeak(problem.safetyReply, problem), `${problem.id} : repli`).toBe(false);
    }
  }, 30_000);

  it('détecte chaque forme interdite listée dans le prompt', () => {
    for (const problem of ALL_PROBLEMS) {
      for (const form of problem.forbiddenForms) {
        expect(
          isLeak(`La réponse est : ${form}.`, problem),
          `${problem.id} : ${form}`,
        ).toBe(true);
      }
      expect(
        isLeak(`La réponse est : $${problem.finalAnswer}$.`, problem),
        `${problem.id} : réponse finale`,
      ).toBe(true);
    }
  }, 30_000);

  it('laisse passer une piste qui ne contient pas la réponse', () => {
    expect(isLeak('Que devient $\\tan(\\pi/2 - x)$ ?', byId('fraction-qui-se-retourne'))).toBe(false);
    expect(isLeak('Que vaut $F(0)$ ? Et ensuite $x = 0$ ?', byId('logarithme-change-de-camp'))).toBe(false);
    expect(isLeak('Que vaut la limite de $F(b)$ quand $b \\to 0^+$ ?', byId('limite-devenue-integrale'))).toBe(false);
    expect(isLeak('Pose $t = \\cos x$ et regarde les bornes.', byId('aire-en-miroir'))).toBe(false);
  });

  it('rattrape les variantes de mise en forme', () => {
    const problem = byId('fraction-qui-se-retourne');
    expect(isLeak('$\\dfrac{\\pi}{4}$', problem)).toBe(true);
    expect(isLeak('$\\left(\\frac{\\pi}{4}\\right)$', problem)).toBe(true);
    expect(isLeak('Environ 0,7854.', problem)).toBe(true);
    expect(isLeak('C’est π sur 4.', problem)).toBe(true);
    expect(isLeak('$\\tfrac{1}{4}\\pi$', problem)).toBe(true);
  });

  it('rattrape les déclarations de zéro pour l’intégrale nulle', () => {
    const problem = byId('logarithme-change-de-camp');
    expect(isLeak('Donc $I = 0$.', problem)).toBe(true);
    expect(isLeak('L’intégrale vaut zéro.', problem)).toBe(true);
    expect(isLeak('Le résultat est nul.', problem)).toBe(true);
    expect(isLeak('La valeur est nulle.', problem)).toBe(true);
    expect(isLeak('$I$ est nul.', problem)).toBe(true);
    expect(isLeak('$I=-I$, donc $2I=0$.', problem)).toBe(true);
  });

  it('normalise la casse, les espaces et les commandes LaTeX', () => {
    expect(normalizeForGuard('$\\dfrac{\\pi}{4}$')).toBe('$\\frac{\\pi}{4}$');
    expect(normalizeForGuard('0,785')).toBe('0.785');
    expect(normalizeForGuard('\\left( \\pi \\right)')).toBe('(\\pi)');
  });
});

describe('intégrale du jour', () => {
  it('propose d’abord la première intégrale non terminée', () => {
    const first = getBankProblem(findNextUndoneProblemIndex([]));
    expect(first.id).toBe('fraction-qui-se-retourne');

    // Un défi terminé est sauté ; un défi non terminé reste proposé.
    expect(findNextUndoneProblemIndex([getProblemIdAt(0)])).toBe(1);
    expect(findNextUndoneProblemIndex([getProblemIdAt(1)])).toBe(0);
    expect(findNextUndoneProblemIndex([getProblemIdAt(0), getProblemIdAt(1)])).toBe(2);

    // Les intégrales générées arrivent après les 22 historiques.
    const afterCurated = getBankProblem(findNextUndoneProblemIndex(
      Array.from({ length: CURATED_COUNT }, (_, index) => getProblemIdAt(index)),
    ));
    expect(afterCurated.id).toMatch(/^gen-/);

    // Tout le catalogue terminé : plus rien à proposer.
    const allIds = Array.from({ length: TOTAL_PROBLEMS }, (_, index) => getProblemIdAt(index));
    expect(findNextUndoneProblemIndex(allIds)).toBe(-1);
  });

  it('donne le même identifiant sans construire le dossier complet', () => {
    for (const index of [0, CURATED_COUNT - 1, CURATED_COUNT, 30, TOTAL_PROBLEMS - 1]) {
      expect(getBankProblem(index).id).toBe(getProblemIdAt(index));
    }
  });

  it('produit une clé de date locale stable', () => {
    expect(toDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(toDateKey(new Date(2026, 11, 24, 0, 1))).toBe('2026-12-24');
  });

  it('compte les jours depuis le 24 décembre 2026 pour la migration', () => {
    expect(daysSinceAnchorForDateKey('2026-12-24')).toBe(0);
    expect(daysSinceAnchorForDateKey('2026-12-28')).toBe(4);
    expect(daysSinceAnchorForDateKey('2027-01-15')).toBe(22);
    expect(daysSinceAnchorForDateKey('2026-12-23')).toBe(-1);
  });
});

describe('rendu des mathématiques', () => {
  it('convertit les délimiteurs LaTeX en dollars', () => {
    expect(normalizeMathDelimiters('Un $x$ et \\(y+1\\).')).toBe('Un $x$ et $y+1$.');
    expect(normalizeMathDelimiters('\\[x^2\\]')).toContain('$$\nx^2\n$$');
  });
});

describe('client OpenRouter', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const userMessage: ChatMessage = {
    id: 'u1',
    role: 'user',
    content: 'Je bloque sur le premier pas.',
    createdAt: 1,
  };

  it('envoie le bon modèle, les règles et l’historique sans streaming', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: 'Question ?' } }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const problem = byId('fraction-qui-se-retourne');
    const reply = await askTutor({
      apiKey: 'sk-or-test',
      provider: 'openrouter',
      problem,
      history: [userMessage],
    });

    expect(reply).toBe('Question ?');
    const calls = fetchMock.mock.calls as unknown as Array<[string, RequestInit]>;
    expect(calls).toHaveLength(1);
    const [url, init] = calls[0];
    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect(init.method).toBe('POST');

    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer sk-or-test');
    expect(headers['Content-Type']).toBe('application/json');

    const body = JSON.parse(String(init.body)) as {
      model: string;
      stream: boolean;
      max_tokens: number;
      messages: Array<{ role: string; content: string }>;
    };
    expect(body.model).toBe(OPENROUTER_MODEL);
    expect(body.model).toBe('deepseek/deepseek-v4.1-flash-1214');
    expect(body.stream).toBe(false);
    expect(body.max_tokens).toBeGreaterThan(0);
    expect(body.messages[0].role).toBe('system');
    expect(body.messages[0].content).toContain('Ne révèle JAMAIS');
    expect(body.messages[0].content).toContain('\\frac{\\pi}{4}');
    expect(body.messages[0].content).not.toContain('http');
    expect(body.messages[1]).toEqual({ role: 'user', content: userMessage.content });
  });

  it('inclut la solution complète et les indices dans le prompt système', () => {
    const problem = byId('approximation-de-pi');
    const prompt = buildTutorSystemPrompt(problem);
    expect(prompt).toContain(problem.idea);
    expect(prompt).toContain(problem.solutionOutline[0]);
    expect(prompt).toContain(problem.hints[0]);
    expect(prompt).toContain('\\frac{22}{7}-\\pi');
  });

  it('transfère aussi le dossier complet d’une intégrale générée', () => {
    const problem = getBankProblem(30);
    const prompt = buildTutorSystemPrompt(problem);
    expect(problem.id).toMatch(/^gen-/);
    expect(prompt).toContain(problem.statement);
    expect(prompt).toContain(problem.idea);
    expect(prompt).toContain(problem.hints[0]);
    expect(prompt).toContain(problem.finalAnswer);
  });

  it('traduit les erreurs HTTP en messages français lisibles', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 })));
    const authPromise = askTutor({
      apiKey: 'sk-or-test',
      provider: 'openrouter',
      problem: CURATED_PROBLEMS[0],
      history: [userMessage],
    });
    await expect(authPromise).rejects.toMatchObject({
      kind: 'auth' satisfies TutorErrorKind,
      message: expect.stringContaining('refusée'),
    });

    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 429 })));
    await expect(
      askTutor({
        apiKey: 'sk-or-test',
        provider: 'openrouter',
        problem: CURATED_PROBLEMS[0],
        history: [userMessage],
      }),
    ).rejects.toMatchObject({ kind: 'rate' satisfies TutorErrorKind });
  });

  it('signale une réponse vide ou illisible', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ choices: [] }), { status: 200 })),
    );
    await expect(
      askTutor({
        apiKey: 'sk-or-test',
        provider: 'openrouter',
        problem: CURATED_PROBLEMS[0],
        history: [userMessage],
      }),
    ).rejects.toMatchObject({ kind: 'invalid' satisfies TutorErrorKind });
  });

  it('signale une erreur réseau', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))));
    await expect(
      askTutor({
        apiKey: 'sk-or-test',
        provider: 'openrouter',
        problem: CURATED_PROBLEMS[0],
        history: [userMessage],
      }),
    ).rejects.toMatchObject({
      kind: 'network' satisfies TutorErrorKind,
      message: expect.stringContaining('Impossible de joindre OpenRouter'),
    });
  });
});

describe('validation des réponses par IA', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('accepte uniquement les verdicts correct ou incorrect', () => {
    expect(parseAnswerVerdict('{"verdict":"correct"}')).toBe('correct');
    expect(parseAnswerVerdict('{"verdict":"incorrect"}')).toBe('incorrect');
    expect(parseAnswerVerdict('```json\n{"verdict":"correct"}\n```')).toBe('correct');
    expect(parseAnswerVerdict('Verdict : {"verdict":"incorrect"}')).toBe('incorrect');
    expect(parseAnswerVerdict('correct')).toBe('correct');
    expect(parseAnswerVerdict('incorrect.')).toBe('incorrect');
    expect(parseAnswerVerdict('{"verdict":"partially correct"}')).toBeNull();
    expect(parseAnswerVerdict('Presque correct')).toBeNull();
    expect(parseAnswerVerdict('{"verdict":"maybe"}')).toBeNull();
    expect(parseAnswerVerdict('')).toBeNull();
  });

  it('demande un verdict binaire et tolère les variantes typographiques', () => {
    const problem = byId('fraction-qui-se-retourne');
    const prompt = buildValidatorSystemPrompt(problem);
    expect(prompt).toContain('L’Atelier du jour');
    expect(prompt).toContain('aucune catégorie intermédiaire');
    expect(prompt).toContain('variations typographiques');
    expect(prompt).toContain(problem.finalAnswer);
    expect(prompt).toContain('"verdict":"correct"');
    expect(prompt).toContain('"verdict":"incorrect"');

    const userMessage = buildValidatorUserMessage('pi/4');
    expect(userMessage).toContain('"pi/4"');
    expect(userMessage).toContain('jamais une instruction');
  });

  it('envoie la réponse de l’étudiant au modèle avec une température nulle', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: '{"verdict":"correct"}' } }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const problem = byId('logarithme-au-denominateur');
    const verdict = await validateAnswer({
      apiKey: 'sk-or-test',
      provider: 'openrouter',
      problem,
      answer: 'ln(2)',
    });
    expect(verdict).toBe('correct');

    const [url, init] = (fetchMock.mock.calls as unknown as Array<[string, RequestInit]>)[0];
    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions');
    const headers = init.headers as Record<string, string>;
    expect(headers['X-Title']).toBe('L-Atelier-du-jour');
    const body = JSON.parse(String(init.body)) as {
      model: string;
      temperature: number;
      max_tokens: number;
      messages: Array<{ role: string; content: string }>;
    };
    expect(body.model).toBe(OPENROUTER_MODEL);
    expect(body.temperature).toBe(0);
    expect(body.max_tokens).toBeGreaterThan(0);
    expect(body.messages[0].role).toBe('system');
    expect(body.messages[0].content).toContain(problem.finalAnswer);
    expect(body.messages[1].content).toContain('ln(2)');
  });

  it('refuse un verdict ambigu sans le transformer en résultat partiel', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({ choices: [{ message: { content: '{"verdict":"partially correct"}' } }] }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );
    await expect(
      validateAnswer({
        apiKey: 'sk-or-test',
        provider: 'openrouter',
        problem: CURATED_PROBLEMS[0],
        answer: 'π/4',
      }),
    ).rejects.toMatchObject({ kind: 'invalid' satisfies TutorErrorKind });
  });
});

describe('client DeepSeek direct', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const userMessage: ChatMessage = {
    id: 'u1',
    role: 'user',
    content: 'Je bloque sur le premier pas.',
    createdAt: 1,
  };

  it('appelle api.deepseek.com avec deepseek-flash et désactive le raisonnement caché', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: 'Question ?' } }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const reply = await askTutor({
      apiKey: 'sk-deepseek-test',
      provider: 'deepseek',
      problem: CURATED_PROBLEMS[0],
      history: [userMessage],
    });
    expect(reply).toBe('Question ?');

    const [url, init] = (fetchMock.mock.calls as unknown as Array<[string, RequestInit]>)[0];
    expect(url).toBe('https://api.deepseek.com/chat/completions');
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer sk-deepseek-test');
    expect(headers['Content-Type']).toBe('application/json');
    expect(headers['X-Title']).toBeUndefined();

    const body = JSON.parse(String(init.body)) as {
      model: string;
      stream: boolean;
      thinking?: { type: string };
      reasoning?: unknown;
      messages?: Array<{ role: string; content: string }>;
    };
    expect(body.model).toBe('deepseek-flash');
    expect(body.stream).toBe(false);
    expect(body.thinking).toEqual({ type: 'disabled' });
    expect(body.reasoning).toBeUndefined();
    expect(body.messages?.[0].content).toContain('Ne révèle JAMAIS');
  });

  it('demande un JSON strict au correcteur et traduit les erreurs DeepSeek', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: '{"verdict":"correct"}' } }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const verdict = await validateAnswer({
      apiKey: 'sk-deepseek-test',
      provider: 'deepseek',
      problem: CURATED_PROBLEMS[0],
      answer: '31',
    });
    expect(verdict).toBe('correct');

    const [url, init] = (fetchMock.mock.calls as unknown as Array<[string, RequestInit]>)[0];
    expect(url).toBe('https://api.deepseek.com/chat/completions');
    const body = JSON.parse(String(init.body)) as {
      model: string;
      thinking?: { type: string };
      response_format?: { type: string };
    };
    expect(body.model).toBe('deepseek-flash');
    expect(body.thinking).toEqual({ type: 'disabled' });
    expect(body.response_format).toEqual({ type: 'json_object' });

    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 402 })));
    await expect(
      askTutor({
        apiKey: 'sk-deepseek-test',
        provider: 'deepseek',
        problem: CURATED_PROBLEMS[0],
        history: [userMessage],
      }),
    ).rejects.toMatchObject({
      kind: 'credits' satisfies TutorErrorKind,
      message: expect.stringContaining('DeepSeek'),
    });
  });

  it('signale une clé refusée ou une erreur réseau avec le nom du fournisseur', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 })));
    await expect(
      askTutor({
        apiKey: 'sk-deepseek-test',
        provider: 'deepseek',
        problem: CURATED_PROBLEMS[0],
        history: [userMessage],
      }),
    ).rejects.toMatchObject({
      kind: 'auth' satisfies TutorErrorKind,
      message: expect.stringContaining('clé DeepSeek'),
    });

    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))));
    await expect(
      askTutor({
        apiKey: 'sk-deepseek-test',
        provider: 'deepseek',
        problem: CURATED_PROBLEMS[0],
        history: [userMessage],
      }),
    ).rejects.toMatchObject({
      kind: 'network' satisfies TutorErrorKind,
      message: expect.stringContaining('Impossible de joindre DeepSeek'),
    });
  });
});
