import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, NotebookPen, Search, Star, Trash2 } from "lucide-react";
import { curriculumService } from "../services/curriculumService";
import { supabase } from "../services/supabaseClient";
import { Topic } from "../domain/types";

interface NotesFavoritesPageProps {
  userId: string;
}

export const NotesFavoritesPage: React.FC<NotesFavoritesPageProps> = ({
  userId,
}) => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");

  const notesQuery = useQuery({
    queryKey: ["all-notes", userId],
    queryFn: () => curriculumService.listNotes(userId),
  });

  const favoritesQuery = useQuery({
    queryKey: ["favorites", userId],
    queryFn: () => curriculumService.listFavorites(userId),
  });

  const topicsQuery = useQuery({
    queryKey: ["all-topics-lookup"],
    queryFn: async () => {
      const { data } = await supabase.from("topics").select("*");
      return (data ?? []) as Topic[];
    },
  });

  const topicMap = new Map((topicsQuery.data ?? []).map((t) => [t.id, t]));

  const favoriteTopics = (favoritesQuery.data ?? [])
    .filter((f) => f.entity_type === "topic")
    .map((f) => topicMap.get(f.entity_id))
    .filter((t): t is Topic => Boolean(t));

  const filteredNotes = (notesQuery.data ?? []).filter((n) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      n.title.toLowerCase().includes(q) ||
      n.content_markdown.toLowerCase().includes(q)
    );
  });

  async function handleDeleteNote(noteId: string) {
    await curriculumService.deleteNote(noteId);
    queryClient.invalidateQueries({ queryKey: ["all-notes", userId] });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Anotações Pessoais e Favoritos
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Acesse rapidamente seus módulos favoritados e todas as anotações
          criadas durante seus estudos.
        </p>
      </div>

      {/* Tópicos Favoritos */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Star className="h-5 w-5 text-amber-500 fill-amber-400" />
          <h2 className="text-base font-bold text-slate-900">
            Tópicos Favoritados
          </h2>
        </div>

        {favoriteTopics.length === 0 ? (
          <p className="text-sm text-slate-500">
            Nenhum tópico favoritado ainda. Clique na estrela ao lado de
            qualquer módulo em{" "}
            <Link to="/disciplinas" className="text-indigo-600 underline">
              Disciplinas
            </Link>{" "}
            para fixá-lo aqui.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {favoriteTopics.map((t) => (
              <Link
                key={t.id}
                to={`/estudar/${t.id}`}
                className="p-3.5 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 flex items-center justify-between gap-2"
              >
                <span className="text-sm font-medium text-slate-900">
                  {t.code ? `${t.code} — ` : ""}
                  {t.title}
                </span>
                <BookOpen className="h-4 w-4 text-indigo-600 shrink-0" />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Todas as Anotações */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2">
            <NotebookPen className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Caderno de Anotações ({filteredNotes.length})
            </h2>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar nas anotações..."
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
            />
          </div>
        </div>

        {filteredNotes.length === 0 ? (
          <p className="text-sm text-slate-500">
            Nenhuma anotação encontrada. Abra qualquer módulo para registrar
            resumos e observações pessoais.
          </p>
        ) : (
          <div className="space-y-3">
            {filteredNotes.map((note) => {
              const t = topicMap.get(note.topic_id);
              return (
                <div
                  key={note.id}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    {t && (
                      <Link
                        to={`/estudar/${t.id}`}
                        className="text-xs font-medium text-indigo-700 hover:underline"
                      >
                        {t.code ? `${t.code} — ` : ""}
                        {t.title}
                      </Link>
                    )}
                    <p className="text-sm font-bold text-slate-900">
                      {note.title}
                    </p>
                    <p className="text-sm text-slate-700 whitespace-pre-line">
                      {note.content_markdown}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteNote(note.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};