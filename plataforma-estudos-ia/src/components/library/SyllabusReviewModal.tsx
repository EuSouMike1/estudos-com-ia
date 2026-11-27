import React, { useState } from "react";
import {
  AlertTriangle,
  FileUp,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { extractTextFromFile } from "../../utils/pdfExtractor";
import { curriculumService } from "../../services/curriculumService";
import { SyllabusExtractionResult } from "../../domain/types";

interface SyllabusReviewModalProps {
  userId: string;
  onClose: () => void;
  onCreated: (newSubjectId: string) => void;
}

export const SyllabusReviewModal: React.FC<SyllabusReviewModalProps> = ({
  userId,
  onClose,
  onCreated,
}) => {
  const [rawText, setRawText] = useState("");
  const [sourceFilename, setSourceFilename] = useState("texto_manual");
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fileWarnings, setFileWarnings] = useState<string[]>([]);

  // Estado editável da disciplina (preenchido manualmente ou pela IA)
  const [draft, setDraft] = useState<SyllabusExtractionResult>({
    suggested_subject_title: "",
    suggested_description: "",
    primary_language: null,
    pseudocode_dialect: null,
    extraction_warnings: [],
    topics: [{ title: "", description: "", subtopics: [""] }],
  });

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setFileWarnings([]);
    try {
      const extracted = await extractTextFromFile(file);
      setRawText(extracted.text);
      setSourceFilename(file.name);
      setFileWarnings(extracted.warnings);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao ler arquivo."
      );
    }
  }

  async function handleAnalyzeWithAI() {
    if (rawText.trim().length < 15) {
      setErrorMsg("Cole a ementa ou envie um arquivo com pelo menos 15 caracteres.");
      return;
    }

    setErrorMsg(null);
    setExtracting(true);
    try {
      const result = await curriculumService.parseSyllabusWithAI(
        rawText,
        sourceFilename
      );
      setDraft({
        ...result,
        extraction_warnings: [
          ...fileWarnings,
          ...(result.extraction_warnings ?? []),
        ],
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Falha na análise com IA."
      );
    } finally {
      setExtracting(false);
    }
  }

  async function handleConfirmAndSave(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.suggested_subject_title.trim()) {
      setErrorMsg("Informe o nome da disciplina.");
      return;
    }

    const validTopics = draft.topics.filter((t) => t.title.trim().length > 0);
    if (validTopics.length === 0) {
      setErrorMsg("Adicione pelo menos um tópico válido.");
      return;
    }

    setErrorMsg(null);
    setSaving(true);
    try {
      const created = await curriculumService.createSubjectWithCurriculum({
        userId,
        title: draft.suggested_subject_title,
        description: draft.suggested_description,
        primaryLanguage: draft.primary_language,
        pseudocodeDialect: draft.pseudocode_dialect,
        topics: validTopics,
      });
      onCreated(created.id);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao salvar disciplina."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Nova Disciplina ou Importação de Ementa / PDF
            </h3>
            <p className="text-xs text-slate-500">
              Extraia tópicos automaticamente de um plano de ensino ou cadastre manualmente.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
              {errorMsg}
            </div>
          )}

          {/* Passo A: Extração por arquivo ou texto */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-800">
                1. Importar Ementa, Lista de Assuntos ou PDF (opcional)
              </span>
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                <FileUp className="h-3.5 w-3.5 text-indigo-600" />
                <span>Enviar PDF / TXT</span>
                <input
                  type="file"
                  accept=".pdf,.txt,.md"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <textarea
              rows={4}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Cole aqui a ementa da disciplina, tópicos da prova ou envie um arquivo PDF acima..."
              className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm focus:border-indigo-600 focus:outline-none"
            />

            <button
              type="button"
              disabled={extracting || rawText.trim().length < 15}
              onClick={handleAnalyzeWithAI}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
            >
              {extracting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              <span>Extrair e organizar conteúdos com IA</span>
            </button>
          </div>

          {/* Alertas de legibilidade/incompletude */}
          {draft.extraction_warnings.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
              <div className="flex items-center gap-2 text-amber-900 font-semibold text-xs">
                <AlertTriangle className="h-4 w-4" />
                <span>Revise antes de confirmar (alertas identificados):</span>
              </div>
              <ul className="list-disc pl-5 text-xs text-amber-900 space-y-1">
                {draft.extraction_warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Passo B: Revisão e edição humana antes de persistir */}
          <form id="new-subject-form" onSubmit={handleConfirmAndSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nome da Disciplina *
                </label>
                <input
                  type="text"
                  required
                  value={draft.suggested_subject_title}
                  onChange={(e) =>
                    setDraft({ ...draft, suggested_subject_title: e.target.value })
                  }
                  placeholder="Ex.: Estrutura de Dados / Cálculo I"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Linguagem Principal (se aplicável)
                </label>
                <input
                  type="text"
                  value={draft.primary_language ?? ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      primary_language: e.target.value || null,
                    })
                  }
                  placeholder="Ex.: C17, Python, ou deixe vazio"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Descrição da Disciplina
              </label>
              <input
                type="text"
                value={draft.suggested_description}
                onChange={(e) =>
                  setDraft({ ...draft, suggested_description: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-800">
                  2. Tópicos e Subtópicos (Revise e edite livremente)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      topics: [
                        ...draft.topics,
                        { title: "", description: "", subtopics: [""] },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:text-indigo-900 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Adicionar tópico</span>
                </button>
              </div>

              {draft.topics.map((topic, tIdx) => (
                <div
                  key={tIdx}
                  className="border border-slate-200 rounded-xl p-4 space-y-3 bg-white"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={topic.title}
                      onChange={(e) => {
                        const updated = [...draft.topics];
                        updated[tIdx] = { ...topic, title: e.target.value };
                        setDraft({ ...draft, topics: updated });
                      }}
                      placeholder={`Título do Tópico ${tIdx + 1}`}
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium"
                    />
                    {draft.topics.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            topics: draft.topics.filter((_, idx) => idx !== tIdx),
                          })
                        }
                        className="p-1.5 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="pl-3 border-l-2 border-slate-200 space-y-2">
                    <p className="text-[11px] font-medium text-slate-500">
                      Subtópicos (separados por linha ou adicione abaixo):
                    </p>
                    <textarea
                      rows={2}
                      value={topic.subtopics.join("\n")}
                      onChange={(e) => {
                        const updated = [...draft.topics];
                        updated[tIdx] = {
                          ...topic,
                          subtopics: e.target.value.split("\n"),
                        };
                        setDraft({ ...draft, topics: updated });
                      }}
                      placeholder="Um subtópico por linha..."
                      className="w-full rounded-lg border border-slate-200 p-2 text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          </form>
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-white cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="new-subject-form"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Confirmar e cadastrar disciplina</span>
          </button>
        </div>
      </div>
    </div>
  );
};