import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Sparkles } from "lucide-react";
import { curriculumService } from "../services/curriculumService";
import { assessmentService } from "../services/assessmentService";
import {
  AssessmentSession,
  DIFFICULTY_LABELS,
  QUESTION_FORMAT_LABELS,
  QuestionFormat,
  QuestionRecord,
} from "../domain/types";
import { AssessmentRunner } from "../components/assessment/AssessmentRunner";

interface ActivityGeneratorPageProps {
  userId: string;
}

const SELECTABLE_FORMATS: QuestionFormat[] = [
  "multipla_escolha",
  "verdadeiro_falso",
  "interpretar_codigo",
  "identificar_saida",
  "encontrar_erro",
  "corrigir_algoritmo",
  "completar_lacunas",
  "escrever_pseudocodigo",
  "converter_portugol_para_c",
  "converter_c_para_portugol",
  "resolver_problema_c",
  "construir_tabela_verdade",
  "preencher_vetor_matriz",
  "discursiva",
];

export const ActivityGeneratorPage: React.FC<ActivityGeneratorPageProps> = ({
  userId,
}) => {
  const [searchParams] = useSearchParams();
  const preselectedTopic = searchParams.get("topic");

  const [subjectId, setSubjectId] = useState("");
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>(
    preselectedTopic ? [preselectedTopic] : []
  );
  const [questionCount, setQuestionCount] = useState(5);
  const [difficulty, setDifficulty] = useState("intermediario");
  const [selectedFormats, setSelectedFormats] = useState<QuestionFormat[]>([
    "multipla_escolha",
    "interpretar_codigo",
    "identificar_saida",
    "encontrar_erro",
  ]);
  const [focusWeakPoints, setFocusWeakPoints] = useState(false);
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

  function toggleFormat(fmt: QuestionFormat) {
    setSelectedFormats((prev) =>
      prev.includes(fmt) ? prev.filter((f) => f !== fmt) : [...prev, fmt]
    );
  }

  function toggleTopic(id: string) {
    setSelectedTopicIds((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  }

  async function handleGenerate() {
    if (!subjectId || !treeQuery.data) return;
    if (selectedFormats.length === 0) {
      setErrorMsg("Selecione pelo menos um formato de questão.");
      return;
    }

    setErrorMsg(null);
    setGenerating(true);
    try {
      const created = await assessmentService.createSession({
        subjectId,
        topicIds: selectedTopicIds,
        questionCount,
        difficulty,
        formats: selectedFormats,
        sessionType: "atividade",
        sessionTitle: `Lista Personalizada (${questionCount} questões)`,
        focusWeakPoints,
      });
      setActiveSession(created);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao gerar atividades."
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
          Gerador de Atividades e Exercícios
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Monte listas sob medida combinando formatos teóricos, análise de
          código, Portugol Studio e resolução de problemas em C17.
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
              Nível de Dificuldade
            </label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {Object.entries(DIFFICULTY_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
              <option value="mista">Progressiva / Mista</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Quantidade de Questões
            </label>
            <input
              type="number"
              min={1}
              max={15}
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* Tópicos */}
        {treeQuery.data && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">
              Tópicos (deixe desmarcado para incluir toda a disciplina):
            </p>
            <div className="flex flex-wrap gap-2">
              {treeQuery.data.topics.map((t) => {
                const active = selectedTopicIds.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleTopic(t.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                      active
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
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

        {/* Formatos */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-700">
            Formatos de Atividade:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {SELECTABLE_FORMATS.map((fmt) => {
              const checked = selectedFormats.includes(fmt);
              return (
                <label
                  key={fmt}
                  className={`p-2.5 rounded-lg border text-xs flex items-center gap-2 cursor-pointer ${
                    checked
                      ? "bg-indigo-50 border-indigo-300 text-indigo-950 font-medium"
                      : "border-slate-200 text-slate-700"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleFormat(fmt)}
                  />
                  <span>{QUESTION_FORMAT_LABELS[fmt]}</span>
                </label>
              );
            })}
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-800 cursor-pointer">
          <input
            type="checkbox"
            checked={focusWeakPoints}
            onChange={(e) => setFocusWeakPoints(e.target.checked)}
          />
          <span>
            Priorizar competências onde tive erros anteriores (pontos fracos)
          </span>
        </label>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {errorMsg}
          </div>
        )}

        <button
          type="button"
          disabled={generating}
          onClick={handleGenerate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
        >
          {generating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Criando exercícios personalizados...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              <span>Gerar Lista de Atividades</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};