import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Layers, Loader2 } from "lucide-react";
import { curriculumService } from "../services/curriculumService";
import { assessmentService } from "../services/assessmentService";
import { AssessmentSession, QuestionRecord } from "../domain/types";
import { AssessmentRunner } from "../components/assessment/AssessmentRunner";

interface IntegratedReviewPageProps {
  userId: string;
}

export const IntegratedReviewPage: React.FC<IntegratedReviewPageProps> = ({
  userId,
}) => {
  const [subjectId, setSubjectId] = useState("");
  const [mixStrategy, setMixStrategy] = useState<
    "all" | "selected" | "weak" | "progressive"
  >("all");
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([]);
  const [questionCount, setQuestionCount] = useState(6);
  const [generating, setGenerating] = useState(false);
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

  async function handleStartIntegratedReview() {
    if (!subjectId || !treeQuery.data) return;

    if (mixStrategy === "selected" && selectedTopicIds.length < 2) {
      setErrorMsg(
        "Selecione pelo menos 2 tópicos diferentes para criar uma revisão integrada."
      );
      return;
    }

    setErrorMsg(null);
    setGenerating(true);
    try {
      const created = await assessmentService.createSession({
        subjectId,
        topicIds: mixStrategy === "selected" ? selectedTopicIds : [],
        questionCount,
        difficulty: mixStrategy === "progressive" ? "mista" : "dificil",
        formats: [
          "simulado_integrado",
          "interpretar_codigo",
          "encontrar_erro",
          "resolver_problema_c",
          "converter_portugol_para_c",
        ],
        sessionType: "revisao_integrada",
        sessionTitle: "Revisão Integrada Multi-Conceito",
        focusWeakPoints: mixStrategy === "weak",
      });
      setActiveSession(created);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao gerar revisão integrada."
      );
    } finally {
      setGenerating(false);
    }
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
        onExit={() => setActiveSession(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Revisão Integrada e Associação de Conceitos
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Pratique problemas no estilo de prova que exigem combinar vários
          assuntos ao mesmo tempo (ex.: operadores lógicos + laços + vetores e
          matrizes).
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Disciplina
            </label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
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
              Estratégia de Combinação
            </label>
            <select
              value={mixStrategy}
              onChange={(e) =>
                setMixStrategy(
                  e.target.value as "all" | "selected" | "weak" | "progressive"
                )
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="all">Misturar todos os tópicos da matéria</option>
              <option value="weak">
                Misturar priorizando meus pontos fracos
              </option>
              <option value="selected">
                Misturar apenas tópicos selecionados
              </option>
              <option value="progressive">
                Dificuldade progressiva (do básico ao avançado)
              </option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Quantidade de Questões Integradas
            </label>
            <input
              type="number"
              min={2}
              max={12}
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {mixStrategy === "selected" && treeQuery.data && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">
              Escolha 2 ou mais tópicos para combinar:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {treeQuery.data.topics.map((t) => {
                const checked = selectedTopicIds.includes(t.id);
                return (
                  <label
                    key={t.id}
                    className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 cursor-pointer ${
                      checked
                        ? "bg-indigo-50 border-indigo-300 text-indigo-950 font-medium"
                        : "border-slate-200"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedTopicIds((prev) =>
                          prev.includes(t.id)
                            ? prev.filter((id) => id !== t.id)
                            : [...prev, t.id]
                        )
                      }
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
          disabled={generating}
          onClick={handleStartIntegratedReview}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
        >
          {generating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Combinando conceitos e gerando problemas...</span>
            </>
          ) : (
            <>
              <Layers className="h-4 w-4" />
              <span>Iniciar Revisão Integrada</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};