import { z } from "npm:zod@3.23.8";
import { corsHeaders } from "../_shared/cors.ts";
import { AuthError, requireAuthenticatedUser } from "../_shared/auth.ts";
import { generateValidatedJSON } from "../_shared/aiProvider.ts";

const OpenGradingSchema = z.object({
  is_correct: z.boolean(),
  score_fraction: z.number().min(0).max(1),
  diagnosed_error_competencies: z.array(z.string()),
  feedback_markdown: z.string().min(20),
  why_incorrect_or_improvable: z.string(),
  correct_reasoning_guide: z.string().min(15),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { supabase } = await requireAuthenticatedUser(req);
    const body = await req.json();

    const { question_id, user_answer_text, compiler_result = null } = body;

    if (!question_id || typeof user_answer_text !== "string") {
      return new Response(
        JSON.stringify({ error: "question_id e user_answer_text são obrigatórios." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: question, error: qErr } = await supabase
      .from("questions")
      .select("*")
      .eq("id", question_id)
      .single();

    if (qErr || !question) {
      return new Response(JSON.stringify({ error: "Questão não encontrada." }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const systemPrompt = `Você é um corretor pedagógico rigoroso e justo (em português brasileiro).
Regras obrigatórias de correção:
1. NÃO penalize uma solução válida apenas porque o estudante usou nomes de variáveis diferentes, laço 'while' em vez de 'for', ou uma abordagem equivalente diferente do gabarito.
2. Se houver resultado real do compilador/casos de teste anexado, respeite-o como fato verificável (não afirme que compilou se o compilador acusou erro).
3. Atribua score_fraction entre 0.0 (totalmente incorreto) e 1.0 (totalmente correto), permitindo crédito parcial justo (ex.: 0.5 ou 0.75) quando a lógica principal está certa mas há um detalhe falho.
4. Se score_fraction < 0.85, liste em "diagnosed_error_competencies" apenas os slugs dentre [${question.competency_slugs.join(", ")}] que explicam o erro cometido.`;

    const userPrompt = `Avalie a resposta do estudante:

- Formato da questão: ${question.format}
- Enunciado: ${question.prompt_markdown}
- Código base da questão (se houver): ${question.code_snippet ?? "Nenhum"}
- Competências avaliadas: ${question.competency_slugs.join(", ")}
- Rubrica e gabarito de referência: ${JSON.stringify(question.grading_rubric)}
- Resultado verificável do compilador C17 (se executado): ${
      compiler_result ? JSON.stringify(compiler_result) : "Não aplicável / não executado"
    }

Resposta enviada pelo estudante:
"""
${user_answer_text}
"""

Retorne JSON no formato:
{
  "is_correct": true ou false (considere true se score_fraction >= 0.85),
  "score_fraction": 0.0 a 1.0,
  "diagnosed_error_competencies": ["slug-da-competencia-com-erro"],
  "feedback_markdown": "Análise clara do que o estudante acertou e onde errou",
  "why_incorrect_or_improvable": "Motivo técnico do erro ou pontos de melhoria",
  "correct_reasoning_guide": "Como raciocinar corretamente para resolver este problema"
}`;

    const { data: grading } = await generateValidatedJSON({
      systemPrompt,
      userPrompt,
      schema: OpenGradingSchema,
      temperature: 0.15,
      maxTokens: 2048,
    });

    return new Response(JSON.stringify({ grading }), {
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