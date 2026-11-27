import { z } from "npm:zod@3.23.8";
import { corsHeaders } from "../_shared/cors.ts";
import { AuthError, requireAuthenticatedUser } from "../_shared/auth.ts";
import { generateValidatedJSON } from "../_shared/aiProvider.ts";

const StudyMaterialSchema = z.object({
  topic_title: z.string(),
  personalization_note: z.string(),
  sections: z.object({
    apresentacao: z.string().min(40),
    objetivos_aprendizagem: z.array(z.string()).min(2),
    pre_requisitos: z.array(z.string()),
    explicacao_conceitual: z.string().min(80),
    explicacao_aprofundada: z.string().min(120),
    funcionamento_detalhado: z.string().min(80),
    exemplos_praticos: z
      .array(
        z.object({
          title: z.string().min(3),
          problem_logic: z.string().min(20),
          portugol_code: z.string().nullable(),
          c17_code: z.string().nullable(),
          step_by_step_trace: z.array(
            z.object({
              step: z.number().int().positive(),
              explanation: z.string().min(10),
              variables_state: z.record(z.string(), z.string()).optional(),
            })
          ),
        })
      )
      .min(1),
    comparacoes_conceitos: z
      .array(
        z.object({
          concept_a: z.string(),
          concept_b: z.string(),
          key_differences: z.string(),
          when_to_use: z.string(),
        })
      )
      .default([]),
    tabelas_verdade: z
      .array(
        z.object({
          title: z.string(),
          headers: z.array(z.string()).min(2),
          rows: z.array(z.array(z.string())).min(2),
        })
      )
      .default([]),
    erros_frequentes: z
      .array(
        z.object({
          mistake: z.string(),
          why_it_happens: z.string(),
          how_to_fix: z.string(),
        })
      )
      .min(2),
    pegadinhas_provas: z.array(z.string()).min(2),
    resumo_essencial: z.array(z.string()).min(3),
    questoes_verificacao: z
      .array(
        z.object({
          question: z.string(),
          expected_reasoning: z.string(),
        })
      )
      .min(2),
  }),
  references_used: z.array(z.string()).min(1),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { supabase, user } = await requireAuthenticatedUser(req);
    const body = await req.json();

    const {
      topic_id,
      subtopic_id = null,
      study_mode = "completo",
      custom_doubt = "",
    } = body;

    if (!topic_id) {
      return new Response(JSON.stringify({ error: "topic_id é obrigatório." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 1. Busca dados do tópico, disciplina e subtópicos
    const { data: topic, error: topicErr } = await supabase
      .from("topics")
      .select("*, subjects(*), subtopics(*)")
      .eq("id", topic_id)
      .single();

    if (topicErr || !topic) {
      return new Response(JSON.stringify({ error: "Tópico não encontrado." }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 2. Consulta memória de aprendizagem real do estudante neste tópico
    const { data: masteryRows } = await supabase
      .from("mastery_estimates")
      .select("competency_slug, level, accuracy_rate, sample_size")
      .eq("user_id", user.id)
      .eq("topic_id", topic_id);

    const { data: competencies } = await supabase
      .from("competencies")
      .select("slug, name, description")
      .eq("topic_id", topic_id);

    const weakCompetencies = (masteryRows ?? [])
      .filter(
        (m) =>
          m.competency_slug &&
          (m.level === "conhecimento_insuficiente" || m.level === "em_desenvolvimento")
      )
      .map((m) => {
        const meta = competencies?.find((c) => c.slug === m.competency_slug);
        return `${meta?.name ?? m.competency_slug} (acerto: ${m.accuracy_rate}%, amostra: ${m.sample_size})`;
      });

    const isProgramming = Boolean(topic.subjects?.primary_language);
    const selectedSubtopic = subtopic_id
      ? topic.subtopics?.find((s: { id: string }) => s.id === subtopic_id)?.title
      : null;

    const systemPrompt = `Você é um professor universitário especialista e rigoroso, escrevendo em português brasileiro.
Regras obrigatórias:
1. Profundidade real: explique NÃO APENAS o "como", mas o "porquê" técnico e conceitual. Evite definições rasas.
2. ${
      isProgramming
        ? `Disciplina de programação (${topic.subjects.primary_language} + ${topic.subjects.pseudocode_dialect}):
   - Sempre que pedagógico, apresente exemplos em 3 etapas separadas: (a) Lógica do problema, (b) Pseudocódigo compatível com Portugol Studio (programa { funcao inicio() { ... } }), (c) Código compilável padrão C17 (com #include <stdio.h> e int main(void)).
   - NUNCA misture sintaxe de Portugol com sintaxe de C.
   - Não invente funções inexistentes na biblioteca padrão C17 ou no Portugol Studio.`
        : "Adapte os exemplos ao domínio acadêmico da disciplina com rigor técnico."
    }
3. Nunca invente referências bibliográficas. Cite apenas obras reais e consolidadas.
4. Retorne EXCLUSIVAMENTE um JSON válido obedecendo exatamente às chaves solicitadas.`;

    const userPrompt = `Gere um material de estudo completo em JSON.

- Disciplina: ${topic.subjects?.title}
- Tópico: ${topic.code ? `${topic.code} — ` : ""}${topic.title}
- Descrição do tópico: ${topic.description ?? ""}
- Subtópico específico focado: ${selectedSubtopic ?? "Todos os subtópicos do módulo"}
- Subtópicos do módulo: ${(topic.subtopics ?? []).map((s: { title: string }) => s.title).join("; ")}
- Modo de estudo escolhido: ${study_mode} (opções: completo, revisao_resumida, aprofundada, pontos_fracos, subtopico, comparacao, exemplos_comentados, revisao_prova, explicacao_alternativa)
- Dúvida ou pedido adicional do estudante: ${custom_doubt || "Nenhum"}
- Dificuldades reais identificadas no diagnóstico do estudante: ${
      weakCompetencies.length > 0
        ? weakCompetencies.join(" | ")
        : "Nenhuma dificuldade registrada ainda (ensine desde os fundamentos com clareza)."
    }

Formato JSON obrigatório:
{
  "topic_title": "string",
  "personalization_note": "string explicando como o material foi adaptado ao histórico ou modo escolhido",
  "sections": {
    "apresentacao": "string",
    "objetivos_aprendizagem": ["string"],
    "pre_requisitos": ["string"],
    "explicacao_conceitual": "string (markdown rico)",
    "explicacao_aprofundada": "string (markdown rico explicando o porquê interno)",
    "funcionamento_detalhado": "string (markdown rico)",
    "exemplos_praticos": [
      {
        "title": "string",
        "problem_logic": "string",
        "portugol_code": "string ou null",
        "c17_code": "string ou null",
        "step_by_step_trace": [
          { "step": 1, "explanation": "string", "variables_state": { "var": "valor" } }
        ]
      }
    ],
    "comparacoes_conceitos": [
      { "concept_a": "string", "concept_b": "string", "key_differences": "string", "when_to_use": "string" }
    ],
    "tabelas_verdade": [
      { "title": "string", "headers": ["A", "B", "A && B"], "rows": [["V", "V", "V"]] }
    ],
    "erros_frequentes": [
      { "mistake": "string", "why_it_happens": "string", "how_to_fix": "string" }
    ],
    "pegadinhas_provas": ["string"],
    "resumo_essencial": ["string"],
    "questoes_verificacao": [
      { "question": "string", "expected_reasoning": "string" }
    ]
  },
  "references_used": ["string"]
}`;

    const { data: material, modelUsed } = await generateValidatedJSON({
      systemPrompt,
      userPrompt,
      schema: StudyMaterialSchema,
      temperature: study_mode === "explicacao_alternativa" ? 0.45 : 0.25,
      maxTokens: 6000,
    });

    const targetedSlugs = (masteryRows ?? [])
      .filter(
        (m) =>
          m.competency_slug &&
          (m.level === "conhecimento_insuficiente" || m.level === "em_desenvolvimento")
      )
      .map((m) => m.competency_slug as string);

    const { data: savedMaterial, error: saveErr } = await supabase
      .from("study_materials")
      .insert({
        user_id: user.id,
        subject_id: topic.subject_id,
        topic_id,
        subtopic_id,
        study_mode,
        targeted_competencies: targetedSlugs,
        structured_content: material,
        model_used: modelUsed,
      })
      .select("*")
      .single();

    if (saveErr) {
      throw new Error(`Erro ao salvar material no banco: ${saveErr.message}`);
    }

    return new Response(JSON.stringify({ material: savedMaterial }), {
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