import { SYSTEM_PROMPT } from './prompts.js';

/**
 * Configuration options for the LLMRouter.
 */
export interface LLMRouterOptions {
  /**
   * The host endpoint for the Ollama server.
   * @default "http://127.0.0.1:11434"
   */
  host?: string;
  /**
   * The name of the model to use for classification.
   * @default "llama3.2:1b"
   */
  model?: string;
  /**
   * Optional Context Enrichment. Intercepts the prompt and allows returning an enriched string.
   */
  enhancer?: (prompt: string) => string;
}

/**
 * The output result from the classification.
 */
export interface RouteResult {
  route: "SIMPLE" | "COMPLEX" | "UNKNOWN";
  error?: string;
}

/**
 * A fast, reliable LLM-as-a-router.
 * Uses a small local model to classify user prompts.
 * Strictly Zero Dependencies.
 */
export class LLMRouter {
  private host: string;
  public model: string;
  private enhancer?: (prompt: string) => string;
  private cache: Map<string, RouteResult>;

  constructor(options: LLMRouterOptions = {}) {
    // We expect the base host without the /api/generate path, to allow flexibility
    this.host = options.host ?? "http://127.0.0.1:11434";
    this.model = options.model ?? "llama3.2:1b";
    this.enhancer = options.enhancer;
    this.cache = new Map<string, RouteResult>();
  }

  /**
   * Explores the local Ollama instance and pulls the model if missing.
   * Keeps zero dependencies by directly hitting /api/pull.
   */
  async ensureModel(): Promise<void> {
    const pullUrl = `${this.host}/api/pull`;
    try {
      const response = await fetch(pullUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: this.model,
          stream: false // Waits until fully downloaded if not present
        }),
      });

      if (!response.ok) {
        throw new Error(`Pull HTTP error! status: ${response.status}`);
      }
      
      // Ollama returns a JSON response indicating success, we can safely ignore the rest
    } catch (error: any) {
      console.warn(`[LLMRouter] Autopull failed for model ${this.model}. It might already exist or the server is down. API Error: ${error.message}`);
    }
  }

  /**
   * Classifies a user prompt into a category.
   * 
   * @param prompt The user prompt to classify.
   * @returns A promise that resolves to a RouteResult.
   */
  async classify(prompt: string): Promise<RouteResult> {
    const generateUrl = `${this.host}/api/generate`;
    
    // Context Enrichment Step
    const enrichedPrompt = this.enhancer ? this.enhancer(prompt) : prompt;
    
    // Cache Check (Zero Latency Return)
    const cacheKey = enrichedPrompt;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const promptText = `Classify this prompt: "${enrichedPrompt}"\n\nRemember, output ONLY JSON.`;

    try {
      const response = await fetch(generateUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.model,
          prompt: promptText,
          system: SYSTEM_PROMPT,
          stream: false,
          format: "json", // Forces JSON output in Ollama
        }),
      });

      if (!response.ok) {
        throw new Error(`Generate HTTP error! status: ${response.status}`);
      }

      const data = (await response.json()) as { response: string };
      let responseText = data.response.trim();

      // Robust JSON Parsing: Strip markdown blocks if the LLM hallucinates them
      if (responseText.startsWith('```')) {
        const match = responseText.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
        if (match && match[1]) {
          responseText = match[1].trim();
        }
      }

      // Attempt to parse JSON
      let parsed;
      try {
        parsed = JSON.parse(responseText);
      } catch (e) {
        // Fallback if LLM generated invalid JSON despite instructions
        if (responseText.includes('"SIMPLE"')) return this._cacheAndReturn(cacheKey, { route: "SIMPLE" });
        if (responseText.includes('"COMPLEX"')) return this._cacheAndReturn(cacheKey, { route: "COMPLEX" });
        throw new Error("Failed to parse JSON and could not infer route.");
      }
      
      if (parsed.route === "SIMPLE" || parsed.route === "COMPLEX") {
        return this._cacheAndReturn(cacheKey, { route: parsed.route });
      } else {
        throw new Error("Invalid route value returned from LLM.");
      }

    } catch (error: any) {
      // Fallback/Safety: In case of hallucination, invalid JSON, or timeouts,
      // fail gracefully and default to 'COMPLEX'
      return this._cacheAndReturn(cacheKey, {
        route: "COMPLEX",
        error: error.message || "Unknown error occurred during classification.",
      });
    }
  }

  private _cacheAndReturn(key: string, result: RouteResult): RouteResult {
    this.cache.set(key, result);
    return result;
  }
}

