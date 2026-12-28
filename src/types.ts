export type Role = 'user' | 'assistant';

export type ActivityId = 'integrale' | 'plume' | 'enigme';

export interface ChatMessage {
  id: string;
  role: Role;
  content: string;
  createdAt: number;
}
