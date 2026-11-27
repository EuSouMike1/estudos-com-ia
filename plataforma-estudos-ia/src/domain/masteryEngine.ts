import {
  AttemptAnswer,
  Competency,
  ConfidenceLevel,
  DiagnosticReportSummary,
  MasteryLevel,
  QuestionRecord,
  Topic,
} from "./types";

export interface MasteryCalculationResult {
  level: MasteryLevel;
  accuracyRate: number | null;
  sampleSize: number;
  confidence: ConfidenceLevel;
  caveatMessage: string;
}

export function calculateMasteryEstimate(
  scores: number[]
): MasteryCalculationResult {
  const sampleSize = scores.length;

  if (sampleSize === 0) {
    return {
      level: "nao_avaliado",
      accuracyRate: null,
      sampleSize: 0,
      confidence: "sem_dados",
      caveatMessage: "Nenhuma questão avaliada neste tópico até o momento.",
    };
  }

  let weightedSum = 0;
  let totalWeight = 0;

  scores.forEach((score, idx) => {
    const weight = 1 + (idx / Math.max(sampleSize, 1)) * 0.3;
    weightedSum += score * weight;
    totalWeight += weight;
  });

  const accuracyRate = Number(((weightedSum / totalWeight) * 100).toFixed(1));

  let confidence: ConfidenceLevel = "baixa";
  let caveatMessage = `Estimativa preliminar (${sampleSize} questão(ões)). Responda pelo menos 5 questões para aumentar a confiabilidade.`;

  if (sampleSize >= 10) {
    confidence = "alta";
    caveatMessage = `Estimativa consolidada com base em ${sampleSize} questões avaliadas.`;
  } else if (sampleSize >= 5) {
    confidence = "moderada";
    caveatMessage = `Estimativa moderada baseada em ${sampleSize} questões avaliadas.`;
  }

  let level: MasteryLevel;
  if (accuracyRate < 45) {
    level = "conhecimento_insuficiente";
  } else if (accuracyRate < 70) {
    level = "em_desenvolvimento";
  } else if (accuracyRate < 85 || sampleSize < 5) {
    // Impede classificação "Domínio consistente" com amostra insuficiente (< 5 questões)
    level = "bom_dominio";
  } else {
    level = "dominio_consistente";
  }

  return {
    level,
    accuracyRate,
    sampleSize,
    confidence,
    caveatMessage,
  };
}

export function buildDiagnosticReport(
  questions: QuestionRecord[],
  answers: AttemptAnswer[],
  topics: Topic[],
  competencies: Competency[]
): DiagnosticReportSummary {
  const answerMap = new Map(answers.map((a) => [a.question_id, a]));
  const totalQuestions = questions.length;

  let correctCount = 0;
  let scoreSum = 0;

  const topicScores = new Map<string, number[]>();
  const topicCorrect = new Map<string, number>();
  const errorCompetencyCounter = new Map<string, number>();

  for (const q of questions) {
    const ans = answerMap.get(q.id);
    const fraction = ans ? Number(ans.score_fraction) : 0;
    const isRight = ans?.is_correct === true || fraction >= 0.85;

    if (isRight) correctCount++;
    scoreSum += fraction;

    const currentScores = topicScores.get(q.primary_topic_id) ?? [];
    currentScores.push(fraction);
    topicScores.set(q.primary_topic_id, currentScores);

    if (isRight) {
      topicCorrect.set(
        q.primary_topic_id,
        (topicCorrect.get(q.primary_topic_id) ?? 0) + 1
      );
    }

    if (ans && ans.diagnosed_error_competencies.length > 0) {
      for (const slug of ans.diagnosed_error_competencies) {
        errorCompetencyCounter.set(
          slug,
          (errorCompetencyCounter.get(slug) ?? 0) + 1
        );
      }
    } else if (!isRight && q.competency_slugs.length > 0) {
      for (const slug of q.competency_slugs) {
        errorCompetencyCounter.set(
          slug,
          (errorCompetencyCounter.get(slug) ?? 0) + 1
        );
      }
    }
  }

  const overallAccuracy =
    totalQuestions > 0 ? Number(((scoreSum / totalQuestions) * 100).toFixed(1)) : 0;

  const topicBreakdown = Array.from(topicScores.entries()).map(
    ([topicId, scores]) => {
      const topicMeta = topics.find((t) => t.id === topicId);
      const calc = calculateMasteryEstimate(scores);
      const correct = topicCorrect.get(topicId) ?? 0;

      return {
        topic_id: topicId,
        topic_title: topicMeta
          ? `${topicMeta.code ? `${topicMeta.code} — ` : ""}${topicMeta.title}`
          : "Tópico",
        correct,
        total: scores.length,
        accuracy: calc.accuracyRate ?? 0,
        level: calc.level,
        confidence: calc.confidence,
        caveat: calc.caveatMessage,
      };
    }
  );

  const weakCompetencies = Array.from(errorCompetencyCounter.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([slug, errorCount]) => {
      const compMeta = competencies.find((c) => c.slug === slug);
      return {
        slug,
        name: compMeta?.name ?? slug,
        error_count: errorCount,
      };
    });

  const strongTopics = topicBreakdown
    .filter((t) => t.level === "bom_dominio" || t.level === "dominio_consistente")
    .map((t) => t.topic_title);

  const weakTopics = topicBreakdown
    .filter(
      (t) =>
        t.level === "conhecimento_insuficiente" ||
        t.level === "em_desenvolvimento"
    )
    .map((t) => t.topic_title);

  const recommendations: string[] = [];

  if (weakCompetencies.length > 0) {
    const topWeak = weakCompetencies
      .slice(0, 3)
      .map((w) => w.name)
      .join(", ");
    recommendations.push(
      `Priorize o estudo focado nas competências com maior incidência de erro: ${topWeak}.`
    );
  }

  for (const tb of topicBreakdown) {
    if (tb.total < 5) {
      recommendations.push(
        `Em "${tb.topic_title}", apenas ${tb.total} questão(ões) foi(ram) avaliada(s). Faça um diagnóstico específico do tópico (5 a 8 questões) para confirmar seu nível real.`
      );
    } else if (tb.level === "conhecimento_insuficiente") {
      recommendations.push(
        `Gere um material personalizado em modo "Pontos Fracos" para "${tb.topic_title}" antes de avançar para questões avançadas.`
      );
    }
  }

  if (recommendations.length === 0) {
    recommendations.push(
      "Desempenho sólido nos tópicos avaliados. Experimente a Revisão Integrada para combinar múltiplos conceitos em problemas de prova."
    );
  }

  return {
    overall_accuracy: overallAccuracy,
    total_questions: totalQuestions,
    correct_count: correctCount,
    incorrect_count: totalQuestions - correctCount,
    topic_breakdown: topicBreakdown,
    weak_competencies: weakCompetencies,
    strong_topics: strongTopics,
    weak_topics: weakTopics,
    recommendations,
  };
}