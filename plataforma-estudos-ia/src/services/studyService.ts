import { supabase } from "./supabaseClient";
import { StudyMaterialRecord, StudyMode } from "../domain/types";

export const studyService = {
  async generatePersonalizedMaterial(params: {
    topicId: string;
    subtopicId?: string | null;
    studyMode: StudyMode;
    customDoubt?: string;
  }): Promise<StudyMaterialRecord> {
    const { data, error } = await supabase.functions.invoke(
      "generate-study-material",
      {
        body: {
          topic_id: params.topicId,
          subtopic_id: params.subtopicId ?? null,
          study_mode: params.studyMode,
          custom_doubt: params.customDoubt ?? "",
        },
      }
    );

    if (error) {
      throw new Error(`Falha ao gerar material de estudo: ${error.message}`);
    }
    if (data?.error) {
      throw new Error(data.error);
    }

    return data.material as StudyMaterialRecord;
  },

  async listMaterialsForTopic(
    userId: string,
    topicId: string
  ): Promise<StudyMaterialRecord[]> {
    const { data, error } = await supabase
      .from("study_materials")
      .select("*")
      .eq("user_id", userId)
      .eq("topic_id", topicId)
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Erro ao carregar histórico de estudos: ${error.message}`);
    }
    return (data ?? []) as StudyMaterialRecord[];
  },

  async listRecentMaterials(
    userId: string,
    limit = 6
  ): Promise<StudyMaterialRecord[]> {
    const { data, error } = await supabase
      .from("study_materials")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`Erro ao carregar estudos recentes: ${error.message}`);
    }
    return (data ?? []) as StudyMaterialRecord[];
  },
};