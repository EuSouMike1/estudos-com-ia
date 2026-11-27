import { MasteryLevel } from "./types";

export interface SpacedScheduleCalculation {
  intervalDays: number;
  easeFactor: number;
  recommendedFor: string;
  priorityScore: number;
  reason: string;
}

export function computeNextSpacedReview(params: {
  masteryLevel: MasteryLevel;
  accuracyRate: number;
  recentErrorCount: number;
  previousIntervalDays?: number;
  previousEaseFactor?: number;
}): SpacedScheduleCalculation {
  const prevInterval = params.previousIntervalDays ?? 1;
  const prevEase = params.previousEaseFactor ?? 2.5;

  let nextInterval = 1;
  let nextEase = prevEase;
  let priorityScore = 50;
  let reason = "Revisão periódica recomendada para retenção de longo prazo.";

  if (
    params.masteryLevel === "conhecimento_insuficiente" ||
    params.accuracyRate < 50
  ) {
    nextInterval = 1;
    nextEase = Math.max(1.3, prevEase - 0.2);
    priorityScore = 95;
    reason = `Taxa de acerto baixa (${params.accuracyRate}%) com ${params.recentErrorCount} erro(s) registrado(s). Revisão rápida recomendada em 24h.`;
  } else if (
    params.masteryLevel === "em_desenvolvimento" ||
    params.accuracyRate < 75
  ) {
    nextInterval = Math.max(2, Math.round(prevInterval * 1.3));
    nextEase = Math.max(1.4, prevEase - 0.1);
    priorityScore = 75;
    reason = `Conteúdo em desenvolvimento (${params.accuracyRate}% de acerto). Reforço espaçado sugerido para consolidar.`;
  } else if (params.masteryLevel === "bom_dominio") {
    nextInterval = Math.max(4, Math.round(prevInterval * nextEase));
    priorityScore = 45;
    reason = `Bom domínio (${params.accuracyRate}%). Revisão espaçada de manutenção.`;
  } else {
    nextInterval = Math.max(7, Math.round(prevInterval * (nextEase + 0.15)));
    nextEase = Math.min(3.0, prevEase + 0.1);
    priorityScore = 25;
    reason = `Domínio consistente (${params.accuracyRate}%). Revisão leve apenas para evitar curva de esquecimento.`;
  }

  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + nextInterval);

  return {
    intervalDays: nextInterval,
    easeFactor: Number(nextEase.toFixed(2)),
    recommendedFor: targetDate.toISOString(),
    priorityScore,
    reason,
  };
}