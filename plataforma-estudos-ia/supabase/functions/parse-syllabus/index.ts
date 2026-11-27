import { z } from "npm:zod@3.23.8";
import { corsHeaders } from "../_shared/cors.ts";
import { AuthError, requireAuthenticatedUser } from "../_shared/auth.ts";
import { generateValidatedJSON } from "../_shared/aiProvider.ts";

const SyllabusExtractionSchema = z.object({
  suggested_subject_title: z.string().min(2),
  suggested_description: z.string(),
  primary_language: z.string().nullable(),
  pseudocode_dialect: z.string().nullable(),
  extraction_warnings: z.array(z.string()),
  topics: z
    .array(
      z.object({
        title: z.string().min(2),
        description: z.string(),
        subtopics: z.array(z.string()),
      })
    )
    .min(1),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    await requireAuthenticatedUser(req);
    const body = await req.json();
    const { raw_text, source_filename = "texto_colado" } = body;

    if (!raw_text || typeof raw_text !== "string" || raw_text.trim().length < 15) {
      return new Response(
        JSON.stringify({ error: "Forneça um texto ou conteúdo de ementa com pelo menos 15 caracteres." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const systemPrompt = `Você é um organizador curricular acadêmico (em português brasileiro).
Sua tarefa é analisar uma ementa, plano de ensino, lista de assuntos ou trecho de material e estruturá-lo em uma disciplina com módulos (tópicos) e subtópicos claros.
Regras obrigatórias:
1. NÃO invente conteúdos que não tenham relação com o material enviado.
2. Se o texto estiver cortado, ilegível, incompleto ou genérico demais, registre explicitamente esses alertas em "extraction_warnings" para que o estudante revise antes de salvar.
3. Identifique se há linguagem de programação associada (ex.: "Python", "Java", "C17", "SQL") ou retorne null caso seja uma disciplina teórica/exatas/humanas.`;

    const userPrompt = `Analise o material abaixo (origem: ${source_filename}) e extraia a estrutura curricular em JSON:

"""
${raw_text.slice(0, 25000)}
"""

Formato JSON obrigatório:
{
  "suggested_subject_title": "Nome sugerido da disciplina",
  "suggested_description": "Breve descrição da ementa",
  "primary_language": "string ou null",
  "pseudocode_dialect": "string ou null",
  "extraction_warnings": ["Avisos sobre trechos incompletos ou ambíguos, se houver"],
  "topics": [
    {
      "title": "Nome do Módulo / Tópico",
      "description": "Resumo do que será estudado",
      "subtopics": ["Subtópico 1", "Subtópico 2"]
    }
  ]
}`;

    const { data: extraction } = await generateValidatedJSON({
      systemPrompt,
      userPrompt,
      schema: SyllabusExtractionSchema,
      temperature: 0.2,
      maxTokens: 4096,
    });

    return new Response(JSON.stringify({ extraction }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    const status = err instanceof AuthError ? 401 : 500;
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Erro interno." }),
      { status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});