import React from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BookOpen,
  CalendarClock,
  Check,
  Loader2,
  Sparkles,
  Stethoscope,
  X,
} from "lucide-react";
import { useDashboardMetrics } from "../hooks/useDashboardMetrics";
import { assessmentService } from "../services/assessmentService";
import { MASTERY_LABELS } from "../domain/types";

interface DashboardPageProps {
  userId: string;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ userId }) => {
  const queryClient = useQueryClient();
  const { data, isLoading } = useDashboardMetrics(userId);

  async function handleSpacedAction(
    itemId: string,
    status: "concluida" | "ignorada"
  ) {
    await assessmentService.updateSpacedRecommendationStatus(itemId, status);
    queryClient.invalidateQueries({ queryKey: ["dashboard-metrics", userId] });
  }

  if (isLoading || !data) {
    return (
      <div className="flex items-center gap-2 text-sm text-slate-500 py-12">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
        <span>Carregando indicadores reais de aprendizagem...</span>
      </div>
    );
  }

  const topicMap = new Map(data.topics.map((t) => [t.id, t]));

  // Dados reais para o gráfico de desempenho por tópico
  const topicChartData = data.masteryEstimates
    .filter((m) => m.sample_size > 0 && m.accuracy_rate !== null)
    .map((m) => {
      const t = topicMap.get(m.topic_id);
      return {
        name: t?.code ?? t?.title.slice(0, 14) ?? "Tópico",
        fullTitle: t?.title ?? "Tópico",
        taxa: Number(m.accuracy_rate),
      };
    });

  // Dados reais para evolução ao longo do tempo
  const timelineChartData = [...data.sessions]
    .filter((s) => s.status === "concluida" && s.score_percentage !== null)
    .reverse()
    .map((s, idx) => ({
      sessao: `#${idx + 1}`,
      titulo: s.title,
      nota: Number(s.score_percentage),
    }));

  const weakTopics = data.masteryEstimates.filter(
    (m) =>
      m.level === "conhecimento_insuficiente" || m.level === "em_desenvolvimento"
  );

  const strongTopics = data.masteryEstimates.filter(
    (m) => m.level === "bom_dominio" || m.level === "dominio_consistente"
  );

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Painel de Acompanhamento
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Métricas baseadas exclusivamente nas suas avaliações, exercícios e
            estudos registrados.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/disciplinas"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs sm:text-sm font-medium text-slate-800"
          >
            <BookOpen className="h-4 w-4 text-indigo-600" />
            <span>Explorar Tópicos</span>
          </Link>
          <Link
            to="/diagnostico"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs sm:text-sm font-medium text-white"
          >
            <Stethoscope className="h-4 w-4" />
            <span>Fazer Diagnóstico</span>
          </Link>
        </div>
      </div>

      {/* Cards de Indicadores Reais */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Disciplinas</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {data.summary.subjectsCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Tópicos Disponíveis</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {data.summary.totalTopics}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Tópicos Avaliados</p>
          <p className="text-2xl font-bold text-indigo-700 mt-1">
            {data.summary.evaluatedTopicsCount}
            <span className="text-xs font-normal text-slate-400">
              {" "}
              / {data.summary.totalTopics}
            </span>
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Taxa Média de Acerto</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {data.summary.overallAccuracy !== null
              ? `${data.summary.overallAccuracy}%`
              : "Sem dados"}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 col-span-2 lg:col-span-1">
          <p className="text-xs text-slate-500">Simulados Concluídos</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {data.summary.completedExamsCount}
          </p>
        </div>
      </div>

      {/* Gráficos Reais ou Estados Vazios Honestos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            Desempenho por Tópico (%)
          </h2>

          {topicChartData.length === 0 ? (
            <div className="h-60 rounded-xl bg-slate-50 border border-dashed border-slate-200 p-6 flex flex-col items-center justify-center text-center space-y-2">
              <p className="text-sm font-semibold text-slate-800">
                Nenhum tópico avaliado ainda
              </p>
              <p className="text-xs text-slate-500 max-w-sm">
                Responda a uma Avaliação Diagnóstica ou Lista de Atividades para
                visualizar sua taxa de acerto real por módulo.
              </p>
              <Link
                to="/diagnostico"
                className="text-xs font-medium text-indigo-600 underline"
              >
                Iniciar primeiro diagnóstico
              </Link>
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topicChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="taxa" name="Acerto (%)" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            Evolução das Avaliações e Simulados
          </h2>

          {timelineChartData.length === 0 ? (
            <div className="h-60 rounded-xl bg-slate-50 border border-dashed border-slate-200 p-6 flex flex-col items-center justify-center text-center space-y-2">
              <p className="text-sm font-semibold text-slate-800">
                Histórico de evolução vazio
              </p>
              <p className="text-xs text-slate-500 max-w-sm">
                Conclua avaliações ou simulados para acompanhar sua curva de
                progresso ao longo do tempo.
              </p>
              <Link
                to="/simulados"
                className="text-xs font-medium text-indigo-600 underline"
              >
                Configurar primeiro simulado
              </Link>
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timelineChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="sessao" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="nota"
                    name="Nota (%)"
                    stroke="#0d9488"
                    strokeWidth={2.5}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Pontos Fortes e Pontos Fracos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
          <h3 className="text-base font-bold text-slate-900">
            Pontos Fracos Identificados
          </h3>
          {weakTopics.length === 0 ? (
            <p className="text-sm text-slate-500">
              Nenhum ponto fraco registrado até o momento.
            </p>
          ) : (
            <div className="space-y-2">
              {weakTopics.map((m) => {
                const t = topicMap.get(m.topic_id);
                const badge = MASTERY_LABELS[m.level];
                return (
                  <div
                    key={m.id}
                    className="p-3 rounded-xl border border-rose-200 bg-rose-50/40 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {t?.code ? `${t.code} — ` : ""}
                        {t?.title}
                      </p>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full border ${badge.badgeClass}`}
                      >
                        {badge.label} ({m.accuracy_rate}%)
                      </span>
                    </div>
                    <Link
                      to={`/estudar/${m.topic_id}`}
                      className="text-xs font-medium text-indigo-700 hover:underline shrink-0"
                    >
                      Reforçar &rarr;
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
          <h3 className="text-base font-bold text-slate-900">Pontos Fortes</h3>
          {strongTopics.length === 0 ? (
            <p className="text-sm text-slate-500">
              Conclua diagnósticos para mapear seus tópicos de maior domínio.
            </p>
          ) : (
            <div className="space-y-2">
              {strongTopics.map((m) => {
                const t = topicMap.get(m.topic_id);
                const badge = MASTERY_LABELS[m.level];
                return (
                  <div
                    key={m.id}
                    className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/40 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {t?.code ? `${t.code} — ` : ""}
                        {t?.title}
                      </p>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full border ${badge.badgeClass}`}
                      >
                        {badge.label} ({m.accuracy_rate}%)
                      </span>
                    </div>
                    <Link
                      to={`/estudar/${m.topic_id}`}
                      className="text-xs font-medium text-slate-700 hover:underline shrink-0"
                    >
                      Revisar &rarr;
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Revisão Espaçada (Estritamente Opcional e Consultiva) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Sugestões de Revisão Espaçada (Opcional)
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            Apenas recomendações — nenhum conteúdo é bloqueado se você ignorar.
          </span>
        </div>

        {data.spacedQueue.length === 0 ? (
          <p className="text-sm text-slate-500">
            Nenhuma revisão pendente na fila. Você pode estudar qualquer tópico
            livremente a qualquer momento.
          </p>
        ) : (
          <div className="space-y-2.5">
            {data.spacedQueue.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-900">
                    {item.topics?.code ? `${item.topics.code} — ` : ""}
                    {item.topics?.title ?? "Tópico"}
                  </p>
                  <p className="text-xs text-slate-600">{item.reason}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    to={`/estudar/${item.topic_id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Revisar agora</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleSpacedAction(item.id, "concluida")}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Concluída</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSpacedAction(item.id, "ignorada")}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-slate-500 hover:bg-slate-100 text-xs cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Ignorar</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};