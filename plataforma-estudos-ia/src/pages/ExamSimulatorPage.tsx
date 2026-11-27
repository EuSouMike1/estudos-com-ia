import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ClipboardCheck,
  History,
  Loader2,
  Play,
  RotateCw,
} from "lucide-react";
import { curriculumService } from "../services/curriculumService";
import { assessmentService } from "../services/assessmentService";
import {
  AssessmentSession,
  DIFFICULTY_LABELS,
  QuestionRecord,
} from "../domain/types";
import { AssessmentRunner } from "../components/assessment/AssessmentRunner";

interface ExamSimulatorPageProps {
  userId: string;
}

export const ExamSimulatorPage: React.FC<ExamSimulatorPageProps> = ({
  userId,
}) => {
  const queryClient = useQueryClient();

  const [subjectId, setSubjectId] = useState("");
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([]);
  const [questionCount, setQuestionCount] = useState(10);
  const [difficulty, setDifficulty] = useState("mista");
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(60);
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [activeExam, setActiveExam] = useState<{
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

  async function handleCreateExam(overrideTopics?: string[], overrideCount?: number) {
    if (!subjectId || !treeQuery.data) return;
    setErrorMsg(null);
    setCreating(true);
    try {
      const topicsToUse = overrideTopics ?? selectedTopicIds;
      const countToUse = overrideCount ?? questionCount;

      const created = await assessmentService.createSession({
        subjectId,
        topicIds: topicsToUse,
        questionCount: countToUse,
        difficulty,
        formats: [
          "multipla_escolha",
          "interpretar_codigo",
          "identificar_saida",
          "encontrar_erro",
          "resolver_problema_c",
          "discursiva",
        ],
        sessionType: "simulado",
        sessionTitle: `Simulado de Prova — ${treeQuery.data.subject.title}`,
        timeLimitSeconds: timeLimitMinutes > 0 ? timeLimitMinutes * 60 : null,
      });

      setActiveExam(created);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao gerar simulado."
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleOpenExistingExam(sessionId: string) {
    const loaded = await assessmentService.loadSession(sessionId);
    setActiveExam({
      session: loaded.session,
      questions: loaded.questions,
    });
  }

  if (activeExam && treeQuery.data) {
    return (
      <AssessmentRunner
        userId={userId}
        session={activeExam.session}
        questions={activeExam.questions}
        topics={treeQuery.data.topics}
        competencies={treeQuery.data.competencies}
        mode="exam"
        onExit={() => {
          setActiveExam(null);
          queryClient.invalidateQueries({ queryKey: ["user-sessions", userId] });
          queryClient.invalidateQueries({
            queryKey: ["dashboard-metrics", userId],
          });
        }}
      />
    );
  }

  const pastExams = (sessionsQuery.data ?? []).filter(
    (s) => s.session_type === "simulado"
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Modo Prova e Simulados
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Simule condições reais de avaliação: sem gabarito antes da entrega,
          com controle de tempo e relatório completo ao final.
        </p>
      </div>

      {/* Configuração do Simulado */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
              Quantidade de Questões
            </label>
            <input
              type="number"
              min={3}
              max={20}
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Dificuldade
            </label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="mista">Equilibrada (estilo prova)</option>
              {Object.entries(DIFFICULTY_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tempo Limite (minutos)
            </label>
            <select
              value={timeLimitMinutes}
              onChange={(e) => setTimeLimitMinutes(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value={0}>Sem limite de tempo</option>
              <option value={30}>30 minutos</option>
              <option value={60}>60 minutos (1h)</option>
              <option value={90}>90 minutos (1h30)</option>
              <option value={120}>120 minutos (2h)</option>
            </select>
          </div>
        </div>

        {treeQuery.data && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">
              Conteúdos cobrados na prova (deixe vazio para cobrar toda a
              disciplina):
            </p>
            <div className="flex flex-wrap gap-2">
              {treeQuery.data.topics.map((t) => {
                const active = selectedTopicIds.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      setSelectedTopicIds((prev) =>
                        prev.includes(t.id)
                          ? prev.filter((id) => id !== t.id)
                          : [...prev, t.id]
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                      active
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    {t.code ? `${t.code}: ` : ""}
                    {t.title}
                  </button>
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
          onClick={() => handleCreateExam()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
        >
          {creating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Montando caderno de prova...</span>
            </>
          ) : (
            <>
              <ClipboardCheck className="h-4 w-4" />
              <span>Iniciar Simulado</span>
            </>
          )}
        </button>
      </div>

      {/* Histórico de Simulados */}
      {pastExams.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Histórico de Simulados
            </h2>
          </div>

          <div className="space-y-2.5">
            {pastExams.map((exam) => (
              <div
                key={exam.id}
                className="p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {exam.title}
                  </p>
                  <p className="text-xs text-slate-500">
                    {new Date(exam.started_at).toLocaleString("pt-BR")} •{" "}
                    {exam.question_ids.length} questões •{" "}
                    {exam.status === "concluida"
                      ? `Nota: ${exam.score_percentage}%`
                      : "Em andamento"}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenExistingExam(exam.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>
                      {exam.status === "concluida" ? "Ver Relatório" : "Retomar"}
                    </span>
                  </button>

                  {exam.status === "concluida" && (
                    <button
                      type="button"
                      onClick={() =>
                        handleCreateExam(
                          exam.config?.topic_ids ?? [],
                          exam.question_ids.length
                        )
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-medium cursor-pointer"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      <span>Refazer com questões inéditas</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};