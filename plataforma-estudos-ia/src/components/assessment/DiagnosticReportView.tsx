import React from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  Info,
  XCircle,
} from "lucide-react";
import {
  AttemptAnswer,
  DiagnosticReportSummary,
  MASTERY_LABELS,
  QuestionRecord,
} from "../../domain/types";

interface DiagnosticReportViewProps {
  title: string;
  report: DiagnosticReportSummary;
  questions: QuestionRecord[];
  answers: AttemptAnswer[];
  onReset?: () => void;
}

const CONFIDENCE_LABELS: Record<string, string> = {
  sem_dados: "Sem dados",
  baixa: "Confiança baixa (amostra pequena)",
  moderada: "Confiança moderada",
  alta: "Confiança alta",
};

export const DiagnosticReportView: React.FC<DiagnosticReportViewProps> = ({
  title,
  report,
  questions,
  answers,
  onReset,
}) => {
  const answerMap = new Map(answers.map((a) => [a.question_id, a]));

  return (
    <div className="space-y-6">
      {/* Cabeçalho e Resumo Numérico */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
              Relatório de Desempenho e Diagnóstico
            </span>
            <h2 className="text-2xl font-bold text-slate-900 mt-0.5">
              {title}
            </h2>
          </div>

          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-medium cursor-pointer"
            >
              Nova Avaliação / Prática
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Aproveitamento</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {report.overall_accuracy}%
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Questões Avaliadas</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {report.total_questions}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
            <p className="text-xs text-emerald-800">Acertos</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">
              {report.correct_count}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-rose-50/70 border border-rose-200">
            <p className="text-xs text-rose-800">Erros / Parciais</p>
            <p className="text-2xl font-bold text-rose-700 mt-1">
              {report.incorrect_count}
            </p>
          </div>
        </div>
      </div>

      {/* Competências com Dificuldade Específica */}
      {report.weak_competencies.length > 0 && (
        <div className="bg-white border border-rose-200 rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-rose-700">
            <AlertTriangle className="h-5 w-5" />
            <h3 className="text-base font-bold text-slate-900">
              Conceitos e Competências que Precisam de Reforço
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {report.weak_competencies.map((wc) => (
              <div
                key={wc.slug}
                className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {wc.name}
                  </p>
                  <p className="text-xs font-mono text-slate-500">{wc.slug}</p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 shrink-0">
                  {wc.error_count} erro(s)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Desempenho por Tópico e Grau de Confiança */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-indigo-600" />
          <h3 className="text-base font-bold text-slate-900">
            Estimativa de Domínio por Tópico
          </h3>
        </div>

        <div className="space-y-3">
          {report.topic_breakdown.map((tb) => {
            const badge = MASTERY_LABELS[tb.level];
            return (
              <div
                key={tb.topic_id}
                className="p-4 rounded-xl border border-slate-200 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-slate-900">
                      {tb.topic_title}
                    </span>
                    <span
                      className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${badge.badgeClass}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-600">
                      {tb.correct}/{tb.total} ({tb.accuracy}%)
                    </span>
                    <Link
                      to={`/estudar/${tb.topic_id}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:underline"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Estudar tópico</span>
                    </Link>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Info className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    <strong>{CONFIDENCE_LABELS[tb.confidence]}:</strong>{" "}
                    {tb.caveat}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recomendações Personalizadas */}
      <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-5 space-y-2">
        <h3 className="text-sm font-bold text-indigo-950">
          Recomendações de Estudo Baseadas nas Suas Respostas
        </h3>
        <ul className="list-disc pl-5 space-y-1 text-sm text-indigo-950">
          {report.recommendations.map((rec, idx) => (
            <li key={idx}>{rec}</li>
          ))}
        </ul>
      </div>

      {/* Resolução Comentada Questão a Questão */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900">
          Revisão Detalhada das Questões
        </h3>

        {questions.map((q, idx) => {
          const ans = answerMap.get(q.id);
          const ok = ans?.is_correct === true;

          return (
            <div
              key={q.id}
              className={`bg-white border rounded-2xl p-5 space-y-3 ${
                ok ? "border-emerald-200" : "border-rose-200"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  Questão {idx + 1}
                </span>
                {ok ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Correta
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
                    <XCircle className="h-4 w-4" />
                    Incorreta / Requer atenção
                  </span>
                )}
              </div>

              <p className="text-sm font-medium text-slate-900 whitespace-pre-line">
                {q.prompt_markdown}
              </p>

              {q.code_snippet && (
                <pre className="p-3.5 rounded-xl bg-slate-950 text-slate-100 text-xs overflow-x-auto">
                  <code>{q.code_snippet}</code>
                </pre>
              )}

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                {ans?.feedback_markdown ??
                  q.grading_rubric.detailed_explanation}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};