import React, { useState } from "react";
import {
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Scale,
  Target,
} from "lucide-react";
import { StructuredStudyContent } from "../../domain/types";
import { DualLanguageBlock } from "./DualLanguageBlock";

interface StudyArticleRendererProps {
  content: StructuredStudyContent;
  modelUsed: string;
  createdAt: string;
}

export const StudyArticleRenderer: React.FC<StudyArticleRendererProps> = ({
  content,
  modelUsed,
  createdAt,
}) => {
  const { sections } = content;
  const [revealedAnswers, setRevealedAnswers] = useState<Record<number, boolean>>(
    {}
  );

  function toggleQuestion(idx: number) {
    setRevealedAnswers((prev) => ({ ...prev, [idx]: !prev[idx] }));
  }

  return (
    <article className="space-y-8">
      {/* Cabeçalho e Nota de Personalização */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Gerado em {new Date(createdAt).toLocaleString("pt-BR")} • Modelo:{" "}
            <strong className="text-slate-700">{modelUsed}</strong>
          </span>
        </div>

        <h2 className="text-2xl font-bold text-slate-900">
          {content.topic_title}
        </h2>

        {content.personalization_note && (
          <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-sm text-indigo-950">
            <strong>Adaptação pedagógica:</strong> {content.personalization_note}
          </div>
        )}

        {/* Índice Rápido */}
        <div className="pt-2 border-t border-slate-100">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
            Índice deste material
          </p>
          <div className="flex flex-wrap gap-2 text-xs">
            <a href="#sec-conceito" className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700">
              1. Fundamentos
            </a>
            <a href="#sec-aprofundada" className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700">
              2. Como e Por que Funciona
            </a>
            <a href="#sec-exemplos" className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700">
              3. Exemplos Resolvidos
            </a>
            {sections.tabelas_verdade?.length > 0 && (
              <a href="#sec-tabelas" className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700">
                Tabelas-Verdade
              </a>
            )}
            <a href="#sec-erros" className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700">
              4. Erros Frequentes e Pegadinhas
            </a>
            <a href="#sec-verificacao" className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700">
              5. Verificação Ativa
            </a>
          </div>
        </div>
      </div>

      {/* Apresentação, Objetivos e Pré-requisitos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 text-indigo-700 font-semibold text-sm mb-3">
            <Target className="h-4 w-4" />
            <span>Objetivos de Aprendizagem</span>
          </div>
          <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
            {sections.objetivos_aprendizagem.map((obj, idx) => (
              <li key={idx}>{obj}</li>
            ))}
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 text-slate-800 font-semibold text-sm mb-3">
            <BookMarked className="h-4 w-4 text-slate-600" />
            <span>Conhecimentos Fundamentais Necessários</span>
          </div>
          {sections.pre_requisitos.length > 0 ? (
            <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
              {sections.pre_requisitos.map((req, idx) => (
                <li key={idx}>{req}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-600">
              Este assunto parte do zero absoluto, sem pré-requisitos anteriores.
            </p>
          )}
        </div>
      </div>

      {/* Explicação Conceitual e Aprofundada */}
      <section
        id="sec-conceito"
        className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
      >
        <h3 className="text-lg font-bold text-slate-900">
          1. Apresentação e Explicação Conceitual
        </h3>
        <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
          {sections.apresentacao}
        </p>
        <div className="pt-3 border-t border-slate-100 text-sm sm:text-base text-slate-800 leading-relaxed whitespace-pre-line">
          {sections.explicacao_conceitual}
        </div>
      </section>

      <section
        id="sec-aprofundada"
        className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
      >
        <h3 className="text-lg font-bold text-slate-900">
          2. Explicação Aprofundada e Funcionamento Detalhado
        </h3>
        <div className="text-sm sm:text-base text-slate-800 leading-relaxed whitespace-pre-line">
          {sections.explicacao_aprofundada}
        </div>
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 leading-relaxed whitespace-pre-line">
          <p className="font-semibold text-slate-900 mb-1.5">
            Por baixo dos panos (funcionamento interno):
          </p>
          {sections.funcionamento_detalhado}
        </div>
      </section>

      {/* Comparações entre conceitos */}
      {sections.comparacoes_conceitos &&
        sections.comparacoes_conceitos.length > 0 && (
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Scale className="h-5 w-5 text-indigo-600" />
              <h3 className="text-lg font-bold text-slate-900">
                Comparação entre Conceitos Relacionados
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                    <th className="p-3 font-semibold">Conceito A</th>
                    <th className="p-3 font-semibold">Conceito B</th>
                    <th className="p-3 font-semibold">Diferenças Principais</th>
                    <th className="p-3 font-semibold">Quando Usar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {sections.comparacoes_conceitos.map((comp, idx) => (
                    <tr key={idx} className="align-top">
                      <td className="p-3 font-medium text-slate-900">
                        {comp.concept_a}
                      </td>
                      <td className="p-3 font-medium text-slate-900">
                        {comp.concept_b}
                      </td>
                      <td className="p-3 text-slate-700">
                        {comp.key_differences}
                      </td>
                      <td className="p-3 text-slate-700">{comp.when_to_use}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

      {/* Tabelas-Verdade */}
      {sections.tabelas_verdade && sections.tabelas_verdade.length > 0 && (
        <section
          id="sec-tabelas"
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
        >
          <h3 className="text-lg font-bold text-slate-900">Tabelas-Verdade</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {sections.tabelas_verdade.map((tbl, idx) => (
              <div
                key={idx}
                className="border border-slate-200 rounded-xl overflow-hidden"
              >
                <div className="bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-800 border-b border-slate-200">
                  {tbl.title}
                </div>
                <table className="w-full text-center text-sm font-mono">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                      {tbl.headers.map((h, hIdx) => (
                        <th key={hIdx} className="py-2 px-3 font-semibold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tbl.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`py-2 px-3 ${
                              cell === "V" || cell === "1"
                                ? "text-emerald-700 font-semibold"
                                : "text-slate-600"
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Exemplos Práticos Resolvidos */}
      <section id="sec-exemplos" className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900">
          3. Exemplos Práticos Resolvidos Passo a Passo
        </h3>
        {sections.exemplos_praticos.map((ex, idx) => (
          <DualLanguageBlock key={idx} example={ex} index={idx} />
        ))}
      </section>

      {/* Erros Frequentes e Pegadinhas */}
      <section
        id="sec-erros"
        className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
      >
        <div className="flex items-center gap-2 text-rose-700">
          <AlertTriangle className="h-5 w-5" />
          <h3 className="text-lg font-bold text-slate-900">
            4. Erros Frequentes e Pegadinhas de Prova
          </h3>
        </div>

        <div className="space-y-3">
          {sections.erros_frequentes.map((errItem, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl bg-rose-50/60 border border-rose-200 space-y-1.5 text-sm"
            >
              <p className="font-semibold text-rose-950">
                Erro comum: {errItem.mistake}
              </p>
              <p className="text-slate-700">
                <strong>Por que acontece:</strong> {errItem.why_it_happens}
              </p>
              <p className="text-emerald-900">
                <strong>Como evitar/corrigir:</strong> {errItem.how_to_fix}
              </p>
            </div>
          ))}
        </div>

        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
          <p className="text-sm font-semibold text-amber-950 mb-2">
            Pegadinhas comuns em avaliações:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-amber-950">
            {sections.pegadinhas_provas.map((trap, idx) => (
              <li key={idx}>{trap}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Resumo Essencial */}
      <section className="bg-slate-900 text-white rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-indigo-300 font-semibold text-sm">
          <CheckCircle2 className="h-4 w-4" />
          <span>Resumo dos Pontos Essenciais</span>
        </div>
        <ul className="space-y-2 text-sm text-slate-200 list-disc pl-5">
          {sections.resumo_essencial.map((point, idx) => (
            <li key={idx}>{point}</li>
          ))}
        </ul>
      </section>

      {/* Questões de Verificação Ativa */}
      <section
        id="sec-verificacao"
        className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-indigo-600" />
          <h3 className="text-lg font-bold text-slate-900">
            5. Verificação Ativa de Compreensão
          </h3>
        </div>
        <p className="text-sm text-slate-600">
          Tente formular a resposta mentalmente ou nas suas anotações antes de
          revelar o raciocínio esperado.
        </p>

        <div className="space-y-3">
          {sections.questoes_verificacao.map((q, idx) => {
            const isOpen = Boolean(revealedAnswers[idx]);
            return (
              <div
                key={idx}
                className="border border-slate-200 rounded-xl p-4 space-y-3"
              >
                <p className="font-medium text-sm sm:text-base text-slate-900">
                  {idx + 1}. {q.question}
                </p>
                <button
                  type="button"
                  onClick={() => toggleQuestion(idx)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 hover:text-indigo-800 cursor-pointer"
                >
                  {isOpen ? (
                    <>
                      <ChevronUp className="h-4 w-4" />
                      <span>Ocultar raciocínio esperado</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-4 w-4" />
                      <span>Conferir raciocínio esperado</span>
                    </>
                  )}
                </button>
                {isOpen && (
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                    {q.expected_reasoning}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Referências */}
      <footer className="text-xs text-slate-500 px-2">
        <strong>Referências técnicas utilizadas:</strong>{" "}
        {content.references_used.join(" • ")}
      </footer>
    </article>
  );
};