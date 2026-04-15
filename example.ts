import { LLMRouter } from './src/index.js';

async function runTest() {
  console.log("Inizializzazione del Router con Caching e JSON Anti-Hallucination...");
  
  const router = new LLMRouter({ 
    model: 'llama3.2:1b'
  });

  // Prepariamo due scenari, il secondo è identico al primo per testare la cache
  const testPrompts = [
    "Scrivi l'architettura per un cluster Kubernetes",  // COMPLEX
    "Scrivi l'architettura per un cluster Kubernetes",  // COMPLEX (deve rispondere in 0ms tramite cache)
    "Formatta questa data in formato europeo: 2024-05-12" // SIMPLE
  ];

  for (let i = 0; i < testPrompts.length; i++) {
    const prompt = testPrompts[i];
    console.log(`\n-----------------------------------`);
    console.log(`[Test ${i + 1}] 📩 Prompt: "${prompt}"`);
    
    // Misuriamo il tempo per verificare l'efficacia della cache
    const startTime = performance.now();
    
    const decision = await router.classify(prompt);
    
    const endTime = performance.now();
    const duration = (endTime - startTime).toFixed(2);
    
    console.log(`⏱️ Tempo di elaborazione: ${duration} ms ${duration < 5 ? '(CACHE HIT ⚡)' : '(INFERENZA LLM 🤖)'}`);
    console.log(`🎯 Risultato Router: [${decision.route}]`);
  }
}

runTest().catch(console.error);
