-- ============================================================================
-- MIGRAÇÃO 0001: ESQUEMA COMPLETO DA PLATAFORMA DE ESTUDOS INTELIGENTE
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enumerações de domínio
DO $$ BEGIN
  CREATE TYPE mastery_level AS ENUM (
    'nao_avaliado',
    'conhecimento_insuficiente',
    'em_desenvolvimento',
    'bom_dominio',
    'dominio_consistente'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE question_format AS ENUM (
    'multipla_escolha',
    'verdadeiro_falso',
    'associacao_conceitos',
    'completar_lacunas',
    'interpretar_codigo',
    'identificar_saida',
    'encontrar_erro',
    'corrigir_algoritmo',
    'ordenar_etapas',
    'escrever_pseudocodigo',
    'converter_portugol_para_c',
    'converter_c_para_portugol',
    'resolver_problema_c',
    'discursiva',
    'construir_tabela_verdade',
    'preencher_vetor_matriz',
    'simulado_integrado'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE difficulty_level AS ENUM ('facil', 'intermediario', 'dificil', 'avancado');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 1. Perfis de Usuário
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT 'Estudante',
  study_preferences JSONB NOT NULL DEFAULT '{"explanation_depth": "aprofundada", "use_analogies": true}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Gatilho para criar perfil automaticamente ao cadastrar usuário no Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1), 'Estudante')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Disciplinas (is_system = true para currículo base; is_system = false para disciplinas criadas pelo usuário)
CREATE TABLE IF NOT EXISTS public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  title TEXT NOT NULL,
  description TEXT,
  primary_language TEXT,
  pseudocode_dialect TEXT,
  order_index INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tópicos / Módulos (100% livres desde o primeiro acesso, sem bloqueio)
CREATE TABLE IF NOT EXISTS public.topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  code TEXT,
  title TEXT NOT NULL,
  description TEXT,
  pedagogical_priority INT NOT NULL DEFAULT 1,
  order_index INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Subtópicos
CREATE TABLE IF NOT EXISTS public.subtopics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id UUID NOT NULL REFERENCES public.topics(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  title TEXT NOT NULL,
  description TEXT,
  order_index INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Competências Granulares (identificam a causa exata dos erros no diagnóstico)
CREATE TABLE IF NOT EXISTS public.competencies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id UUID NOT NULL REFERENCES public.topics(id) ON DELETE CASCADE,
  subtopic_id UUID REFERENCES public.subtopics(id) ON DELETE SET NULL,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL
);

-- 6. Materiais de Estudo Gerados pela IA e Validados
CREATE TABLE IF NOT EXISTS public.study_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  topic_id UUID NOT NULL REFERENCES public.topics(id) ON DELETE CASCADE,
  subtopic_id UUID REFERENCES public.subtopics(id) ON DELETE SET NULL,
  study_mode TEXT NOT NULL,
  targeted_competencies TEXT[] NOT NULL DEFAULT '{}',
  structured_content JSONB NOT NULL,
  model_used TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Referências Bibliográficas e Documentação Técnica
CREATE TABLE IF NOT EXISTS public.study_references (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  topic_id UUID REFERENCES public.topics(id) ON DELETE SET NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  title TEXT NOT NULL,
  author_or_source TEXT NOT NULL,
  reference_type TEXT NOT NULL,
  url_or_citation TEXT
);

-- 8. Banco de Questões e Atividades
CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  primary_topic_id UUID NOT NULL REFERENCES public.topics(id) ON DELETE CASCADE,
  related_topic_ids UUID[] NOT NULL DEFAULT '{}',
  subtopic_id UUID REFERENCES public.subtopics(id) ON DELETE SET NULL,
  competency_slugs TEXT[] NOT NULL DEFAULT '{}',
  format question_format NOT NULL,
  difficulty difficulty_level NOT NULL,
  prompt_markdown TEXT NOT NULL,
  code_snippet TEXT,
  code_language TEXT,
  structured_payload JSONB NOT NULL,
  grading_rubric JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Sessões de Avaliação (Diagnóstico, Atividade, Revisão Integrada ou Simulado)
CREATE TABLE IF NOT EXISTS public.assessment_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  session_type TEXT NOT NULL,
  title TEXT NOT NULL,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  question_ids UUID[] NOT NULL,
  flagged_question_ids UUID[] NOT NULL DEFAULT '{}',
  current_index INT NOT NULL DEFAULT 0,
  elapsed_seconds INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'em_andamento',
  score_percentage NUMERIC(5,2),
  diagnostic_summary JSONB,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- 10. Respostas Individuais e Atribuição de Dificuldades
CREATE TABLE IF NOT EXISTS public.attempt_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.assessment_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  user_response JSONB NOT NULL,
  is_correct BOOLEAN,
  score_fraction NUMERIC(4,3) NOT NULL DEFAULT 0,
  diagnosed_error_competencies TEXT[] NOT NULL DEFAULT '{}',
  feedback_markdown TEXT,
  compiler_result JSONB,
  answered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, question_id)
);

-- 11. Estimativas de Domínio por Tópico e Competência
CREATE TABLE IF NOT EXISTS public.mastery_estimates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  topic_id UUID NOT NULL REFERENCES public.topics(id) ON DELETE CASCADE,
  competency_slug TEXT,
  level mastery_level NOT NULL DEFAULT 'nao_avaliado',
  accuracy_rate NUMERIC(5,2),
  sample_size INT NOT NULL DEFAULT 0,
  confidence_level TEXT NOT NULL DEFAULT 'sem_dados',
  last_evaluated_at TIMESTAMPTZ,
  UNIQUE NULLS NOT DISTINCT (user_id, topic_id, competency_slug)
);

-- 12. Revisão Espaçada (estritamente opcional e consultiva)
CREATE TABLE IF NOT EXISTS public.spaced_repetition_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  topic_id UUID NOT NULL REFERENCES public.topics(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  priority_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  recommended_for TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendente',
  interval_days INT NOT NULL DEFAULT 1,
  ease_factor NUMERIC(4,2) NOT NULL DEFAULT 2.50,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, topic_id)
);

-- 13. Anotações Pessoais e Favoritos
CREATE TABLE IF NOT EXISTS public.user_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  topic_id UUID NOT NULL REFERENCES public.topics(id) ON DELETE CASCADE,
  subtopic_id UUID REFERENCES public.subtopics(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  content_markdown TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, entity_type, entity_id)
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_topics_subject ON public.topics(subject_id, order_index);
CREATE INDEX IF NOT EXISTS idx_subtopics_topic ON public.subtopics(topic_id, order_index);
CREATE INDEX IF NOT EXISTS idx_questions_topic ON public.questions(primary_topic_id, difficulty);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON public.assessment_sessions(user_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_answers_session ON public.attempt_answers(session_id);
CREATE INDEX IF NOT EXISTS idx_mastery_user ON public.mastery_estimates(user_id, subject_id);

-- ============================================================================
-- SEGURANÇA: ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subtopics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_references ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attempt_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mastery_estimates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.spaced_repetition_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_favorites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_own" ON public.profiles
  FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE POLICY "subjects_select" ON public.subjects
  FOR SELECT USING (is_system = TRUE OR auth.uid() = user_id);
CREATE POLICY "subjects_modify" ON public.subjects
  FOR ALL USING (auth.uid() = user_id AND is_system = FALSE)
  WITH CHECK (auth.uid() = user_id AND is_system = FALSE);

CREATE POLICY "topics_select" ON public.topics
  FOR SELECT USING (is_system = TRUE OR auth.uid() = user_id);
CREATE POLICY "topics_modify" ON public.topics
  FOR ALL USING (auth.uid() = user_id AND is_system = FALSE)
  WITH CHECK (auth.uid() = user_id AND is_system = FALSE);

CREATE POLICY "subtopics_select" ON public.subtopics
  FOR SELECT USING (is_system = TRUE OR auth.uid() = user_id);
CREATE POLICY "subtopics_modify" ON public.subtopics
  FOR ALL USING (auth.uid() = user_id AND is_system = FALSE)
  WITH CHECK (auth.uid() = user_id AND is_system = FALSE);

CREATE POLICY "competencies_select" ON public.competencies
  FOR SELECT USING (TRUE);

CREATE POLICY "references_select" ON public.study_references
  FOR SELECT USING (is_system = TRUE OR auth.uid() = user_id);
CREATE POLICY "references_modify" ON public.study_references
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "questions_select" ON public.questions
  FOR SELECT USING (is_system = TRUE OR auth.uid() = user_id);
CREATE POLICY "questions_modify" ON public.questions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "study_materials_own" ON public.study_materials
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "assessment_sessions_own" ON public.assessment_sessions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "attempt_answers_own" ON public.attempt_answers
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "mastery_estimates_own" ON public.mastery_estimates
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "spaced_repetition_own" ON public.spaced_repetition_queue
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_notes_own" ON public.user_notes
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_favorites_own" ON public.user_favorites
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);