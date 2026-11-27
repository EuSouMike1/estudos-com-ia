import { useQuery } from "@tanstack/react-query";
import { supabase } from "../services/supabaseClient";
import {
  AssessmentSession,
  MasteryEstimate,
  SpacedRepetitionItem,
  StudyMaterialRecord,
  Subject,
  Topic,
} from "../domain/types";

export interface DashboardMetricsData {
  subjects: Subject[];
  topics: Topic[];
  masteryEstimates: MasteryEstimate[];
  sessions: AssessmentSession[];
  recentMaterials: StudyMaterialRecord[];
  spacedQueue: SpacedRepetitionItem[];
  summary: {
    subjectsCount: number;
    totalTopics: number;
    evaluatedTopicsCount: number;
    unevaluatedTopicsCount: number;
    overallAccuracy: number | null;
    completedExamsCount: number;
  };
}

export function useDashboardMetrics(userId: string | undefined) {
  return useQuery<DashboardMetricsData>({
    queryKey: ["dashboard-metrics", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      if (!userId) throw new Error("Usuário não autenticado.");

      const [
        subjectsRes,
        topicsRes,
        masteryRes,
        sessionsRes,
        materialsRes,
        spacedRes,
      ] = await Promise.all([
        supabase.from("subjects").select("*").order("order_index"),
        supabase.from("topics").select("*").order("order_index"),
        supabase
          .from("mastery_estimates")
          .select("*")
          .eq("user_id", userId)
          .is("competency_slug", null),
        supabase
          .from("assessment_sessions")
          .select("*")
          .eq("user_id", userId)
          .order("started_at", { ascending: false }),
        supabase
          .from("study_materials")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(5),
        supabase
          .from("spaced_repetition_queue")
          .select("*, topics(id, code, title, subject_id)")
          .eq("user_id", userId)
          .eq("status", "pendente")
          .order("priority_score", { ascending: false }),
      ]);

      const subjects = (subjectsRes.data ?? []) as Subject[];
      const topics = (topicsRes.data ?? []) as Topic[];
      const masteryEstimates = (masteryRes.data ?? []) as MasteryEstimate[];
      const sessions = (sessionsRes.data ?? []) as AssessmentSession[];
      const recentMaterials = (materialsRes.data ?? []) as StudyMaterialRecord[];
      const spacedQueue = (spacedRes.data ?? []) as SpacedRepetitionItem[];

      const evaluatedTopics = masteryEstimates.filter(
        (m) => m.level !== "nao_avaliado" && m.sample_size > 0
      );

      const completedSessions = sessions.filter(
        (s) => s.status === "concluida" && s.score_percentage !== null
      );

      const overallAccuracy =
        completedSessions.length > 0
          ? Number(
              (
                completedSessions.reduce(
                  (acc, s) => acc + Number(s.score_percentage ?? 0),
                  0
                ) / completedSessions.length
              ).toFixed(1)
            )
          : null;

      return {
        subjects,
        topics,
        masteryEstimates,
        sessions,
        recentMaterials,
        spacedQueue,
        summary: {
          subjectsCount: subjects.length,
          totalTopics: topics.length,
          evaluatedTopicsCount: evaluatedTopics.length,
          unevaluatedTopicsCount: Math.max(
            0,
            topics.length - evaluatedTopics.length
          ),
          overallAccuracy,
          completedExamsCount: completedSessions.filter(
            (s) => s.session_type === "simulado"
          ).length,
        },
      };
    },
  });
}