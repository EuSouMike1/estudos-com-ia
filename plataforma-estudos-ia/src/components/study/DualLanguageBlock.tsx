import React, { useState } from "react";
import { Check, Copy, Cpu, FileCode2, Lightbulb, ListOrdered } from "lucide-react";
import { CodeExampleBlock } from "../../domain/types";

interface DualLanguageBlockProps {
  example: CodeExampleBlock;
  index: number;
}

export const DualLanguageBlock: React.FC<DualLanguageBlockProps> = ({
  example,
  index,
}) => {
  const [copiedLang, setCopiedLang] = useState<"portugol" | "c17" | null>(null);

  async function copyCode(text: string, lang: "portugol" | "c17") {
    await navigator.clipboard.writeText(text);
    setCopiedLang(lang);
    setTimeout(() => setCopiedLang(null), 1800);
  }

  return (
    <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
      <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
        <h4 className="font-semibold text-sm sm:text-base">
          Exemplo Resolvido {index + 1}: {example.title}
        </h4>
        <span className="text-xs text-slate-300 hidden sm:inline">
          Lógica &rarr; Portugol Studio &rarr; C17
        </span>
      </div>

      <div className="p-5 space-y-5">
        {/* Etapa 1: Lógica do Problema */}
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-lg p-4">
          <div className="flex items-center gap-2 text-amber-900 font-semibold text-xs uppercase tracking-wide mb-1.5">
            <Lightbulb className="h-4 w-4" />
            <span>Etapa 1 — Lógica e Raciocínio do Problema</span>
          </div>
          <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
            {example.problem_logic}
          </p>
        </div>

        {/* Etapas 2 e 3: Portugol e C17 lado a lado em telas largas, sem misturar sintaxes */}
        {(example.portugol_code || example.c17_code) && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {example.portugol_code && (
              <div className="border border-slate-200 rounded-lg overflow-hidden flex flex-col">
                <div className="bg-slate-100 px-3.5 py-2 border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileCode2 className="h-4 w-4 text-teal-700" />
                    <span className="text-xs font-semibold text-slate-800">
                      Etapa 2 — Pseudocódigo (Portugol Studio)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyCode(example.portugol_code!, "portugol")}
                    className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                  >
                    {copiedLang === "portugol" ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="bg-teal-50/60 px-3.5 py-1.5 text-[11px] text-teal-900 border-b border-teal-100">
                  Representação algorítmica didática (não é código C compilável).
                </div>
                <pre className="p-4 text-xs sm:text-[13px] leading-relaxed bg-slate-950 text-slate-100 overflow-x-auto flex-1">
                  <code>{example.portugol_code}</code>
                </pre>
              </div>
            )}

            {example.c17_code && (
              <div className="border border-slate-200 rounded-lg overflow-hidden flex flex-col">
                <div className="bg-slate-100 px-3.5 py-2 border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Cpu className="h-4 w-4 text-indigo-700" />
                    <span className="text-xs font-semibold text-slate-800">
                      Etapa 3 — Implementação Compilável (C17)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyCode(example.c17_code!, "c17")}
                    className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                  >
                    {copiedLang === "c17" ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="bg-indigo-50/60 px-3.5 py-1.5 text-[11px] text-indigo-900 border-b border-indigo-100">
                  Padrão ISO C17 — pronto para testar no Laboratório C.
                </div>
                <pre className="p-4 text-xs sm:text-[13px] leading-relaxed bg-slate-950 text-slate-100 overflow-x-auto flex-1">
                  <code>{example.c17_code}</code>
                </pre>
              </div>
            )}
          </div>
        )}

        {/* Rastreamento passo a passo (Teste de Mesa) */}
        {example.step_by_step_trace && example.step_by_step_trace.length > 0 && (
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-700 mb-3">
              <ListOrdered className="h-4 w-4 text-indigo-600" />
              <span>Rastreamento de Execução (Teste de Mesa)</span>
            </div>
            <ol className="space-y-2.5">
              {example.step_by_step_trace.map((st) => (
                <li
                  key={st.step}
                  className="text-sm bg-white border border-slate-200 rounded-md p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <div>
                    <span className="font-semibold text-indigo-700 mr-2">
                      Passo {st.step}:
                    </span>
                    <span className="text-slate-800">{st.explanation}</span>
                  </div>
                  {st.variables_state &&
                    Object.keys(st.variables_state).length > 0 && (
                      <div className="flex flex-wrap gap-1.5 shrink-0">
                        {Object.entries(st.variables_state).map(([k, v]) => (
                          <span
                            key={k}
                            className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 border border-slate-300 text-slate-800"
                          >
                            {k} = {v}
                          </span>
                        ))}
                      </div>
                    )}
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </div>
  );
};