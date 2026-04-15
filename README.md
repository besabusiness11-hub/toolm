# 🚀 local-llm-router

![Zero Dependencies](https://img.shields.io/badge/dependencies-0-success?style=for-the-badge)
![TypeScript](https://img.shields.io/badge/TypeScript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)

A lightweight, blazing-fast, **Zero-Dependency** LLM router for your local machine.

---

## 🤔 The "Why?"

Are you heavily relying on premium cloud APIs (like GPT-4o or Claude 3.5 Sonnet) for your application?
**You are probably burning expensive tokens on trivial tasks.** 

Not every user request requires a massive trillion-parameter model to process. Simple queries like *"Format this date to European format"* or *"Fix my typographic errors"* can easily be handled by tiny, free, on-device networks.

`local-llm-router` solves this problem. It acts as an **intelligent traffic controller**, sending prompts to a local 1B parameter model locally (via Ollama) to decide the category of the request:
- 🟢 **`SIMPLE`**: Can be routed to a fast, cheap (or free) model.
- 🔴 **`COMPLEX`**: Actually requires your premium API.

## 🏗️ Architecture

This package is designed as an ultra-lightweight **"Smart Wire"**.
- **Completely Model-Agnostic**: Point it at `llama3.2:1b`, `phi3`, or your custom future network. We don't care. If your endpoint complies with Ollama generation schemas, it just works.
- **Strictly Zero Dependencies**: No bloated SDKs or giant node_modules. Everything operates through native Node.js `fetch()`. The resulting package weight is virtually nonexistent.

## ⚙️ Prerequisites

Since `local-llm-router` acts as a smart wire, you must have the engine running on your machine:
1. **[Install Ollama](https://ollama.com/)** on your system.
2. Start the daemon (usually runs on `http://127.0.0.1:11434`).
3. Ensure you have a small classification model downloaded. For our recommended defaults, run this in your terminal:
   ```bash
   ollama pull llama3.2:1b
   ```

## ⚡ Quick Start

### Installation

```bash
npm install github:YOUR_GITHUB_USERNAME/local-llm-router
```

### Basic Usage

```typescript
import { LLMRouter } from 'local-llm-router';

// 1. Initialize the router targeting your local Ollama instance
const router = new LLMRouter({ 
  model: 'llama3.2:1b' // Default
});

async function main() {
  // 2. Classify your user's request
  const prompt = "Format this date to European standard: 2024-05-12";
  const decision = await router.classify(prompt);

  console.log(decision.route); 
  // Output: "SIMPLE"

  if (decision.route === "SIMPLE") {
    // -> Send to free local LLM
  } else {
    // -> Send to OpenAI / Anthropic
  }
}

main();
```

## ✨ Killer Features

### 🔌 Context Enrichment (Middleware)
Want to give the tiny 1B model more context without burning latency or calling another LLM? Use the built-in `enhancer` to intercept and enrich the prompt instantly.

```typescript
const router = new LLMRouter({
  model: 'llama3.2:1b',
  enhancer: (prompt) => {
    if (prompt.includes('bug')) {
      // Inject system context to guide the local classifier
      return `[SYSTEM: Web App Frontend Environment] User request: ${prompt}`;
    }
    return prompt;
  }
});
```

### 🏎️ Zero-Latency In-Memory Caching
Why classify the same architectural question twice? `local-llm-router` has a native in-memory caching system.
- First Call: `~760.24 ms` (LLM Inference 🤖)
- Identical Subsequent Call: **`~0.02 ms`** (Cache Hit ⚡)

### 🛡️ Robust "Anti-Hallucination" JSON Parsing
Small 1B models have a habit of spontaneously wrapping their API JSON responses inside markdown blocks (e.g., \`\`\`json). `local-llm-router` comes equipped with an aggressive regular expression parser that automatically strips formatting hallucination, ensuring your typescript engine always receives a clean routing object.

## 📄 License

This library is openly licensed under the [MIT License](LICENSE). Build great things.
