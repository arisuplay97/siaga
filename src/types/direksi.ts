export type DireksiQuestion = {
  question: string;
  history?: { role: 'user' | 'model'; text: string }[];
};

export type DireksiAnswer = {
  ok: boolean;
  text: string;
  model?: string;
  fallback?: boolean;
  error?: string;
};
