import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Loader2,
  Send,
  XCircle,
} from "lucide-react";
import {
  AssessmentSession,
  AttemptAnswer,
  Competency,
  DIFFICULTY_LABELS,
  DiagnosticReportSummary,
  QUESTION_FORMAT_LABELS,
  QuestionRecord,
  Topic,
} from "../../domain/types";
import { assessmentService } from "../../services/assessmentService";
import { CCodeEditorLab } from "../lab/CCodeEditorLab";
import { DiagnosticReportView } from "./DiagnosticReportView";

interface AssessmentRunnerProps {
  userId: string;
  session: AssessmentSession;
  questions: QuestionRecord[];
  initialAnswers?: AttemptAnswer[];
  topics: Topic[];
  competencies: Competency[];
  mode: "immediate_feedback" | "exam";
  onExit: () => void;
}

export const AssessmentRunner: React.FC<AssessmentRunnerProps> = ({
  userId,
  session,
  questions,
  initialAnswers = [],
  topics,
  competencies,
  mode,
  onExit,
}) => {
  const [currentIndex, setCurrentIndex] = useState(session.current_index || 0);
  const [flaggedIds, setFlaggedIds] = useState<string[]>(
    session.flagged_question_ids ?? []
  );
  const [elapsedSeconds, setElapsedSeconds] = useState(
    session.elapsed_seconds || 0
  );

  // Rascunhos locais por questão
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>(
    () => {
      const map: Record<string, string> = {};
      initialAnswers.forEach((a) => {
        if (a.user_response.selected_option_id) {
          map[a.question_id] = a.user_response.selected_option_id;
        }
      });
      return map;
    }
  );

  const [textAnswers, setTextAnswers] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    initialAnswers.forEach((a) => {
      if (a.user_response.text_answer) {
        map[a.question_id] = a.user_response.text_answer;
      }
    });
    return map;
  });

  const [codeAnswers, setCodeAnswers] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    questions.forEach((q) => {
      map[q.id] =
        q.structured_payload.starter_code ??
        "#include <stdio.h>\n\nint main(void) {\n    \n    return 0;\n}";
    });
    initialAnswers.forEach((a) => {
      if (a.user_response.source_code) {
        map[a.question_id] = a.user_response.source_code;
      }
    });
    return map;
  });

  const [gradedAnswers, setGradedAnswers] = useState<
    Record<string, AttemptAnswer>
  >(() => {
    const map: Record<string, AttemptAnswer> = {};
    initialAnswers.forEach((a) => {
      map[a.question_id] = a;
    });
    return map;
  });

  const [submittingQuestion, setSubmittingQuestion] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [finalReport, setFinalReport] =
    useState<DiagnosticReportSummary | null>(session.diagnostic_summary);

  const currentQuestion = questions[currentIndex];
  const timeLimit = session.config?.time_limit_seconds ?? null;

  // Cronômetro em tempo real no modo prova
  useEffect(() => {
    if (finalReport) return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [finalReport]);

  // Finalização automática se o tempo limite da prova acabar
  useEffect(() => {
    if (
      mode === "exam" &&
      timeLimit &&
      elapsedSeconds >= timeLimit &&
      !finalReport &&
      !finalizing
    ) {
      void handleFinalizeAll();
    }
  }, [elapsedSeconds, timeLimit, mode, finalReport, finalizing]);

  // Salvamento automático periódico do progresso
  useEffect(() => {
    if (finalReport) return;
    const timeout = setTimeout(() => {
      void assessmentService.saveProgress({
        sessionId: session.id,
        currentIndex,
        elapsedSeconds,
        flaggedQuestionIds: flaggedIds,
      });
    }, 1200);
    return () => clearTimeout(timeout);
  }, [currentIndex, flaggedIds, session.id, finalReport]);

  function formatTime(sec: number) {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  }

  function toggleFlag(qId: string) {
    setFlaggedIds((prev) =>
      prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId]
    );
  }

  async function handleConfirmCurrentAnswer() {
    if (!currentQuestion) return;
    const isObjective =
      (currentQuestion.structured_payload.options?.length ?? 0) > 0;
    const isCodeProblem = currentQuestion.format === "resolver_problema_c";

    const userResponse = isObjective
      ? { selected_option_id: selectedOptions[currentQuestion.id] }
      : isCodeProblem
      ? { source_code: codeAnswers[currentQuestion.id] }
      : { text_answer: textAnswers[currentQuestion.id] ?? "" };

    if (
      (isObjective && !userResponse.selected_option_id) ||
      (!isObjective &&
        !isCodeProblem &&
        !(userResponse.text_answer ?? "").trim())
    ) {
      return;
    }

    setSubmittingQuestion(true);
    try {
      const saved = await assessmentService.gradeAndPersistAnswer({
        userId,
        sessionId: session.id,
        question: currentQuestion,
        userResponse,
      });
      setGradedAnswers((prev) => ({ ...prev, [currentQuestion.id]: saved }));
    } finally {
      setSubmittingQuestion(false);
    }
  }

  async function handleFinalizeAll() {
    setFinalizing(true);
    try {
      const latestMap: Record<string, AttemptAnswer> = { ...gradedAnswers };

      // No modo prova, corrige todas as questões preenchidas que ainda não foram corrigidas
      for (const q of questions) {
        if (latestMap[q.id]) continue;

        const isObjective = (q.structured_payload.options?.length ?? 0) > 0;
        const isCodeProblem = q.format === "resolver_problema_c";

        const userResponse = isObjective
          ? { selected_option_id: selectedOptions[q.id] }
          : isCodeProblem
          ? { source_code: codeAnswers[q.id] }
          : { text_answer: textAnswers[q.id] ?? "" };

        const saved = await assessmentService.gradeAndPersistAnswer({
          userId,
          sessionId: session.id,
          question: q,
          userResponse,
        });
        latestMap[q.id] = saved;
      }

      setGradedAnswers(latestMap);

      const report = await assessmentService.finalizeSession({
        userId,
        sessionId: session.id,
        subjectId: session.subject_id,
        questions,
        answers: Object.values(latestMap),
        topics,
        competencies,
      });

      setFinalReport(report);
    } finally {
      setFinalizing(false);
    }
  }

  if (finalReport) {
    return (
      <DiagnosticReportView
        title={session.title}
        report={finalReport}
        questions={questions}
        answers={Object.values(gradedAnswers)}
        onReset={onExit}
      />
    );
  }

  if (!currentQuestion) return null;

  const isObjective =
    (currentQuestion.structured_payload.options?.length ?? 0) > 0;
  const isCodeProblem = currentQuestion.format === "resolver_problema_c";
  const currentGraded = gradedAnswers[currentQuestion.id];
  const isFlagged = flaggedIds.includes(currentQuestion.id);

  const primaryTopic = topics.find(
    (t) => t.id === currentQuestion.primary_topic_id
  );
  const relatedTopics = (currentQuestion.related_topic_ids ?? [])
    .map((id) => topics.find((t) => t.id === id))
    .filter((t): t is Topic => Boolean(t));

  return (
    <div className="space-y-5">
      {/* Barra de Status da Sessão */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-slate-500">{session.title}</p>
          <p className="text-sm font-bold text-slate-900">
            Questão {currentIndex + 1} de {questions.length}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-mono text-slate-800">
            <Clock className="h-3.5 w-3.5 text-indigo-600" />
            <span>
              {timeLimit
                ? `Restante: ${formatTime(Math.max(0, timeLimit - elapsedSeconds))}`
                : `Tempo: ${formatTime(elapsedSeconds)}`}
            </span>
          </div>

          <button
            type="button"
            onClick={onExit}
            className="text-xs text-slate-500 hover:text-slate-900 underline cursor-pointer"
          >
            Pausar e sair
          </button>
        </div>
      </div>

      {/* Mapa de Navegação Rápida entre Questões */}
      <div className="flex flex-wrap gap-1.5">
        {questions.map((q, idx) => {
          const answered =
            Boolean(gradedAnswers[q.id]) ||
            Boolean(selectedOptions[q.id]) ||
            Boolean((textAnswers[q.id] ?? "").trim());
          const flagged = flaggedIds.includes(q.id);
          const active = idx === currentIndex;

          return (
            <button
              key={q.id}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              className={`h-8 w-8 rounded-lg text-xs font-semibold border relative transition cursor-pointer ${
                active
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : answered
                  ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {idx + 1}
              {flagged && (
                <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-500" />
              )}
            </button>
          );
        })}
      </div>

      {/* Cartão da Questão Atual */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
              {QUESTION_FORMAT_LABELS[currentQuestion.format]}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-medium">
              {DIFFICULTY_LABELS[currentQuestion.difficulty]}
            </span>
            {primaryTopic && (
              <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 font-medium">
                {primaryTopic.code ?? primaryTopic.title}
              </span>
            )}
            {relatedTopics.map((rt) => (
              <span
                key={rt.id}
                className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200"
              >
                + {rt.code ?? rt.title}
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={() => toggleFlag(currentQuestion.id)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer ${
              isFlagged
                ? "bg-amber-50 border-amber-300 text-amber-800"
                : "border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Flag className="h-3.5 w-3.5" />
            <span>{isFlagged ? "Marcada para revisão" : "Marcar revisão"}</span>
          </button>
        </div>

        {/* Enunciado */}
        <div className="text-sm sm:text-base text-slate-900 leading-relaxed whitespace-pre-line">
          {currentQuestion.prompt_markdown}
        </div>

        {/* Trecho de código do enunciado (quando existir) */}
        {currentQuestion.code_snippet && (
          <div className="rounded-xl overflow-hidden border border-slate-300">
            <div className="bg-slate-800 text-slate-300 px-3.5 py-1.5 text-[11px] font-mono">
              {currentQuestion.code_language === "portugol"
                ? "Pseudocódigo — Portugol Studio"
                : "Código — Linguagem C (C17)"}
            </div>
            <pre className="p-4 bg-slate-950 text-slate-100 text-xs sm:text-[13px] overflow-x-auto leading-relaxed">
              <code>{currentQuestion.code_snippet}</code>
            </pre>
          </div>
        )}

        {/* Área de Resposta */}
        {isObjective ? (
          <div className="space-y-2.5">
            {currentQuestion.structured_payload.options?.map((opt) => {
              const selected =
                selectedOptions[currentQuestion.id] === opt.id;
              const showFeedbackStyle =
                mode === "immediate_feedback" && Boolean(currentGraded);

              let borderClass = selected
                ? "border-indigo-600 bg-indigo-50/60"
                : "border-slate-200 hover:bg-slate-50";

              if (showFeedbackStyle) {
                if (opt.is_correct) {
                  borderClass = "border-emerald-500 bg-emerald-50";
                } else if (selected && !opt.is_correct) {
                  borderClass = "border-rose-500 bg-rose-50";
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={showFeedbackStyle}
                  onClick={() =>
                    setSelectedOptions((prev) => ({
                      ...prev,
                      [currentQuestion.id]: opt.id,
                    }))
                  }
                  className={`w-full text-left p-3.5 rounded-xl border transition flex items-start gap-3 cursor-pointer ${borderClass}`}
                >
                  <span className="h-6 w-6 rounded-full border border-slate-300 bg-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {opt.id}
                  </span>
                  <span className="text-sm text-slate-900 whitespace-pre-line">
                    {opt.text}
                  </span>
                </button>
              );
            })}
          </div>
        ) : isCodeProblem ? (
          <CCodeEditorLab
            code={codeAnswers[currentQuestion.id] ?? ""}
            onChange={(val) =>
              setCodeAnswers((prev) => ({
                ...prev,
                [currentQuestion.id]: val,
              }))
            }
            defaultCode={
              currentQuestion.structured_payload.starter_code ?? undefined
            }
            testCases={currentQuestion.structured_payload.test_cases}
          />
        ) : (
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Sua resposta (raciocínio, pseudocódigo em Portugol, conversão C17
              ou tabela-verdade):
            </label>
            <textarea
              rows={7}
              value={textAnswers[currentQuestion.id] ?? ""}
              onChange={(e) =>
                setTextAnswers((prev) => ({
                  ...prev,
                  [currentQuestion.id]: e.target.value,
                }))
              }
              placeholder="Escreva sua solução completa aqui..."
              className="w-full rounded-xl border border-slate-300 p-3.5 font-mono text-xs sm:text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>
        )}

        {/* Feedback Imediato (fora do Modo Prova) */}
        {mode === "immediate_feedback" && currentGraded && (
          <div
            className={`p-4 rounded-xl border space-y-2 ${
              currentGraded.is_correct
                ? "bg-emerald-50/70 border-emerald-200"
                : "bg-rose-50/70 border-rose-200"
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              {currentGraded.is_correct ? (
                <span className="text-emerald-800 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  Resposta Correta!
                </span>
              ) : (
                <span className="text-rose-800 flex items-center gap-1.5">
                  <XCircle className="h-4 w-4" />
                  Resposta Incorreta — Veja o Diagnóstico:
                </span>
              )}
            </div>
            <p className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">
              {currentGraded.feedback_markdown}
            </p>
          </div>
        )}

        {/* Rodapé de Ações */}
        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-xs font-medium cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Anterior</span>
            </button>
            <button
              type="button"
              disabled={currentIndex === questions.length - 1}
              onClick={() =>
                setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
              }
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-xs font-medium cursor-pointer"
            >
              <span>Próxima</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            {mode === "immediate_feedback" && !currentGraded && (
              <button
                type="button"
                disabled={submittingQuestion}
                onClick={handleConfirmCurrentAnswer}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs sm:text-sm font-medium cursor-pointer"
              >
                {submittingQuestion && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                <span>Verificar Resposta</span>
              </button>
            )}

            <button
              type="button"
              disabled={finalizing}
              onClick={handleFinalizeAll}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs sm:text-sm font-medium cursor-pointer"
            >
              {finalizing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>
                {mode === "exam"
                  ? "Entregar Prova e Ver Nota"
                  : "Concluir e Gerar Relatório"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};