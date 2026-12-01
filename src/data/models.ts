export interface AIModelOption {
  id: string;
  name: string;
  provider: string;
  model: string;
  summary: string;
  contextWindow: string;
}

export const AI_MODELS: AIModelOption[] = [
  {
    id: "openrouter-free-router",
    name: "Free Models Router (Auto)",
    provider: "OpenRouter",
    model: "openrouter/free",
    summary: "Automatically routes each request to an available free model on OpenRouter.",
    contextWindow: "200k",
  },
];

export const DEFAULT_MODEL_ID = AI_MODELS[0].model;
