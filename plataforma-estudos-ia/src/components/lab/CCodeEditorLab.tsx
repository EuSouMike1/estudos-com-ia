import React, { useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Play,
  RotateCcw,
  Terminal,
  XCircle,
} from "lucide-react";
import { CExecutionResponse, CodeTestCase } from "../../domain/types";
import { codeExecutionService } from "../../services/codeExecutionService";

interface CCodeEditorLabProps {
  code: string;
  onChange: (nextCode: string) => void;
  defaultCode?: string;
  testCases?: CodeTestCase[];
  onExecutionComplete?: (result: CExecutionResponse) => void;
  readOnly?: boolean;
}

export const CCodeEditorLab: React.FC<CCodeEditorLabProps> = ({
  code,
  onChange,
  defaultCode = "",
  testCases,
  onExecutionComplete,
  readOnly = false,
}) => {
  const [stdinText, setStdinText] = useState("");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<CExecutionResponse | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);

  const lineCount = Math.max(code.split("\n").length, 12);

  function handleScroll() {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = code.substring(0, start) + "    " + code.substring(end);
      onChange(updated);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 4;
      });
    }
  }

  async function handleRun(runAutomatedTests: boolean) {
    setRunning(true);
    try {
      const response = await codeExecutionService.runC17Code({
        sourceCode: code,
        customStdin: stdinText,
        testCases: runAutomatedTests ? testCases : undefined,
      });
      setResult(response);
      onExecutionComplete?.(response);
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="border border-slate-300 rounded-2xl overflow-hidden bg-white">
      {/* Barra superior do editor */}
      <div className="bg-slate-900 text-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-mono">
          <Terminal className="h-4 w-4 text-indigo-400" />
          <span>main.c • Padrão ISO C17 (-std=c17 -Wall -Wextra)</span>
        </div>

        <div className="flex items-center gap-2">
          {!readOnly && defaultCode && (
            <button
              type="button"
              onClick={() => {
                onChange(defaultCode);
                setResult(null);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restaurar</span>
            </button>
          )}

          <button
            type="button"
            disabled={running || !code.trim()}
            onClick={() => handleRun(false)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
          >
            {running ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            <span>Compilar e Executar</span>
          </button>

          {testCases && testCases.length > 0 && (
            <button
              type="button"
              disabled={running || !code.trim()}
              onClick={() => handleRun(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
            >
              <span>Executar Casos de Teste ({testCases.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* Área de código com numeração de linhas */}
      <div className="flex bg-slate-950 text-slate-100 font-mono text-xs sm:text-[13px] leading-6 h-72">
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-11 py-3 px-2 text-right text-slate-500 bg-slate-900/70 select-none overflow-hidden border-r border-slate-800 shrink-0"
        >
          {Array.from({ length: lineCount }, (_, idx) => (
            <div key={idx}>{idx + 1}</div>
          ))}
        </div>
        <textarea
          ref={textareaRef}
          value={code}
          readOnly={readOnly}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
          placeholder="#include <stdio.h>&#10;&#10;int main(void) {&#10;    return 0;&#10;}"
          className="flex-1 p-3 bg-transparent text-slate-100 resize-none focus:outline-none overflow-auto whitespace-pre"
        />
      </div>

      {/* Entrada Padrão (stdin) */}
      <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-2">
        <label className="block text-xs font-semibold text-slate-700">
          Entrada de Dados (stdin — valores lidos pelo scanf / fgets, um por
          linha ou separados por espaço):
        </label>
        <textarea
          rows={2}
          value={stdinText}
          onChange={(e) => setStdinText(e.target.value)}
          placeholder="Ex.: 10 25"
          className="w-full rounded-lg border border-slate-300 bg-white p-2.5 font-mono text-xs focus:border-indigo-600 focus:outline-none"
        />
      </div>

      {/* Console de Saída / Compilação */}
      {result && (
        <div className="p-4 border-t border-slate-200 bg-white space-y-3">
          {!result.configured ? (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs sm:text-sm flex items-start gap-2.5">
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Compilador isolado C17 não configurado neste servidor
                </p>
                <p>{result.message}</p>
                <p className="text-xs text-amber-800">
                  Para ativar a compilação real, configure a secret{" "}
                  <code className="font-mono bg-amber-100 px-1 rounded">
                    JUDGE0_API_URL
                  </code>{" "}
                  no Supabase Edge Functions. Você ainda pode enviar seu código
                  para análise pedagógica da IA nas questões práticas.
                </p>
              </div>
            </div>
          ) : result.error ? (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm">
              {result.error}
            </div>
          ) : result.mode === "interactive" ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span
                  className={`font-semibold px-2.5 py-0.5 rounded-full ${
                    result.compiled && result.status?.id === 3
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-rose-50 text-rose-700 border border-rose-200"
                  }`}
                >
                  Status: {result.status?.description}
                </span>
                {result.time && (
                  <span className="text-slate-500 font-mono">
                    Tempo: {result.time}s • Memória: {result.memory ?? 0} KB
                  </span>
                )}
              </div>

              {result.compile_output && (
                <div>
                  <p className="text-xs font-semibold text-amber-800 mb-1">
                    Mensagens do Compilador (GCC):
                  </p>
                  <pre className="p-3 rounded-lg bg-slate-900 text-amber-300 text-xs overflow-x-auto">
                    {result.compile_output}
                  </pre>
                </div>
              )}

              <div>
                <p className="text-xs font-semibold text-slate-700 mb-1">
                  Saída do Programa (stdout):
                </p>
                <pre className="p-3 rounded-lg bg-slate-950 text-emerald-300 text-xs overflow-x-auto min-h-12">
                  {result.stdout || "(nenhuma saída produzida)"}
                </pre>
              </div>

              {result.stderr && (
                <div>
                  <p className="text-xs font-semibold text-rose-700 mb-1">
                    Saída de Erro (stderr):
                  </p>
                  <pre className="p-3 rounded-lg bg-rose-950 text-rose-200 text-xs overflow-x-auto">
                    {result.stderr}
                  </pre>
                </div>
              )}
            </div>
          ) : (
            result.results && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  {result.all_passed ? (
                    <span className="text-emerald-700 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" />
                      Todos os casos de teste passaram!
                    </span>
                  ) : (
                    <span className="text-rose-700 flex items-center gap-1.5">
                      <XCircle className="h-4 w-4" />
                      Alguns casos de teste falharam
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  {result.results.map((tc, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                        tc.passed
                          ? "bg-emerald-50/50 border-emerald-200"
                          : "bg-rose-50/50 border-rose-200"
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span>
                          Caso {idx + 1}: {tc.description}
                        </span>
                        <span
                          className={
                            tc.passed ? "text-emerald-700" : "text-rose-700"
                          }
                        >
                          {tc.passed ? "PASSOU" : tc.status_description}
                        </span>
                      </div>
                      {tc.compile_output && (
                        <pre className="p-2 rounded bg-slate-900 text-amber-300 overflow-x-auto">
                          {tc.compile_output}
                        </pre>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono">
                        <div className="bg-white p-2 rounded border border-slate-200">
                          <span className="text-[10px] text-slate-400 block">
                            Entrada:
                          </span>
                          {tc.input || "(vazia)"}
                        </div>
                        <div className="bg-white p-2 rounded border border-slate-200">
                          <span className="text-[10px] text-slate-400 block">
                            Esperado:
                          </span>
                          {tc.expected_output}
                        </div>
                        <div className="bg-white p-2 rounded border border-slate-200">
                          <span className="text-[10px] text-slate-400 block">
                            Obtido:
                          </span>
                          {tc.actual_output || "(vazio)"}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
};