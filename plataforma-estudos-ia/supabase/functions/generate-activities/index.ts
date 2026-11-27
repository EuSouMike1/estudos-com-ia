import { z } from "npm:zod@3.23.8";
import { corsHeaders } from "../_shared/cors.ts";
import { AuthError, requireAuthenticatedUser } from "../_shared/auth.ts";
import { generateValidatedJSON } from "../_shared/aiProvider.ts";

const QuestionSchema = z.object({
  format: z.enum([
    "multipla_escolha",
    "verdadeiro_falso",
    "associacao_conceitos",
    "completar_lacunas",
    "interpretar_codigo",
    "identificar_saida",
    "encontrar_erro",
    "corrigir_algoritmo",
    "ordenar_etapas",
    "escrever_pseudocodigo",
    "converter_portugol_para_c",
    "converter_c_para_portugol",
    "resolver_problema_c",
    "discursiva",
    "construir_tabela_verdade",
    "preencher_vetor_matriz",
    "simulado_integrado",
  ]),
  difficulty: z.enum(["facil", "intermediario", "dificil", "avancado"]),
  primary_topic_id: z.string().uuid(),
  related_topic_ids: z.array(z.string().uuid()).default([]),
  competency_slugs: z.array(z.string()).min(1),
  prompt_markdown: z.string().min(15),
  code_snippet: z.string().nullable(),
  code_language: z.enum(["c17", "portugol"]).nullable(),
  structured_payload: z.object({
    options: z
      .array(
        z.object({
          id: z.string(),
          text: z.string(),
          is_correct: z.boolean(),
          distractor_competency_slug: z.string().nullable().optional(),
          why_incorrect: z.string().nullable().optional(),
        })
      )
      .optional(),
    test_cases: z
      .array(
        z.object({
          input: z.string(),
          expected_output: z.string(),
          description: z.string(),
          is_edge_case: z.boolean().default(false),
        })
      )
      .optional(),
    starter_code: z.string().nullable().optional(),
  }),
  grading_rubric: z.object({
    correct_answer_summary: z.string().min(2),
    detailed_explanation: z.string().min(20),
    step_by_step_reasoning: z.string().min(15),
    accepted_variations: z.array(z.string()).default([]),
    review_subtopic_hint: z.string(),
  }),
});

const BatchQuestionsSchema = z.object({
  questions: z.array(QuestionSchema).min(1),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { supabase, user } = await requireAuthenticatedUser(req);
    const body = await req.json();

    const {
      subject_id,
      topic_ids = [],
      subtopic_titles = [],
      question_count = 6,
      difficulty = "intermediario",
      formats = ["multipla_escolha", "interpretar_codigo", "identificar_saida", "encontrar_erro"],
      session_type = "atividade", // 'diagnostico_completo' | 'diagnostico_topico' | 'atividade' | 'revisao_integrada' | 'simulado'
      session_title = "Atividade Personalizada",
      focus_weak_points = false,
      time_limit_seconds = null,
    } = body;

    if (!subject_id) {
      return new Response(JSON.stringify({ error: "subject_id é obrigatório." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const safeCount = Math.min(Math.max(Number(question_count) || 5, 1), 20);

    // 1. Busca tópicos elegíveis da disciplina
    let topicsQuery = supabase
      .from("topics")
      .select("id, code, title, description")
      .eq("subject_id", subject_id)
      .order("order_index", { ascending: true });

    if (Array.isArray(topic_ids) && topic_ids.length > 0) {
      topicsQuery = topicsQuery.in("id", topic_ids);
    }

    const { data: topics, error: topicsErr } = await topicsQuery;
    if (topicsErr || !topics || topics.length === 0) {
      return new Response(JSON.stringify({ error: "Nenhum tópico encontrado para gerar questões." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const targetTopicIds = topics.map((t) => t.id);

    // 2. Busca competências mapeadas desses tópicos
    const { data: competencies } = await supabase
      .from("competencies")
      .select("topic_id, slug, name, description")
      .in("topic_id", targetTopicIds);

    // 3. Se focar em pontos fracos, consulta mastery_estimates
    let weakSlugs: string[] = [];
    if (focus_weak_points) {
      const { data: mastery } = await supabase
        .from("mastery_estimates")
        .select("competency_slug, level")
        .eq("user_id", user.id)
        .eq("subject_id", subject_id)
        .in("level", ["conhecimento_insuficiente", "em_desenvolvimento"]);

      weakSlugs = (mastery ?? [])
        .map((m) => m.competency_slug)
        .filter((s): s is string => Boolean(s));
    }

    const isIntegrated = session_type === "revisao_integrada" || session_type === "simulado";

    const systemPrompt = `Você é um elaborador especialista de avaliações universitárias de programação e algoritmos (em português brasileiro).
Regras pedagógicas e técnicas invioláveis:
1. Qualidade das questões:
   - NÃO crie apenas variações triviais mudando números. Varie contextos, estruturas de código e habilidades cognitivas (interpretação, rastreamento de variáveis, identificação de bugs, síntese).
   - Em questões de 'multipla_escolha' ou 'verdadeiro_falso', deve haver EXATAMENTE UMA alternativa com "is_correct": true.
   - Cada alternativa incorreta ("is_correct": false) deve representar um erro conceitual real (ex.: confundir índice 0 com 1, esquecer '&' no scanf, divisão inteira 5/2 = 2, falta de 'break' no switch) e preencher "distractor_competency_slug" com o slug da competência correspondente + "why_incorrect" explicando o erro.
2. Sintaxe estrita:
   - Códigos em C devem seguir o padrão C17 (#include <stdio.h>, int main(void)), compiláveis e sem erros acidentais (exceto em questões do tipo 'encontrar_erro' ou 'corrigir_algoritmo').
   - Códigos em Portugol devem seguir o padrão Portugol Studio (programa { funcao inicio() { ... } }) e nunca misturar comandos de C.
3. Use APENAS os UUIDs de tópicos e slugs de competências fornecidos na lista abaixo.`;

    const userPrompt = `Gere exatamente ${safeCount} questões variadas em JSON.

- Tipo de sessão: ${session_type}
- Modo integrado (combinar 2 ou mais tópicos na mesma questão quando possível): ${isIntegrated ? "SIM — misture conceitos e preencha related_topic_ids" : "Foco nos tópicos selecionados"}
- Dificuldade alvo: ${difficulty} (se 'mista', varie entre facil, intermediario, dificil e avancado)
- Formatos permitidos: ${formats.join(", ")}
- Subtópicos específicos pedidos: ${subtopic_titles.length > 0 ? subtopic_titles.join("; ") : "Cobertura equilibrada"}
- Competências com dificuldade identificada para priorizar: ${weakSlugs.length > 0 ? weakSlugs.join(", ") : "Nenhuma específica"}

Tópicos disponíveis (use estes UUIDs exatos em primary_topic_id e related_topic_ids):
${topics.map((t) => `- ${t.id} | ${t.code ?? ""} ${t.title}: ${t.description ?? ""}`).join("\n")}

Competências disponíveis (use estes slugs exatos em competency_slugs e distractor_competency_slug):
${(competencies ?? []).map((c) => `- ${c.slug} (tópico ${c.topic_id}): ${c.name} — ${c.description}`).join("\n")}

Retorne JSON no formato:
{
  "questions": [
    {
      "format": "um dos formatos permitidos",
      "difficulty": "facil | intermediario | dificil | avancado",
      "primary_topic_id": "uuid-do-topico",
      "related_topic_ids": ["uuid-opcional"],
      "competency_slugs": ["slug-valido"],
      "prompt_markdown": "Enunciado claro e completo",
      "code_snippet": "código se aplicável ou null",
      "code_language": "c17 | portugol | null",
      "structured_payload": {
        "options": [
          {
            "id": "A",
            "text": "Texto da alternativa",
            "is_correct": true,
            "distractor_competency_slug": null,
            "why_incorrect": null
          }
        ],
        "test_cases": [
          {
            "input": "entrada stdin",
            "expected_output": "saída exata esperada",
            "description": "Caso padrão",
            "is_edge_case": false
          }
        ],
        "starter_code": "código inicial opcional para resolver_problema_c ou corrigir_algoritmo"
      },
      "grading_rubric": {
        "correct_answer_summary": "Resumo objetivo da resposta correta",
        "detailed_explanation": "Explicação pedagógica profunda do porquê",
        "step_by_step_reasoning": "Passo a passo de resolução",
        "accepted_variations": ["Outras abordagens válidas"],
        "review_subtopic_hint": "Qual subtópico revisar caso erre"
      }
    }
  ]
}`;

    const { data: generated } = await generateValidatedJSON({
      systemPrompt,
      userPrompt,
      schema: BatchQuestionsSchema,
      temperature: 0.35,
      maxTokens: 7500,
    });

    // Persiste questões geradas no banco
    const rowsToInsert = generated.questions.map((q) => ({
      user_id: user.id,
      is_system: false,
      subject_id,
      primary_topic_id: q.primary_topic_id,
      related_topic_ids: q.related_topic_ids,
      competency_slugs: q.competency_slugs,
      format: q.format,
      difficulty: q.difficulty,
      prompt_markdown: q.prompt_markdown,
      code_snippet: q.code_snippet,
      code_language: q.code_language,
      structured_payload: q.structured_payload,
      grading_rubric: q.grading_rubric,
    }));

    const { data: insertedQuestions, error: insertQErr } = await supabase
      .from("questions")
      .insert(rowsToInsert)
      .select("*");

    if (insertQErr || !insertedQuestions) {
      throw new Error(`Falha ao salvar questões: ${insertQErr?.message}`);
    }

    // Cria sessão de avaliação persistida no banco (permite retomar se interromper)
    const { data: session, error: sessionErr } = await supabase
      .from("assessment_sessions")
      .insert({
        user_id: user.id,
        subject_id,
        session_type,
        title: session_title,
        config: {
          topic_ids: targetTopicIds,
          difficulty,
          formats,
          focus_weak_points,
          time_limit_seconds,
        },
        question_ids: insertedQuestions.map((q) => q.id),
        status: "em_andamento",
      })
      .select("*")
      .single();

    if (sessionErr || !session) {
      throw new Error(`Falha ao criar sessão de avaliação: ${sessionErr?.message}`);
    }

    return new Response(
      JSON.stringify({
        session,
        questions: insertedQuestions,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    const status = err instanceof AuthError ? 401 : 500;
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Erro interno." }),
      { status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});