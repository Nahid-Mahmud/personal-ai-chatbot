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
    id: "liquid-lfm-2.5",
    name: "Liquid LFM 2.5 1.2B Instruct",
    provider: "Liquid AI",
    model: "liquid/lfm-2.5-1.2b-instruct:free",
    summary: "Compact instruction model for fast drafts and everyday prompts.",
    contextWindow: "32k",
  },
  {
    id: "arcee-trinity-mini",
    name: "Arcee: Trinity Mini",
    provider: "Arcee AI",
    model: "arcee-ai/trinity-mini:free",
    summary: "Balanced reasoning model tuned for structured technical answers.",
    contextWindow: "32k",
  },
  {
    id: "nvidia-nemotron-3-nano",
    name: "Nvidia: NeMoTron 3 Nano 30B A3B",
    provider: "NVIDIA",
    model: "nvidia/nemotron-3-nano-30b-a3b:free",
    summary: "Sparse mixture-of-experts model suited for multi-step analysis.",
    contextWindow: "128k",
  },
  {
    id: "qwen-2.5-vl-7b",
    name: "Qwen2.5 VL 7B Instruct",
    provider: "Qwen",
    model: "qwen/qwen-2.5-vl-7b-instruct:free",
    summary: "Instruction-tuned Qwen variant for code, prose, and structured output.",
    contextWindow: "32k",
  },
];

export const DEFAULT_MODEL_ID = AI_MODELS[0].model;
