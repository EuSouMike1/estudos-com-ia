import { z } from "npm:zod@3.23.8";

export interface AIGenerationOptions<T> {
  systemPrompt: string;
  userPrompt: string;
  schema: z.ZodType<T>;
  temperature?: number;
  maxTokens?: number;
}

export interface AIGenerationResult<T> {
  data: T;
  modelUsed: string;
}

function extractJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim();
  // Remove cercas markdown ```json ... ``` se o modelo incluir
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  return JSON.parse(candidate);
}

async function callLLMProvider(
  systemPrompt: string,
  userPrompt: string,
  temperature: number,
  maxTokens: number
): Promise<{ text: string; modelUsed: string }> {
  const provider = (Deno.env.get("AI_PROVIDER") || "openai").toLowerCase();
  const apiKey = Deno.env.get("AI_API_KEY");
  const model = Deno.env.get("AI_MODEL") || "gpt-4.1-mini";

  if (!apiKey) {
    throw new Error(
      "Serviço de IA não configurado no servidor (variável AI_API_KEY ausente nas secrets do Supabase)."
    );
  }

  // 1. Google Gemini API nativa
  if (provider === "gemini") {
    const geminiModel = Deno.env.get("AI_MODEL") || "gemini-2.5-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${apiKey}`;

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature,
          maxOutputTokens: maxTokens,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Falha na API Gemini (${res.status}): ${errBody.slice(0, 300)}`);
    }

    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Resposta vazia retornada pelo Gemini.");
    return { text, modelUsed: geminiModel };
  }

  // 2. Anthropic Claude API nativa
  if (provider === "anthropic") {
    const claudeModel = Deno.env.get("AI_MODEL") || "claude-sonnet-4-20250514";
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: claudeModel,
        max_tokens: maxTokens,
        temperature,
        system: `${systemPrompt}\n\nResponda EXCLUSIVAMENTE com um objeto JSON válido, sem texto fora do JSON.`,
        messages: [{ role: "user", content: userPrompt }],
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Falha na API Anthropic (${res.status}): ${errBody.slice(0, 300)}`);
    }

    const json = await res.json();
    const text = json?.content?.[0]?.text;
    if (!text) throw new Error("Resposta vazia retornada pela Anthropic.");
    return { text, modelUsed: claudeModel };
  }

  // 3. OpenAI ou provedor compatível (OpenRouter, Groq, Together, Ollama, etc.)
  const baseUrl = (Deno.env.get("AI_BASE_URL") || "https://api.openai.com/v1").replace(/\/$/, "");
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature,
      max_tokens: maxTokens,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Falha no provedor de IA (${res.status}): ${errBody.slice(0, 300)}`);
  }

  const json = await res.json();
  const text = json?.choices?.[0]?.message?.content;
  if (!text) throw new Error("Resposta vazia retornada pelo modelo de IA.");
  return { text, modelUsed: model };
}

export async function generateValidatedJSON<T>(
  options: AIGenerationOptions<T>
): Promise<AIGenerationResult<T>> {
  const temperature = options.temperature ?? 0.3;
  const maxTokens = options.maxTokens ?? 4096;

  let currentUserPrompt = options.userPrompt;
  let lastError = "";

  // Até 3 tentativas (1 inicial + 2 autocorreções guiadas pelo Zod)
  for (let attempt = 1; attempt <= 3; attempt++) {
    const { text, modelUsed } = await callLLMProvider(
      options.systemPrompt,
      currentUserPrompt,
      temperature,
      maxTokens
    );

    try {
      const parsed = extractJsonObject(text);
      const validated = options.schema.parse(parsed);
      return { data: validated, modelUsed };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      currentUserPrompt = `${options.userPrompt}

[CORREÇÃO OBRIGATÓRIA — TENTATIVA ${attempt + 1}]
A resposta anterior falhou na validação estrita de esquema JSON com o seguinte erro:
${lastError}

Corrija exatamente os campos inválidos ou ausentes e retorne APENAS o objeto JSON completo válido.`;
    }
  }

  throw new Error(
    `A IA não gerou uma estrutura válida após 3 tentativas. Detalhe técnico: ${lastError}`
  );
}