import React, { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpen,
  History,
  Loader2,
  NotebookPen,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { supabase } from "../services/supabaseClient";
import { studyService } from "../services/studyService";
import { curriculumService } from "../services/curriculumService";
import {
  MASTERY_LABELS,
  MasteryEstimate,
  StudyMaterialRecord,
  StudyMode,
  Topic,
} from "../domain/types";
import { StudyArticleRenderer } from "../components/study/StudyArticleRenderer";

interface TopicStudyPageProps {
  userId: string;
}

const STUDY_MODES: Array<{ value: StudyMode; label: string; desc: string }> = [
  {
    value: "completo",
    label: "Estudo Completo",
    desc: "Fundamentos, funcionamento interno, Portugol, C17, erros e exercícios.",
  },
  {
    value: "pontos_fracos",
    label: "Focado nos Pontos Fracos",
    desc: "Prioriza exatamente as competências onde você errou no diagnóstico.",
  },
  {
    value: "aprofundada",
    label: "Explicação Aprofundada",
    desc: "Detalha o porquê técnico, memória e casos de borda.",
  },
  {
    value: "explicacao_alternativa",
    label: "Nova Explicação (Analogias)",
    desc: "Aborda o mesmo conteúdo por outro ângulo didático com analogias.",
  },
  {
    value: "comparacao",
    label: "Comparação entre Conceitos",
    desc: "Contrasta estruturas e comandos parecidos para eliminar dúvidas.",
  },
  {
    value: "revisao_prova",
    label: "Revisão antes da Prova",
    desc: "Foco em pegadinhas, interpretação de código e síntese.",
  },
  {
    value: "revisao_resumida",
    label: "Revisão Resumida",
    desc: "Recapitulação estruturada rápida.",
  },
];

export const TopicStudyPage: React.FC<TopicStudyPageProps> = ({ userId }) => {
  const { topicId = "" } = useParams<{ topicId: string }>();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const [studyMode, setStudyMode] = useState<StudyMode>("completo");
  const [selectedSubtopicId, setSelectedSubtopicId] = useState<string>(
    searchParams.get("subtopic") ?? ""
  );
  const [customDoubt, setCustomDoubt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeMaterial, setActiveMaterial] =
    useState<StudyMaterialRecord | null>(null);

  // Anotações pessoais do tópico
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  const topicQuery = useQuery({
    queryKey: ["topic-detail", topicId],
    enabled: Boolean(topicId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("topics")
        .select("*, subtopics(*), competencies(*)")
        .eq("id", topicId)
        .single();
      if (error || !data) throw new Error("Tópico não encontrado.");
      return data as Topic;
    },
  });

  const materialsQuery = useQuery({
    queryKey: ["topic-materials", userId, topicId],
    enabled: Boolean(topicId),
    queryFn: () => studyService.listMaterialsForTopic(userId, topicId),
  });

  const masteryQuery = useQuery({
    queryKey: ["topic-mastery", userId, topicId],
    enabled: Boolean(topicId),
    queryFn: async () => {
      const { data } = await supabase
        .from("mastery_estimates")
        .select("*")
        .eq("user_id", userId)
        .eq("topic_id", topicId)
        .is("competency_slug", null)
        .maybeSingle();
      return data as MasteryEstimate | null;
    },
  });

  const notesQuery = useQuery({
    queryKey: ["topic-notes", userId, topicId],
    enabled: Boolean(topicId),
    queryFn: () => curriculumService.listNotes(userId, topicId),
  });

  useEffect(() => {
    if (!activeMaterial && materialsQuery.data && materialsQuery.data.length > 0) {
      setActiveMaterial(materialsQuery.data[0]);
    }
  }, [activeMaterial, materialsQuery.data]);

  async function handleGenerateMaterial() {
    if (!topicId) return;
    setErrorMsg(null);
    setGenerating(true);
    try {
      const created = await studyService.generatePersonalizedMaterial({
        topicId,
        subtopicId: selectedSubtopicId || null,
        studyMode,
        customDoubt,
      });
      setActiveMaterial(created);
      setCustomDoubt("");
      queryClient.invalidateQueries({
        queryKey: ["topic-materials", userId, topicId],
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Não foi possível gerar o material agora."
      );
    } finally {
      setGenerating(false);
    }
  }

  async function handleSaveNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteBody.trim() || !topicId) return;
    setSavingNote(true);
    try {
      await curriculumService.saveNote({
        userId,
        topicId,
        subtopicId: selectedSubtopicId || null,
        title: noteTitle.trim() || `Anotação — ${topicQuery.data?.title ?? ""}`,
        contentMarkdown: noteBody,
      });
      setNoteTitle("");
      setNoteBody("");
      queryClient.invalidateQueries({
        queryKey: ["topic-notes", userId, topicId],
      });
    } finally {
      setSavingNote(false);
    }
  }

  async function handleDeleteNote(noteId: string) {
    await curriculumService.deleteNote(noteId);
    queryClient.invalidateQueries({
      queryKey: ["topic-notes", userId, topicId],
    });
  }

  const topic = topicQuery.data;
  const masteryLevel = masteryQuery.data?.level ?? "nao_avaliado";
  const badge = MASTERY_LABELS[masteryLevel];

  return (
    <div className="space-y-6">
      {/* Navegação superior */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/disciplinas"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Voltar para Disciplinas</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/atividades?topic=${topicId}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-800"
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
            <span>Gerar Exercícios deste Tópico</span>
          </Link>
          <Link
            to={`/diagnostico?topic=${topicId}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium"
          >
            <span>Testar Conhecimento</span>
          </Link>
        </div>
      </div>

      {/* Cabeçalho do Tópico */}
      {topic && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {topic.code && (
              <span className="text-xs font-mono font-semibold px-2.5 py-0.5 rounded bg-slate-100 text-slate-700">
                {topic.code}
              </span>
            )}
            <span
              className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${badge.badgeClass}`}
            >
              {badge.label}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{topic.title}</h1>
          {topic.description && (
            <p className="text-sm text-slate-600">{topic.description}</p>
          )}
        </div>
      )}

      {/* Painel de Configuração e Geração de Estudo Personalizado */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">
            Elaborar Material de Estudo Personalizado
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Abordagem de Estudo
            </label>
            <select
              value={studyMode}
              onChange={(e) => setStudyMode(e.target.value as StudyMode)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {STUDY_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label} — {m.desc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Subtópico Específico (opcional)
            </label>
            <select
              value={selectedSubtopicId}
              onChange={(e) => setSelectedSubtopicId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Todos os subtópicos do módulo</option>
              {(topic?.subtopics ?? []).map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Dúvida específica ou pedido para a IA (opcional)
          </label>
          <input
            type="text"
            value={customDoubt}
            onChange={(e) => setCustomDoubt(e.target.value)}
            placeholder="Ex.: Não entendi como calcular a soma de cada coluna de uma matriz usando dois laços for..."
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={generating}
            onClick={handleGenerateMaterial}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Elaborando material aprofundado...</span>
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4" />
                <span>
                  {activeMaterial
                    ? "Gerar nova explicação / material"
                    : "Gerar material de estudo agora"}
                </span>
              </>
            )}
          </button>

          {/* Seletor de materiais já gerados neste tópico */}
          {materialsQuery.data && materialsQuery.data.length > 0 && (
            <div className="flex items-center gap-2 text-xs">
              <History className="h-4 w-4 text-slate-500" />
              <span className="text-slate-600">Histórico salvo:</span>
              <select
                value={activeMaterial?.id ?? ""}
                onChange={(e) => {
                  const found = materialsQuery.data?.find(
                    (m) => m.id === e.target.value
                  );
                  if (found) setActiveMaterial(found);
                }}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              >
                {materialsQuery.data.map((m, idx) => (
                  <option key={m.id} value={m.id}>
                    #{materialsQuery.data!.length - idx} — {m.study_mode} (
                    {new Date(m.created_at).toLocaleDateString("pt-BR")})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Conteúdo Gerado */}
      {activeMaterial ? (
        <StudyArticleRenderer
          content={activeMaterial.structured_content}
          modelUsed={activeMaterial.model_used}
          createdAt={activeMaterial.created_at}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
          <p className="text-base font-semibold text-slate-800">
            Nenhum material gerado neste tópico ainda
          </p>
          <p className="text-sm text-slate-600 max-w-xl mx-auto">
            Clique em <strong>"Gerar material de estudo agora"</strong> acima para
            receber uma aula estruturada com fundamentos, funcionamento interno,
            exemplos em Portugol Studio e C17 e exercícios de fixação.
          </p>
        </div>
      )}

      {/* Bloco de Anotações Pessoais do Estudante */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <NotebookPen className="h-5 w-5 text-indigo-600" />
          <h3 className="text-base font-bold text-slate-900">
            Minhas Anotações neste Tópico
          </h3>
        </div>

        <form onSubmit={handleSaveNote} className="space-y-3">
          <input
            type="text"
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            placeholder="Título da anotação (ex.: Resumo de índices em C)..."
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
          />
          <textarea
            rows={3}
            required
            value={noteBody}
            onChange={(e) => setNoteBody(e.target.value)}
            placeholder="Escreva suas observações, regras importantes ou dúvidas resolvidas..."
            className="w-full rounded-lg border border-slate-300 p-3 text-sm"
          />
          <button
            type="submit"
            disabled={savingNote || !noteBody.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Salvar anotação</span>
          </button>
        </form>

        {notesQuery.data && notesQuery.data.length > 0 && (
          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            {notesQuery.data.map((note) => (
              <div
                key={note.id}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-900">
                    {note.title}
                  </p>
                  <p className="text-sm text-slate-700 whitespace-pre-line">
                    {note.content_markdown}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Salvo em {new Date(note.updated_at).toLocaleString("pt-BR")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteNote(note.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600"
                  title="Excluir anotação"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};