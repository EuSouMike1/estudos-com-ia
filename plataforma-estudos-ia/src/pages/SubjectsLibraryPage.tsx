import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  ChevronRight,
  FolderPlus,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Star,
  Stethoscope,
  Trash2,
} from "lucide-react";
import { curriculumService } from "../services/curriculumService";
import { supabase } from "../services/supabaseClient";
import { MASTERY_LABELS, MasteryEstimate } from "../domain/types";
import { SyllabusReviewModal } from "../components/library/SyllabusReviewModal";

interface SubjectsLibraryPageProps {
  userId: string;
}

export const SubjectsLibraryPage: React.FC<SubjectsLibraryPageProps> = ({
  userId,
}) => {
  const queryClient = useQueryClient();
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");
  const [showNewSubjectModal, setShowNewSubjectModal] = useState(false);
  const [newTopicTitle, setNewTopicTitle] = useState("");
  const [addingTopic, setAddingTopic] = useState(false);

  const subjectsQuery = useQuery({
    queryKey: ["subjects"],
    queryFn: () => curriculumService.listSubjects(),
  });

  useEffect(() => {
    if (!selectedSubjectId && subjectsQuery.data && subjectsQuery.data.length > 0) {
      setSelectedSubjectId(subjectsQuery.data[0].id);
    }
  }, [selectedSubjectId, subjectsQuery.data]);

  const treeQuery = useQuery({
    queryKey: ["subject-tree", selectedSubjectId],
    enabled: Boolean(selectedSubjectId),
    queryFn: () => curriculumService.getSubjectTree(selectedSubjectId),
  });

  const masteryQuery = useQuery({
    queryKey: ["subject-mastery", userId, selectedSubjectId],
    enabled: Boolean(selectedSubjectId),
    queryFn: async () => {
      const { data } = await supabase
        .from("mastery_estimates")
        .select("*")
        .eq("user_id", userId)
        .eq("subject_id", selectedSubjectId)
        .is("competency_slug", null);
      return (data ?? []) as MasteryEstimate[];
    },
  });

  const favoritesQuery = useQuery({
    queryKey: ["favorites", userId],
    queryFn: () => curriculumService.listFavorites(userId),
  });

  const favoriteTopicIds = new Set(
    (favoritesQuery.data ?? [])
      .filter((f) => f.entity_type === "topic")
      .map((f) => f.entity_id)
  );

  const masteryByTopic = new Map(
    (masteryQuery.data ?? []).map((m) => [m.topic_id, m])
  );

  const filteredTopics = (treeQuery.data?.topics ?? []).filter((t) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    const matchTopic =
      t.title.toLowerCase().includes(q) ||
      (t.description ?? "").toLowerCase().includes(q) ||
      (t.code ?? "").toLowerCase().includes(q);
    const matchSub = (t.subtopics ?? []).some((s) =>
      s.title.toLowerCase().includes(q)
    );
    return matchTopic || matchSub;
  });

  async function handleToggleFavorite(topicId: string) {
    await curriculumService.toggleFavorite({
      userId,
      entityType: "topic",
      entityId: topicId,
    });
    queryClient.invalidateQueries({ queryKey: ["favorites", userId] });
  }

  async function handleAddCustomTopic(e: React.FormEvent) {
    e.preventDefault();
    if (!newTopicTitle.trim() || !selectedSubjectId) return;
    setAddingTopic(true);
    try {
      await curriculumService.addTopicToSubject({
        userId,
        subjectId: selectedSubjectId,
        title: newTopicTitle,
        description: "Tópico adicionado pelo estudante.",
        orderIndex: (treeQuery.data?.topics.length ?? 0) + 1,
      });
      setNewTopicTitle("");
      queryClient.invalidateQueries({
        queryKey: ["subject-tree", selectedSubjectId],
      });
    } finally {
      setAddingTopic(false);
    }
  }

  async function handleDeleteCustomSubject(subjectId: string) {
    if (!window.confirm("Excluir esta disciplina personalizada e seus tópicos?")) {
      return;
    }
    await curriculumService.deleteSubject(subjectId);
    setSelectedSubjectId("");
    queryClient.invalidateQueries({ queryKey: ["subjects"] });
  }

  const currentSubject = treeQuery.data?.subject;

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Disciplinas e Biblioteca de Conteúdos
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Todos os módulos estão desbloqueados desde o início. Escolha qualquer
            assunto para estudar em profundidade ou avaliar seu domínio.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewSubjectModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shrink-0 cursor-pointer"
        >
          <FolderPlus className="h-4 w-4" />
          <span>Nova Disciplina / Importar Ementa</span>
        </button>
      </div>

      {/* Seletor de Disciplinas */}
      <div className="flex flex-wrap items-center gap-2">
        {(subjectsQuery.data ?? []).map((subj) => {
          const active = subj.id === selectedSubjectId;
          return (
            <button
              key={subj.id}
              type="button"
              onClick={() => setSelectedSubjectId(subj.id)}
              className={`px-4 py-2 rounded-xl text-sm font-medium border transition cursor-pointer ${
                active
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
              }`}
            >
              {subj.title}
            </button>
          );
        })}
      </div>

      {treeQuery.isLoading ? (
        <div className="flex items-center gap-2 text-sm text-slate-500 py-12">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          <span>Carregando estrutura curricular...</span>
        </div>
      ) : (
        currentSubject && (
          <>
            {/* Card Resumo da Disciplina */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900">
                    {currentSubject.title}
                  </h2>
                  {currentSubject.primary_language && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
                      {currentSubject.primary_language}
                    </span>
                  )}
                  {currentSubject.pseudocode_dialect && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-teal-50 text-teal-700 border border-teal-200">
                      {currentSubject.pseudocode_dialect}
                    </span>
                  )}
                </div>
                {currentSubject.description && (
                  <p className="text-sm text-slate-600">
                    {currentSubject.description}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  to={`/diagnostico?subject=${currentSubject.id}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium"
                >
                  <Stethoscope className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Diagnóstico da Disciplina</span>
                </Link>
                {!currentSubject.is_system && (
                  <button
                    type="button"
                    onClick={() => handleDeleteCustomSubject(currentSubject.id)}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    title="Excluir disciplina personalizada"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Busca de conteúdos */}
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Pesquisar módulo ou subtópico (ex.: vetores, matrizes, scanf, tabela-verdade, laços)..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            {/* Lista de Módulos (100% abertos) */}
            <div className="space-y-4">
              {filteredTopics.map((topic) => {
                const mastery = masteryByTopic.get(topic.id);
                const level = mastery?.level ?? "nao_avaliado";
                const badgeInfo = MASTERY_LABELS[level];
                const isFav = favoriteTopicIds.has(topic.id);
                const isPriority = topic.pedagogical_priority >= 2;

                return (
                  <div
                    key={topic.id}
                    className={`bg-white border rounded-2xl p-5 transition ${
                      isPriority
                        ? "border-indigo-300 ring-1 ring-indigo-100"
                        : "border-slate-200"
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                      <div className="space-y-2 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {topic.code && (
                            <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                              {topic.code}
                            </span>
                          )}
                          <h3 className="text-base sm:text-lg font-bold text-slate-900">
                            {topic.title}
                          </h3>
                          {isPriority && (
                            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-600 text-white">
                              Atenção Especial • Ensino desde o zero
                            </span>
                          )}
                          <span
                            className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${badgeInfo.badgeClass}`}
                          >
                            {badgeInfo.label}
                            {mastery?.accuracy_rate !== null &&
                            mastery?.accuracy_rate !== undefined
                              ? ` (${mastery.accuracy_rate}%)`
                              : ""}
                          </span>
                        </div>

                        {topic.description && (
                          <p className="text-sm text-slate-600">
                            {topic.description}
                          </p>
                        )}

                        {/* Subtópicos */}
                        {topic.subtopics && topic.subtopics.length > 0 && (
                          <div className="pt-2 flex flex-wrap gap-1.5">
                            {topic.subtopics.map((sub) => (
                              <Link
                                key={sub.id}
                                to={`/estudar/${topic.id}?subtopic=${sub.id}`}
                                className="text-xs px-2.5 py-1 rounded-md bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 transition"
                              >
                                {sub.title}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Ações diretas do módulo */}
                      <div className="flex flex-wrap lg:flex-col items-stretch gap-2 shrink-0">
                        <Link
                          to={`/estudar/${topic.id}`}
                          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-medium"
                        >
                          <BookOpen className="h-4 w-4" />
                          <span>Estudar Módulo</span>
                          <ChevronRight className="h-4 w-4" />
                        </Link>

                        <div className="flex items-center gap-2">
                          <Link
                            to={`/diagnostico?topic=${topic.id}`}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium"
                          >
                            <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                            <span>Diagnosticar</span>
                          </Link>

                          <button
                            type="button"
                            onClick={() => handleToggleFavorite(topic.id)}
                            aria-label="Favoritar tópico"
                            className={`p-2 rounded-lg border transition cursor-pointer ${
                              isFav
                                ? "bg-amber-50 border-amber-200 text-amber-600"
                                : "border-slate-200 text-slate-400 hover:text-slate-700"
                            }`}
                          >
                            <Star
                              className={`h-4 w-4 ${isFav ? "fill-amber-400" : ""}`}
                            />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Adicionar novo tópico livremente na disciplina */}
            <form
              onSubmit={handleAddCustomTopic}
              className="bg-white border border-dashed border-slate-300 rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
            >
              <input
                type="text"
                value={newTopicTitle}
                onChange={(e) => setNewTopicTitle(e.target.value)}
                placeholder="Adicionar novo tópico nesta disciplina (ex.: Funções, Ponteiros, Recursividade)..."
                className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={addingTopic || !newTopicTitle.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-medium cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Adicionar Tópico</span>
              </button>
            </form>
          </>
        )
      )}

      {showNewSubjectModal && (
        <SyllabusReviewModal
          userId={userId}
          onClose={() => setShowNewSubjectModal(false)}
          onCreated={(newId) => {
            setShowNewSubjectModal(false);
            setSelectedSubjectId(newId);
            queryClient.invalidateQueries({ queryKey: ["subjects"] });
          }}
        />
      )}
    </div>
  );
};