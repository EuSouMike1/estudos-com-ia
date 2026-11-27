import React, { useState } from "react";
import { Code2, FileCode2 } from "lucide-react";
import { CCodeEditorLab } from "../components/lab/CCodeEditorLab";

const C17_TEMPLATES: Array<{ label: string; code: string }> = [
  {
    label: "Base C17 (Entrada e Saída)",
    code: `#include <stdio.h>

int main(void) {
    int a, b;
    if (scanf("%d %d", &a, &b) == 2) {
        printf("Soma = %d\\n", a + b);
    }
    return 0;
}`,
  },
  {
    label: "Vetor Unidimensional (Média e Acima da Média)",
    code: `#include <stdio.h>

#define N 5

int main(void) {
    double v[N];
    double soma = 0.0;

    for (int i = 0; i < N; i++) {
        scanf("%lf", &v[i]);
        soma += v[i];
    }

    double media = soma / N;
    int acima = 0;

    for (int i = 0; i < N; i++) {
        if (v[i] > media) {
            acima++;
        }
    }

    printf("Media: %.2f | Acima: %d\\n", media, acima);
    return 0;
}`,
  },
  {
    label: "Matriz Bidimensional (Soma por Linha)",
    code: `#include <stdio.h>

int main(void) {
    int mat[2][3] = {
        {1, 2, 3},
        {4, 5, 6}
    };

    for (int i = 0; i < 2; i++) {
        int soma_linha = 0;
        for (int j = 0; j < 3; j++) {
            soma_linha += mat[i][j];
        }
        printf("Soma da linha %d = %d\\n", i, soma_linha);
    }

    return 0;
}`,
  },
];

const PORTUGOL_COMPARISON_EXAMPLES = [
  {
    title: "Busca Linear em Vetor",
    portugol: `programa
{
    funcao inicio()
    {
        inteiro numeros[5] = {12, 7, 19, 3, 25}
        inteiro alvo, posicao = -1

        leia(alvo)

        para (inteiro i = 0; i < 5; i++)
        {
            se (numeros[i] == alvo)
            {
                posicao = i
                pare
            }
        }

        escreva("Indice encontrado: ", posicao, "\\n")
    }
}`,
    c17Starter: `#include <stdio.h>

int main(void) {
    int numeros[5] = {12, 7, 19, 3, 25};
    int alvo, posicao = -1;

    // Converta a leitura e o laço do Portugol ao lado para C17:
    if (scanf("%d", &alvo) != 1) return 1;

    for (int i = 0; i < 5; i++) {
        if (numeros[i] == alvo) {
            posicao = i;
            break;
        }
    }

    printf("Indice encontrado: %d\\n", posicao);
    return 0;
}`,
  },
];

export const CodeLabPage: React.FC = () => {
  const [tab, setTab] = useState<"c17" | "portugol">("c17");
  const [editorCode, setEditorCode] = useState(C17_TEMPLATES[0].code);
  const [conversionCode, setConversionCode] = useState(
    PORTUGOL_COMPARISON_EXAMPLES[0].c17Starter
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Laboratório Prático: C17 &amp; Portugol Studio
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Escreva, compile e teste programas em C17 ou pratique a conversão de
          algoritmos representados em Portugol Studio.
        </p>
      </div>

      {/* Seletor de Modo */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab("c17")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border cursor-pointer ${
            tab === "c17"
              ? "bg-slate-900 text-white border-slate-900"
              : "bg-white text-slate-700 border-slate-200"
          }`}
        >
          <Code2 className="h-4 w-4" />
          <span>Editor Livre C17</span>
        </button>

        <button
          type="button"
          onClick={() => setTab("portugol")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border cursor-pointer ${
            tab === "portugol"
              ? "bg-slate-900 text-white border-slate-900"
              : "bg-white text-slate-700 border-slate-200"
          }`}
        >
          <FileCode2 className="h-4 w-4" />
          <span>Portugol Studio &rarr; C17</span>
        </button>
      </div>

      {tab === "c17" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-600">
              Carregar modelo pronto:
            </span>
            {C17_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => setEditorCode(tpl.code)}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
              >
                {tpl.label}
              </button>
            ))}
          </div>

          <CCodeEditorLab code={editorCode} onChange={setEditorCode} />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 text-xs sm:text-sm text-teal-950">
            <strong>Importante:</strong> O código à esquerda está escrito em{" "}
            <strong>Portugol Studio</strong> (pseudocódigo didático e não
            compilável diretamente como C). Use-o como referência algorítmica
            para escrever e testar a implementação equivalente em{" "}
            <strong>C17</strong> à direita.
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
            <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
              <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 text-xs font-semibold text-slate-800">
                Algoritmo em Portugol Studio —{" "}
                {PORTUGOL_COMPARISON_EXAMPLES[0].title}
              </div>
              <pre className="p-4 bg-slate-950 text-teal-200 text-xs sm:text-[13px] leading-relaxed overflow-x-auto">
                <code>{PORTUGOL_COMPARISON_EXAMPLES[0].portugol}</code>
              </pre>
            </div>

            <CCodeEditorLab
              code={conversionCode}
              onChange={setConversionCode}
              defaultCode={PORTUGOL_COMPARISON_EXAMPLES[0].c17Starter}
            />
          </div>
        </div>
      )}
    </div>
  );
};