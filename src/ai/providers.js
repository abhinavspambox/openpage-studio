// Free AI back-ends. Every provider exposes the same two functions:
//   chat(cfg, messages, {json}) → string
//   listModels(cfg)             → string[]
// Keys are stored only in this browser's localStorage and sent only to the provider.

export const PROVIDERS = {
  offline: {
    label: 'Basic (offline, no AI)',
    help: 'Rule-based suggestions that run instantly with no model and no network. Good for getting started.',
    fields: [],
  },
  webllm: {
    label: 'In-browser model (WebLLM)',
    help: 'Runs a small open model entirely in your browser via WebGPU. First use downloads the model (~0.7–2 GB) once; after that it works offline. Needs a recent Chrome/Edge.',
    fields: [{ key: 'model', label: 'Model', placeholder: 'Llama-3.2-1B-Instruct-q4f16_1-MLC' }],
  },
  ollama: {
    label: 'Ollama (local)',
    help: 'Free models on your own computer. Install from ollama.com, run "ollama pull llama3.2", and allow this site: OLLAMA_ORIGINS="*" ollama serve',
    fields: [
      { key: 'baseUrl', label: 'Server URL', placeholder: 'http://localhost:11434' },
      { key: 'model', label: 'Model', placeholder: 'llama3.2' },
    ],
  },
  gemini: {
    label: 'Google Gemini (free tier key)',
    help: 'Create a free API key at aistudio.google.com (no card needed in supported countries). Free-tier limits apply and Google may use free-tier prompts to improve its products.',
    fields: [
      { key: 'apiKey', label: 'API key', type: 'password', placeholder: 'AIza…' },
      { key: 'model', label: 'Model', placeholder: 'gemini-flash-latest' },
    ],
  },
  openrouter: {
    label: 'OpenRouter (free models)',
    help: 'Create a free key at openrouter.ai. Use "openrouter/free" to auto-pick a free model, or click "List models" for specific ":free" models. Free models are rate limited.',
    fields: [
      { key: 'apiKey', label: 'API key', type: 'password', placeholder: 'sk-or-…' },
      { key: 'model', label: 'Model', placeholder: 'openrouter/free' },
    ],
  },
  openai: {
    label: 'Other OpenAI-compatible (LM Studio, llama.cpp, …)',
    help: 'Any server that speaks the OpenAI chat API: LM Studio (http://localhost:1234/v1), llama.cpp server, LocalAI, or a free-tier cloud endpoint.',
    fields: [
      { key: 'baseUrl', label: 'Base URL', placeholder: 'http://localhost:1234/v1' },
      { key: 'apiKey', label: 'API key (if needed)', type: 'password', placeholder: '' },
      { key: 'model', label: 'Model', placeholder: '' },
    ],
  },
};

async function asJson(res) {
  const txt = await res.text();
  let data;
  try { data = JSON.parse(txt); } catch { data = null; }
  if (!res.ok) {
    const msg = data?.error?.message || data?.error || data?.message || txt.slice(0, 200) || res.statusText;
    const hint = res.status === 429 ? ' (rate limited — wait a minute or pick another free model)' : res.status === 401 || res.status === 403 ? ' (check your API key)' : '';
    throw new Error(`${res.status}: ${typeof msg === 'string' ? msg : JSON.stringify(msg)}${hint}`);
  }
  return data;
}

function netError(e, where) {
  if (e.name === 'AbortError') throw e;
  if (e instanceof TypeError) {
    throw new Error(`Could not reach ${where}. ${where.includes('localhost') || where.includes('127.0.0.1') ? 'Is the server running, and does it allow this origin (CORS)? For Ollama: OLLAMA_ORIGINS="*" ollama serve' : 'Check your connection.'}`);
  }
  throw e;
}

/* ------------------------------------------------------------- WebLLM */
let webllmEngine = null;
let webllmModel = null;
async function webllm() {
  // Loaded on demand from a free CDN so the builder itself stays dependency-free.
  return import(/* @vite-ignore */ 'https://esm.run/@mlc-ai/web-llm');
}

const impl = {
  async ollama(cfg, messages, { json, signal }) {
    const base = (cfg.baseUrl || 'http://localhost:11434').replace(/\/+$/, '');
    const res = await fetch(`${base}/api/chat`, {
      method: 'POST', signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: cfg.model || 'llama3.2', messages, stream: false, ...(json ? { format: 'json' } : {}), options: { temperature: 0.7 } }),
    }).catch((e) => netError(e, base));
    const data = await asJson(res);
    return data?.message?.content || '';
  },

  async gemini(cfg, messages, { json, signal }) {
    if (!cfg.apiKey) throw new Error('Add your free Gemini API key first (aistudio.google.com).');
    const model = (cfg.model || 'gemini-flash-latest').replace(/^models\//, '');
    const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
    const contents = messages.filter((m) => m.role !== 'system').map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST', signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cfg.apiKey },
      body: JSON.stringify({
        ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
        contents,
        generationConfig: { temperature: 0.7, ...(json ? { responseMimeType: 'application/json' } : {}) },
      }),
    }).catch((e) => netError(e, 'Google Gemini'));
    const data = await asJson(res);
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const text = parts.filter((p) => !p.thought).map((p) => p.text || '').join('');
    if (!text) throw new Error(`Gemini returned no text${data?.promptFeedback?.blockReason ? ` (${data.promptFeedback.blockReason})` : ''}.`);
    return text;
  },

  async openrouter(cfg, messages, opts) {
    if (!cfg.apiKey) throw new Error('Add your free OpenRouter API key first (openrouter.ai/keys).');
    return impl.openai({ ...cfg, baseUrl: 'https://openrouter.ai/api/v1', model: cfg.model || 'openrouter/free' }, messages, opts, {
      'HTTP-Referer': typeof location !== 'undefined' ? location.origin : '',
      'X-Title': 'OpenPage Studio',
    });
  },

  async openai(cfg, messages, { json, signal }, extraHeaders = {}) {
    const base = (cfg.baseUrl || '').replace(/\/+$/, '');
    if (!base) throw new Error('Set the base URL of your OpenAI-compatible server.');
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST', signal,
      headers: { 'Content-Type': 'application/json', ...(cfg.apiKey ? { Authorization: `Bearer ${cfg.apiKey}` } : {}), ...extraHeaders },
      body: JSON.stringify({ model: cfg.model, messages, temperature: 0.7, ...(json && !base.includes('openrouter') ? { response_format: { type: 'json_object' } } : {}) }),
    }).catch((e) => netError(e, base));
    const data = await asJson(res);
    return data?.choices?.[0]?.message?.content || '';
  },

  async webllm(cfg, messages, { json, onProgress }) {
    if (typeof navigator === 'undefined' || !navigator.gpu) throw new Error('This browser has no WebGPU. Try a recent Chrome or Edge on desktop, or pick another provider.');
    const model = cfg.model || 'Llama-3.2-1B-Instruct-q4f16_1-MLC';
    if (!webllmEngine || webllmModel !== model) {
      const lib = await webllm().catch(() => { throw new Error('Could not download WebLLM from the CDN.'); });
      webllmEngine = await lib.CreateMLCEngine(model, { initProgressCallback: (p) => onProgress?.(p.text || '') });
      webllmModel = model;
    }
    const r = await webllmEngine.chat.completions.create({ messages, temperature: 0.7, ...(json ? { response_format: { type: 'json_object' } } : {}) });
    return r.choices?.[0]?.message?.content || '';
  },
};

export async function chat(provider, cfg, messages, opts = {}) {
  const fn = impl[provider];
  if (!fn) throw new Error(`Provider "${provider}" cannot chat.`);
  return fn(cfg || {}, messages, opts);
}

export async function listModels(provider, cfg = {}) {
  switch (provider) {
    case 'ollama': {
      const base = (cfg.baseUrl || 'http://localhost:11434').replace(/\/+$/, '');
      const data = await asJson(await fetch(`${base}/api/tags`).catch((e) => netError(e, base)));
      return (data.models || []).map((m) => m.name);
    }
    case 'gemini': {
      if (!cfg.apiKey) throw new Error('Add your API key first.');
      const data = await asJson(await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': cfg.apiKey } }).catch((e) => netError(e, 'Google Gemini')));
      return (data.models || []).filter((m) => (m.supportedGenerationMethods || []).includes('generateContent')).map((m) => m.name.replace(/^models\//, ''));
    }
    case 'openrouter': {
      const data = await asJson(await fetch('https://openrouter.ai/api/v1/models').catch((e) => netError(e, 'OpenRouter')));
      const free = (data.data || []).filter((m) => m.id.endsWith(':free') || (m.pricing && Number(m.pricing.prompt) === 0 && Number(m.pricing.completion) === 0)).map((m) => m.id);
      return ['openrouter/free', ...free.filter((id) => id !== 'openrouter/free')];
    }
    case 'openai': {
      const base = (cfg.baseUrl || '').replace(/\/+$/, '');
      const data = await asJson(await fetch(`${base}/models`, { headers: cfg.apiKey ? { Authorization: `Bearer ${cfg.apiKey}` } : {} }).catch((e) => netError(e, base)));
      return (data.data || []).map((m) => m.id);
    }
    case 'webllm': {
      const lib = await webllm();
      return lib.prebuiltAppConfig.model_list.map((m) => m.model_id).filter((id) => /Instruct|chat/i.test(id));
    }
    default:
      return [];
  }
}
