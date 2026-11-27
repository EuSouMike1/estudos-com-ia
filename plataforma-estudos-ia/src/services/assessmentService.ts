import { supabase } from "./supabaseClient";
import {
  AssessmentSession,
  AttemptAnswer,
  CExecutionResponse,
  Competency,
  DiagnosticReportSummary,
  QuestionFormat,
  QuestionRecord,
  SessionType,
  SpacedRepetitionItem,
  Topic,
} from "../domain/types";
import {
  buildDiagnosticReport,
  calculateMasteryEstimate,
} from "../domain/masteryEngine";
import { computeNextSpacedReview } from "../domain/spacedRepetition";
import { codeExecutionService } from "./codeExecutionService";

export const assessmentService = {
  async createSession(params: {
    subjectId: string;
    topicIds: string[];
    subtopicTitles?: string[];
    questionCount: number;
    difficulty: string;
    formats: QuestionFormat[];
    sessionType: SessionType;
    sessionTitle: string;
    focusWeakPoints?: boolean;
    timeLimitSeconds?: number | null;
  }): Promise<{ session: AssessmentSession; questions: QuestionRecord[] }> {
    const { data, error } = await supabase.functions.invoke(
      "generate-activities",
      {
        body: {
          subject_id: params.subjectId,
          topic_ids: params.topicIds,
          subtopic_titles: params.subtopicTitles ?? [],
          question_count: params.questionCount,
          difficulty: params.difficulty,
          formats: params.formats,
          session_type: params.sessionType,
          session_title: params.sessionTitle,
          focus_weak_points: params.focusWeakPoints ?? false,
          time_limit_seconds: params.timeLimitSeconds ?? null,
        },
      }
    );

    if (error) throw new Error(`Erro ao gerar avaliação: ${error.message}`);
    if (data?.error) throw new Error(data.error);

    return {
      session: data.session as AssessmentSession,
      questions: data.questions as QuestionRecord[],
    };
  },

  async loadSession(sessionId: string): Promise<{
    session: AssessmentSession;
    questions: QuestionRecord[];
    answers: AttemptAnswer[];
  }> {
    const { data: session, error: sErr } = await supabase
      .from("assessment_sessions")
      .select("*")
      .eq("id", sessionId)
      .single();

    if (sErr || !session) {
      throw new Error("Sessão de avaliação não encontrada.");
    }

    const { data: questions, error: qErr } = await supabase
      .from("questions")
      .select("*")
      .in("id", session.question_ids);

    if (qErr) throw new Error(`Erro ao carregar questões: ${qErr.message}`);

    // Preserva a ordem exata definida em session.question_ids
    const qMap = new Map((questions ?? []).map((q) => [q.id, q]));
    const orderedQuestions = (session.question_ids as string[])
      .map((id) => qMap.get(id))
      .filter((q): q is QuestionRecord => Boolean(q));

    const { data: answers } = await supabase
      .from("attempt_answers")
      .select("*")
      .eq("session_id", sessionId);

    return {
      session: session as AssessmentSession,
      questions: orderedQuestions,
      answers: (answers ?? []) as AttemptAnswer[],
    };
  },

  async listUserSessions(userId: string): Promise<AssessmentSession[]> {
    const { data, error } = await supabase
      .from("assessment_sessions")
      .select("*")
      .eq("user_id", userId)
      .order("started_at", { ascending: false });

    if (error) throw new Error(`Erro ao listar sessões: ${error.message}`);
    return (data ?? []) as AssessmentSession[];
  },

  async saveProgress(params: {
    sessionId: string;
    currentIndex: number;
    elapsedSeconds: number;
    flaggedQuestionIds: string[];
  }) {
    await supabase
      .from("assessment_sessions")
      .update({
        current_index: params.currentIndex,
        elapsed_seconds: params.elapsedSeconds,
        flagged_question_ids: params.flaggedQuestionIds,
      })
      .eq("id", params.sessionId);
  },

  async gradeAndPersistAnswer(params: {
    userId: string;
    sessionId: string;
    question: QuestionRecord;
    userResponse: {
      selected_option_id?: string;
      text_answer?: string;
      source_code?: string;
    };
  }): Promise<AttemptAnswer> {
    const { question, userResponse } = params;
    let isCorrect = false;
    let scoreFraction = 0;
    let diagnosedErrorCompetencies: string[] = [];
    let feedbackMarkdown = "";
    let compilerResult: CExecutionResponse | null = null;

    const options = question.structured_payload.options;

    // Caso 1: Questão objetiva com alternativas estruturadas
    if (options && options.length > 0 && userResponse.selected_option_id) {
      const chosen = options.find(
        (o) => o.id === userResponse.selected_option_id
      );
      const correctOption = options.find((o) => o.is_correct);

      isCorrect = Boolean(chosen?.is_correct);
      scoreFraction = isCorrect ? 1 : 0;

      if (isCorrect) {
        feedbackMarkdown = `**Resposta correta.** ${question.grading_rubric.detailed_explanation}`;
      } else {
        if (chosen?.distractor_competency_slug) {
          diagnosedErrorCompetencies = [chosen.distractor_competency_slug];
        } else {
          diagnosedErrorCompetencies = question.competency_slugs;
        }

        const whyWrong =
          chosen?.why_incorrect ||
          "A alternativa selecionada não satisfaz todas as condições do enunciado.";

        feedbackMarkdown = [
          `**Por que sua escolha (${chosen?.id ?? "?"}) está incorreta:** ${whyWrong}`,
          `**Alternativa correta (${correctOption?.id ?? ""}):** ${correctOption?.text ?? question.grading_rubric.correct_answer_summary}`,
          `**Raciocínio correto:** ${question.grading_rubric.step_by_step_reasoning}`,
          `**O que revisar:** ${question.grading_rubric.review_subtopic_hint}`,
        ].join("\n\n");
      }
    } else {
      // Caso 2: Questão prática em C17 (executa testes verificáveis primeiro se houver)
      const submittedText =
        userResponse.source_code ?? userResponse.text_answer ?? "";

      if (
        question.format === "resolver_problema_c" &&
        userResponse.source_code &&
        question.structured_payload.test_cases &&
        question.structured_payload.test_cases.length > 0
      ) {
        compilerResult = await codeExecutionService.runC17Code({
          sourceCode: userResponse.source_code,
          testCases: question.structured_payload.test_cases,
        });
      }

      // Complementa com avaliação pedagógica estruturada pela IA
      const { data: gradeData, error: gradeErr } =
        await supabase.functions.invoke("grade-open-response", {
          body: {
            question_id: question.id,
            user_answer_text: submittedText,
            compiler_result: compilerResult,
          },
        });

      if (gradeErr || gradeData?.error) {
        throw new Error(
          gradeData?.error ||
            gradeErr?.message ||
            "Não foi possível corrigir a resposta aberta."
        );
      }

      const grading = gradeData.grading;
      isCorrect = Boolean(grading.is_correct);
      scoreFraction = Number(grading.score_fraction ?? 0);
      diagnosedErrorCompetencies = grading.diagnosed_error_competencies ?? [];
      feedbackMarkdown = [
        grading.feedback_markdown,
        grading.why_incorrect_or_improvable
          ? `**Análise técnica:** ${grading.why_incorrect_or_improvable}`
          : "",
        `**Como raciocinar:** ${grading.correct_reasoning_guide}`,
      ]
        .filter(Boolean)
        .join("\n\n");
    }

    const { data: savedAnswer, error: saveErr } = await supabase
      .from("attempt_answers")
      .upsert(
        {
          session_id: params.sessionId,
          user_id: params.userId,
          question_id: question.id,
          user_response: userResponse,
          is_correct: isCorrect,
          score_fraction: scoreFraction,
          diagnosed_error_competencies: diagnosedErrorCompetencies,
          feedback_markdown: feedbackMarkdown,
          compiler_result: compilerResult,
          answered_at: new Date().toISOString(),
        },
        { onConflict: "session_id,question_id" }
      )
      .select("*")
      .single();

    if (saveErr || !savedAnswer) {
      throw new Error(`Erro ao registrar resposta: ${saveErr?.message}`);
    }

    return savedAnswer as AttemptAnswer;
  },

  async finalizeSession(params: {
    userId: string;
    sessionId: string;
    subjectId: string;
    questions: QuestionRecord[];
    answers: AttemptAnswer[];
    topics: Topic[];
    competencies: Competency[];
  }): Promise<DiagnosticReportSummary> {
    const report = buildDiagnosticReport(
      params.questions,
      params.answers,
      params.topics,
      params.competencies
    );

    // 1. Marca sessão como concluída com relatório real
    await supabase
      .from("assessment_sessions")
      .update({
        status: "concluida",
        score_percentage: report.overall_accuracy,
        diagnostic_summary: report,
        completed_at: new Date().toISOString(),
      })
      .eq("id", params.sessionId);

    // 2. Recalcula domínio acumulado por tópico e por competência com base no histórico real
    const { data: allUserAnswers } = await supabase
      .from("attempt_answers")
      .select("question_id, score_fraction, diagnosed_error_competencies, answered_at")
      .eq("user_id", params.userId)
      .order("answered_at", { ascending: true });

    const { data: allQuestions } = await supabase
      .from("questions")
      .select("id, primary_topic_id, competency_slugs")
      .eq("subject_id", params.subjectId);

    const qById = new Map((allQuestions ?? []).map((q) => [q.id, q]));
    const scoresByTopic = new Map<string, number[]>();
    const scoresByCompetency = new Map<string, number[]>();

    for (const ans of allUserAnswers ?? []) {
      const q = qById.get(ans.question_id);
      if (!q) continue;

      const fraction = Number(ans.score_fraction);
      const tList = scoresByTopic.get(q.primary_topic_id) ?? [];
      tList.push(fraction);
      scoresByTopic.set(q.primary_topic_id, tList);

      for (const slug of q.competency_slugs ?? []) {
        const cList = scoresByCompetency.get(slug) ?? [];
        const failedThisComp = (
          ans.diagnosed_error_competencies ?? []
        ).includes(slug);
        cList.push(failedThisComp ? Math.min(fraction, 0.25) : fraction);
        scoresByCompetency.set(slug, cList);
      }
    }

    const nowIso = new Date().toISOString();

    for (const [topicId, scores] of scoresByTopic.entries()) {
      const est = calculateMasteryEstimate(scores);
      await supabase.from("mastery_estimates").upsert(
        {
          user_id: params.userId,
          subject_id: params.subjectId,
          topic_id: topicId,
          competency_slug: null,
          level: est.level,
          accuracy_rate: est.accuracyRate,
          sample_size: est.sampleSize,
          confidence_level: est.confidence,
          last_evaluated_at: nowIso,
        },
        { onConflict: "user_id,topic_id,competency_slug" }
      );

      // Atualiza fila opcional de revisão espaçada
      const recentErrors = scores.filter((s) => s < 0.85).length;
      const schedule = computeNextSpacedReview({
        masteryLevel: est.level,
        accuracyRate: est.accuracyRate ?? 0,
        recentErrorCount: recentErrors,
      });

      await supabase.from("spaced_repetition_queue").upsert(
        {
          user_id: params.userId,
          topic_id: topicId,
          reason: schedule.reason,
          priority_score: schedule.priorityScore,
          recommended_for: schedule.recommendedFor,
          status: "pendente",
          interval_days: schedule.intervalDays,
          ease_factor: schedule.easeFactor,
          updated_at: nowIso,
        },
        { onConflict: "user_id,topic_id" }
      );
    }

    for (const [slug, scores] of scoresByCompetency.entries()) {
      const comp = params.competencies.find((c) => c.slug === slug);
      if (!comp) continue;
      const est = calculateMasteryEstimate(scores);

      await supabase.from("mastery_estimates").upsert(
        {
          user_id: params.userId,
          subject_id: params.subjectId,
          topic_id: comp.topic_id,
          competency_slug: slug,
          level: est.level,
          accuracy_rate: est.accuracyRate,
          sample_size: est.sampleSize,
          confidence_level: est.confidence,
          last_evaluated_at: nowIso,
        },
        { onConflict: "user_id,topic_id,competency_slug" }
      );
    }

    return report;
  },

  async listSpacedRecommendations(
    userId: string
  ): Promise<SpacedRepetitionItem[]> {
    const { data, error } = await supabase
      .from("spaced_repetition_queue")
      .select("*, topics(id, code, title, subject_id)")
      .eq("user_id", userId)
      .eq("status", "pendente")
      .order("priority_score", { ascending: false });

    if (error) return [];
    return (data ?? []) as SpacedRepetitionItem[];
  },

  async updateSpacedRecommendationStatus(
    itemId: string,
    status: "concluida" | "ignorada"
  ) {
    await supabase
      .from("spaced_repetition_queue")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", itemId);
  },
};