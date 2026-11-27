import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Play, Stethoscope } from "lucide-react";
import { curriculumService } from "../services/curriculumService";
import { assessmentService } from "../services/assessmentService";
import { AssessmentSession, QuestionRecord } from "../domain/types";
import { AssessmentRunner } from "../components/assessment/AssessmentRunner";

interface DiagnosticPageProps {
  userId: string;
}

export const DiagnosticPage: React.FC<DiagnosticPageProps> = ({ userId }) => {
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const preselectedTopicId = searchParams.get("topic");
  const preselectedSubjectId = searchParams.get("subject");

  const [subjectId, setSubjectId] = useState(preselectedSubjectId ?? "");
  const [scope, setScope] = useState<"full" | "selected">(
    preselectedTopicId ? "selected" : "full"
  );
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>(
    preselectedTopicId ? [preselectedTopicId] : []
  );
  const [questionsPerTopic, setQuestionsPerTopic] = useState(6);
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [activeSession, setActiveSession] = useState<{
    session: AssessmentSession;
    questions: QuestionRecord[];
  } | null>(null);

  const subjectsQuery = useQuery({
    queryKey: ["subjects"],
    queryFn: () => curriculumService.listSubjects(),
  });

  useEffect(() => {
    if (!subjectId && subjectsQuery.data && subjectsQuery.data.length > 0) {
      setSubjectId(subjectsQuery.data[0].id);
    }
  }, [subjectId, subjectsQuery.data]);

  const treeQuery = useQuery({
    queryKey: ["subject-tree", subjectId],
    enabled: Boolean(subjectId),
    queryFn: () => curriculumService.getSubjectTree(subjectId),
  });

  const sessionsQuery = useQuery({
    queryKey: ["user-sessions", userId],
    queryFn: () => assessmentService.listUserSessions(userId),
  });

  function toggleTopic(id: string) {
    setSelectedTopicIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleStartDiagnostic() {
    if (!subjectId || !treeQuery.data) return;

    const targetTopics =
      scope === "full"
        ? treeQuery.data.topics.map((t) => t.id)
        : selectedTopicIds;

    if (targetTopics.length === 0) {
      setErrorMsg("Selecione pelo menos um tópico para o diagnóstico.");
      return;
    }

    const totalQuestions =
      scope === "full"
        ? Math.min(20, Math.max(10, targetTopics.length * 2))
        : Math.min(20, targetTopics.length * questionsPerTopic);

    setErrorMsg(null);
    setCreating(true);
    try {
      const created = await assessmentService.createSession({
        subjectId,
        topicIds: targetTopics,
        questionCount: totalQuestions,
        difficulty: "mista",
        formats: [
          "multipla_escolha",
          "interpretar_codigo",
          "identificar_saida",
          "encontrar_erro",
        ],
        sessionType:
          scope === "full" ? "diagnostico_completo" : "diagnostico_topico",
        sessionTitle:
          scope === "full"
            ? `Diagnóstico Completo — ${treeQuery.data.subject.title}`
            : `Diagnóstico Focado (${targetTopics.length} tópico(s))`,
      });

      setActiveSession(created);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao gerar diagnóstico."
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleResumeSession(sessionId: string) {
    const loaded = await assessmentService.loadSession(sessionId);
    setActiveSession({
      session: loaded.session,
      questions: loaded.questions,
    });
  }

  if (activeSession && treeQuery.data) {
    return (
      <AssessmentRunner
        userId={userId}
        session={activeSession.session}
        questions={activeSession.questions}
        topics={treeQuery.data.topics}
        competencies={treeQuery.data.competencies}
        mode="immediate_feedback"
        onExit={() => {
          setActiveSession(null);
          queryClient.invalidateQueries({ queryKey: ["user-sessions", userId] });
          queryClient.invalidateQueries({
            queryKey: ["dashboard-metrics", userId],
          });
        }}
      />
    );
  }

  const inProgressDiagnostics = (sessionsQuery.data ?? []).filter(
    (s) =>
      s.status === "em_andamento" &&
      (s.session_type === "diagnostico_completo" ||
        s.session_type === "diagnostico_topico")
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Avaliação Diagnóstica do Conhecimento
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Identifique exatamente quais conceitos e competências precisam de
          reforço antes de estudar ou fazer uma prova.
        </p>
      </div>

      {inProgressDiagnostics.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
          <p className="text-xs font-bold uppercase text-amber-900">
            Diagnósticos em andamento (retomar de onde parou)
          </p>
          <div className="space-y-2">
            {inProgressDiagnostics.map((s) => (
              <div
                key={s.id}
                className="bg-white border border-amber-200 rounded-xl p-3 flex items-center justify-between gap-2"
              >
                <span className="text-sm font-medium text-slate-900">
                  {s.title}
                </span>
                <button
                  type="button"
                  onClick={() => handleResumeSession(s.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-medium cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Continuar</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Disciplina
            </label>
            <select
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setSelectedTopicIds([]);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {(subjectsQuery.data ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Modalidade do Diagnóstico
            </label>
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as "full" | "selected")}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="full">
                Diagnóstico Geral da Disciplina (amostragem ampla)
              </option>
              <option value="selected">
                Diagnóstico de Tópico(s) Específico(s) (5 a 8 questões/tópico)
              </option>
            </select>
          </div>
        </div>

        {scope === "selected" && treeQuery.data && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                Selecione os tópicos para avaliar:
              </span>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-600">Questões por tópico:</span>
                <select
                  value={questionsPerTopic}
                  onChange={(e) => setQuestionsPerTopic(Number(e.target.value))}
                  className="rounded border border-slate-300 px-2 py-1"
                >
                  {[5, 6, 7, 8].map((n) => (
                    <option key={n} value={n}>
                      {n} questões
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {treeQuery.data.topics.map((t) => {
                const checked = selectedTopicIds.includes(t.id);
                return (
                  <label
                    key={t.id}
                    className={`p-3 rounded-xl border text-xs sm:text-sm flex items-center gap-2.5 cursor-pointer ${
                      checked
                        ? "bg-indigo-50 border-indigo-300 text-indigo-950 font-medium"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleTopic(t.id)}
                    />
                    <span>
                      {t.code ? `${t.code} — ` : ""}
                      {t.title}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {errorMsg}
          </div>
        )}

        <button
          type="button"
          disabled={creating}
          onClick={handleStartDiagnostic}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
        >
          {creating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Elaborando questões diagnósticas...</span>
            </>
          ) : (
            <>
              <Stethoscope className="h-4 w-4" />
              <span>Iniciar Avaliação Diagnóstica</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};