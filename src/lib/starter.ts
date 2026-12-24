import type { Problem } from '../data/problems';

/**
 * The first tutor message is built from curated data, not from the model.
 * It always shows useful context before the first question, and it is written
 * to pass the same anti-leak screen as model replies. The first move comes
 * before the pitfalls so it stays visible without scrolling on small screens.
 */
export function buildStarterMessage(problem: Problem): string {
  const tools = problem.tools.map((tool) => `- ${tool}`).join('\n');
  const pitfalls = problem.pitfalls.map((pitfall) => `- ${pitfall}`).join('\n');

  return [
    problem.context,
    '',
    '**Outils à garder en tête**',
    '',
    tools,
    '',
    '**Pour commencer**',
    '',
    problem.firstMove,
    '',
    '**Pièges fréquents**',
    '',
    pitfalls,
    '',
    'Je ne donnerai jamais la valeur finale : je te réponds par des questions pour que tu la trouves toi-même.',
  ].join('\n');
}
