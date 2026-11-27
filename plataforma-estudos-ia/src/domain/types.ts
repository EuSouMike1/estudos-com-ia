export type MasteryLevel =
  | "nao_avaliado"
  | "conhecimento_insuficiente"
  | "em_desenvolvimento"
  | "bom_dominio"
  | "dominio_consistente";

export type ConfidenceLevel = "sem_dados" | "baixa" | "moderada" | "alta";

export type DifficultyLevel = "facil" | "intermediario" | "dificil" | "avancado";

export type QuestionFormat =
  | "multipla_escolha"
  | "verdadeiro_falso"
  | "associacao_conceitos"
  | "completar_lacunas"
  | "interpretar_codigo"
  | "identificar_saida"
  | "encontrar_erro"
  | "corrigir_algoritmo"
  | "ordenar_etapas"
  | "escrever_pseudocodigo"
  | "converter_portugol_para_c"
  | "converter_c_para_portugol"
  | "resolver_problema_c"
  | "discursiva"
  | "construir_tabela_verdade"
  | "preencher_vetor_matriz"
  | "simulado_integrado";

export type StudyMode =
  | "completo"
  | "revisao_resumida"
  | "aprofundada"
  | "pontos_fracos"
  | "subtopico"
  | "comparacao"
  | "exemplos_comentados"
  | "revisao_prova"
  | "explicacao_alternativa";

export type SessionType =
  | "diagnostico_completo"
  | "diagnostico_topico"
  | "atividade"
  | "revisao_integrada"
  | "simulado";

export interface UserProfile {
  id: string;
  full_name: string;
  study_preferences: {
    explanation_depth?: string;
    use_analogies?: boolean;
  };
  created_at: string;
  updated_at: string;
}

export interface Subject {
  id: string;
  user_id: string | null;
  is_system: boolean;
  title: string;
  description: string | null;
  primary_language: string | null;
  pseudocode_dialect: string | null;
  order_index: number;
  created_at: string;
  updated_at: string;
}

export interface Subtopic {
  id: string;
  topic_id: string;
  user_id: string | null;
  is_system: boolean;
  title: string;
  description: string | null;
  order_index: number;
  created_at: string;
}

export interface Competency {
  id: string;
  topic_id: string;
  subtopic_id: string | null;
  slug: string;
  name: string;
  description: string;
}

export interface Topic {
  id: string;
  subject_id: string;
  user_id: string | null;
  is_system: boolean;
  code: string | null;
  title: string;
  description: string | null;
  pedagogical_priority: number;
  order_index: number;
  created_at: string;
  subtopics?: Subtopic[];
  competencies?: Competency[];
}

export interface StudyReference {
  id: string;
  subject_id: string;
  topic_id: string | null;
  user_id: string | null;
  is_system: boolean;
  title: string;
  author_or_source: string;
  reference_type: string;
  url_or_citation: string | null;
}

export interface CodeExampleBlock {
  title: string;
  problem_logic: string;
  portugol_code: string | null;
  c17_code: string | null;
  step_by_step_trace: Array<{
    step: number;
    explanation: string;
    variables_state?: Record<string, string>;
  }>;
}

export interface TruthTableBlock {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface StructuredStudyContent {
  topic_title: string;
  personalization_note: string;
  sections: {
    apresentacao: string;
    objetivos_aprendizagem: string[];
    pre_requisitos: string[];
    explicacao_conceitual: string;
    explicacao_aprofundada: string;
    funcionamento_detalhado: string;
    exemplos_praticos: CodeExampleBlock[];
    comparacoes_conceitos: Array<{
      concept_a: string;
      concept_b: string;
      key_differences: string;
      when_to_use: string;
    }>;
    tabelas_verdade: TruthTableBlock[];
    erros_frequentes: Array<{
      mistake: string;
      why_it_happens: string;
      how_to_fix: string;
    }>;
    pegadinhas_provas: string[];
    resumo_essencial: string[];
    questoes_verificacao: Array<{
      question: string;
      expected_reasoning: string;
    }>;
  };
  references_used: string[];
}

export interface StudyMaterialRecord {
  id: string;
  user_id: string;
  subject_id: string;
  topic_id: string;
  subtopic_id: string | null;
  study_mode: StudyMode;
  targeted_competencies: string[];
  structured_content: StructuredStudyContent;
  model_used: string;
  created_at: string;
}

export interface QuestionOption {
  id: string;
  text: string;
  is_correct: boolean;
  distractor_competency_slug?: string | null;
  why_incorrect?: string | null;
}

export interface CodeTestCase {
  input: string;
  expected_output: string;
  description: string;
  is_edge_case: boolean;
}

export interface QuestionRecord {
  id: string;
  user_id: string | null;
  is_system: boolean;
  subject_id: string;
  primary_topic_id: string;
  related_topic_ids: string[];
  subtopic_id: string | null;
  competency_slugs: string[];
  format: QuestionFormat;
  difficulty: DifficultyLevel;
  prompt_markdown: string;
  code_snippet: string | null;
  code_language: "c17" | "portugol" | null;
  structured_payload: {
    options?: QuestionOption[];
    test_cases?: CodeTestCase[];
    starter_code?: string | null;
  };
  grading_rubric: {
    correct_answer_summary: string;
    detailed_explanation: string;
    step_by_step_reasoning: string;
    accepted_variations: string[];
    review_subtopic_hint: string;
  };
  created_at: string;
}

export interface DiagnosticReportSummary {
  overall_accuracy: number;
  total_questions: number;
  correct_count: number;
  incorrect_count: number;
  topic_breakdown: Array<{
    topic_id: string;
    topic_title: string;
    correct: number;
    total: number;
    accuracy: number;
    level: MasteryLevel;
    confidence: ConfidenceLevel;
    caveat: string;
  }>;
  weak_competencies: Array<{
    slug: string;
    name: string;
    error_count: number;
  }>;
  strong_topics: string[];
  weak_topics: string[];
  recommendations: string[];
}

export interface AssessmentSession {
  id: string;
  user_id: string;
  subject_id: string;
  session_type: SessionType;
  title: string;
  config: {
    topic_ids?: string[];
    difficulty?: string;
    formats?: QuestionFormat[];
    focus_weak_points?: boolean;
    time_limit_seconds?: number | null;
  };
  question_ids: string[];
  flagged_question_ids: string[];
  current_index: number;
  elapsed_seconds: number;
  status: "em_andamento" | "concluida";
  score_percentage: number | null;
  diagnostic_summary: DiagnosticReportSummary | null;
  started_at: string;
  completed_at: string | null;
}

export interface AttemptAnswer {
  id: string;
  session_id: string;
  user_id: string;
  question_id: string;
  user_response: {
    selected_option_id?: string;
    text_answer?: string;
    source_code?: string;
  };
  is_correct: boolean | null;
  score_fraction: number;
  diagnosed_error_competencies: string[];
  feedback_markdown: string | null;
  compiler_result: CExecutionResponse | null;
  answered_at: string;
}

export interface MasteryEstimate {
  id: string;
  user_id: string;
  subject_id: string;
  topic_id: string;
  competency_slug: string | null;
  level: MasteryLevel;
  accuracy_rate: number | null;
  sample_size: number;
  confidence_level: ConfidenceLevel;
  last_evaluated_at: string | null;
}

export interface SpacedRepetitionItem {
  id: string;
  user_id: string;
  topic_id: string;
  reason: string;
  priority_score: number;
  recommended_for: string;
  status: "pendente" | "concluida" | "ignorada";
  interval_days: number;
  ease_factor: number;
  updated_at: string;
  topics?: {
    id: string;
    code: string | null;
    title: string;
    subject_id: string;
  };
}

export interface UserNote {
  id: string;
  user_id: string;
  topic_id: string;
  subtopic_id: string | null;
  title: string;
  content_markdown: string;
  updated_at: string;
}

export interface UserFavorite {
  id: string;
  user_id: string;
  entity_type: "topic" | "study_material" | "question";
  entity_id: string;
  created_at: string;
}

export interface CTestCaseResult {
  description: string;
  input: string;
  expected_output: string;
  actual_output: string;
  passed: boolean;
  compiled: boolean;
  status_description: string;
  compile_output: string | null;
  stderr: string | null;
}

export interface CExecutionResponse {
  configured: boolean;
  message?: string;
  error?: string;
  mode?: "interactive" | "automated_tests";
  compiled?: boolean;
  status?: { id: number; description: string };
  compile_output?: string | null;
  stdout?: string | null;
  stderr?: string | null;
  time?: string | null;
  memory?: number | null;
  all_passed?: boolean;
  results?: CTestCaseResult[];
}

export interface SyllabusExtractionResult {
  suggested_subject_title: string;
  suggested_description: string;
  primary_language: string | null;
  pseudocode_dialect: string | null;
  extraction_warnings: string[];
  topics: Array<{
    title: string;
    description: string;
    subtopics: string[];
  }>;
}

export const MASTERY_LABELS: Record<
  MasteryLevel,
  { label: string; colorClass: string; badgeClass: string }
> = {
  nao_avaliado: {
    label: "Não avaliado",
    colorClass: "text-slate-600",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
  conhecimento_insuficiente: {
    label: "Conhecimento insuficiente",
    colorClass: "text-rose-700",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
  em_desenvolvimento: {
    label: "Em desenvolvimento",
    colorClass: "text-amber-700",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  bom_dominio: {
    label: "Bom domínio",
    colorClass: "text-sky-700",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  dominio_consistente: {
    label: "Domínio consistente",
    colorClass: "text-emerald-700",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
};

export const QUESTION_FORMAT_LABELS: Record<QuestionFormat, string> = {
  multipla_escolha: "Múltipla Escolha",
  verdadeiro_falso: "Verdadeiro ou Falso",
  associacao_conceitos: "Associação de Conceitos",
  completar_lacunas: "Completar Lacunas",
  interpretar_codigo: "Interpretar Código",
  identificar_saida: "Identificar Saída",
  encontrar_erro: "Encontrar Erro no Código",
  corrigir_algoritmo: "Corrigir Algoritmo",
  ordenar_etapas: "Ordenar Etapas",
  escrever_pseudocodigo: "Escrever Pseudocódigo (Portugol)",
  converter_portugol_para_c: "Converter Portugol para C17",
  converter_c_para_portugol: "Converter C17 para Portugol",
  resolver_problema_c: "Resolver Problema em C17",
  discursiva: "Questão Discursiva",
  construir_tabela_verdade: "Construir Tabela-Verdade",
  preencher_vetor_matriz: "Preencher Vetor / Matriz",
  simulado_integrado: "Questão Integrada",
};

export const DIFFICULTY_LABELS: Record<DifficultyLevel, string> = {
  facil: "Fácil",
  intermediario: "Intermediário",
  dificil: "Difícil",
  avancado: "Avançado",
};