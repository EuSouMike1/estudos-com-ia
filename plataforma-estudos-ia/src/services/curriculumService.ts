import { supabase } from "./supabaseClient";
import {
  Competency,
  StudyReference,
  Subject,
  SyllabusExtractionResult,
  Topic,
  UserFavorite,
  UserNote,
} from "../domain/types";

export const curriculumService = {
  async listSubjects(): Promise<Subject[]> {
    const { data, error } = await supabase
      .from("subjects")
      .select("*")
      .order("order_index", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) throw new Error(`Erro ao carregar disciplinas: ${error.message}`);
    return data ?? [];
  },

  async getSubjectTree(subjectId: string): Promise<{
    subject: Subject;
    topics: Topic[];
    competencies: Competency[];
    references: StudyReference[];
  }> {
    const [subjectRes, topicsRes, compRes, refRes] = await Promise.all([
      supabase.from("subjects").select("*").eq("id", subjectId).single(),
      supabase
        .from("topics")
        .select("*, subtopics(*)")
        .eq("subject_id", subjectId)
        .order("order_index", { ascending: true }),
      supabase.from("competencies").select("*"),
      supabase
        .from("study_references")
        .select("*")
        .eq("subject_id", subjectId),
    ]);

    if (subjectRes.error || !subjectRes.data) {
      throw new Error("Disciplina não encontrada.");
    }

    const topics = (topicsRes.data ?? []).map((t) => ({
      ...t,
      subtopics: (t.subtopics ?? []).sort(
        (a: { order_index: number }, b: { order_index: number }) =>
          a.order_index - b.order_index
      ),
    }));

    const topicIds = new Set(topics.map((t) => t.id));
    const competencies = (compRes.data ?? []).filter((c) =>
      topicIds.has(c.topic_id)
    );

    return {
      subject: subjectRes.data,
      topics,
      competencies,
      references: refRes.data ?? [],
    };
  },

  async createSubjectWithCurriculum(params: {
    userId: string;
    title: string;
    description: string;
    primaryLanguage: string | null;
    pseudocodeDialect: string | null;
    topics: Array<{
      title: string;
      description: string;
      subtopics: string[];
    }>;
  }): Promise<Subject> {
    const { data: subject, error: subjErr } = await supabase
      .from("subjects")
      .insert({
        user_id: params.userId,
        is_system: false,
        title: params.title.trim(),
        description: params.description.trim() || null,
        primary_language: params.primaryLanguage || null,
        pseudocode_dialect: params.pseudocodeDialect || null,
        order_index: 99,
      })
      .select("*")
      .single();

    if (subjErr || !subject) {
      throw new Error(`Erro ao criar disciplina: ${subjErr?.message}`);
    }

    for (let tIdx = 0; tIdx < params.topics.length; tIdx++) {
      const tInput = params.topics[tIdx];
      const code = `MOD-${String(tIdx + 1).padStart(2, "0")}`;

      const { data: topic, error: topErr } = await supabase
        .from("topics")
        .insert({
          subject_id: subject.id,
          user_id: params.userId,
          is_system: false,
          code,
          title: tInput.title.trim(),
          description: tInput.description.trim() || null,
          pedagogical_priority: 1,
          order_index: tIdx + 1,
        })
        .select("*")
        .single();

      if (topErr || !topic) continue;

      if (tInput.subtopics.length > 0) {
        await supabase.from("subtopics").insert(
          tInput.subtopics
            .filter((s) => s.trim().length > 0)
            .map((subTitle, sIdx) => ({
              topic_id: topic.id,
              user_id: params.userId,
              is_system: false,
              title: subTitle.trim(),
              order_index: sIdx + 1,
            }))
        );
      }

      // Cria competência base para rastreamento diagnóstico na nova disciplina
      const slugBase = `${subject.id.slice(0, 6)}.mod_${tIdx + 1}_geral`;
      await supabase.from("competencies").insert({
        topic_id: topic.id,
        slug: slugBase,
        name: `Domínio de ${tInput.title.trim()}`,
        description:
          tInput.description.trim() ||
          `Compreensão e aplicação dos conceitos de ${tInput.title.trim()}.`,
      });
    }

    return subject;
  },

  async renameSubject(subjectId: string, newTitle: string, newDescription: string) {
    const { error } = await supabase
      .from("subjects")
      .update({
        title: newTitle.trim(),
        description: newDescription.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", subjectId);

    if (error) throw new Error(`Não foi possível atualizar a disciplina: ${error.message}`);
  },

  async deleteSubject(subjectId: string) {
    const { error } = await supabase.from("subjects").delete().eq("id", subjectId);
    if (error) throw new Error(`Não foi possível excluir a disciplina: ${error.message}`);
  },

  async addTopicToSubject(params: {
    userId: string;
    subjectId: string;
    title: string;
    description: string;
    orderIndex: number;
  }): Promise<Topic> {
    const code = `MOD-${String(params.orderIndex).padStart(2, "0")}`;
    const { data, error } = await supabase
      .from("topics")
      .insert({
        subject_id: params.subjectId,
        user_id: params.userId,
        is_system: false,
        code,
        title: params.title.trim(),
        description: params.description.trim() || null,
        order_index: params.orderIndex,
      })
      .select("*")
      .single();

    if (error || !data) throw new Error(`Erro ao adicionar tópico: ${error?.message}`);

    await supabase.from("competencies").insert({
      topic_id: data.id,
      slug: `${params.subjectId.slice(0, 6)}.topico_${data.id.slice(0, 6)}`,
      name: params.title.trim(),
      description: params.description.trim() || params.title.trim(),
    });

    return data;
  },

  async addSubtopic(params: {
    userId: string;
    topicId: string;
    title: string;
    orderIndex: number;
  }) {
    const { error } = await supabase.from("subtopics").insert({
      topic_id: params.topicId,
      user_id: params.userId,
      is_system: false,
      title: params.title.trim(),
      order_index: params.orderIndex,
    });
    if (error) throw new Error(`Erro ao adicionar subtópico: ${error.message}`);
  },

  async parseSyllabusWithAI(
    rawText: string,
    sourceFilename: string
  ): Promise<SyllabusExtractionResult> {
    const { data, error } = await supabase.functions.invoke("parse-syllabus", {
      body: { raw_text: rawText, source_filename: sourceFilename },
    });

    if (error) throw new Error(`Falha ao analisar ementa: ${error.message}`);
    if (data?.error) throw new Error(data.error);
    return data.extraction as SyllabusExtractionResult;
  },

  // Anotações pessoais
  async listNotes(userId: string, topicId?: string): Promise<UserNote[]> {
    let query = supabase
      .from("user_notes")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false });

    if (topicId) {
      query = query.eq("topic_id", topicId);
    }

    const { data, error } = await query;
    if (error) throw new Error(`Erro ao carregar anotações: ${error.message}`);
    return data ?? [];
  },

  async saveNote(params: {
    id?: string;
    userId: string;
    topicId: string;
    subtopicId?: string | null;
    title: string;
    contentMarkdown: string;
  }): Promise<UserNote> {
    if (params.id) {
      const { data, error } = await supabase
        .from("user_notes")
        .update({
          title: params.title,
          content_markdown: params.contentMarkdown,
          updated_at: new Date().toISOString(),
        })
        .eq("id", params.id)
        .select("*")
        .single();

      if (error || !data) throw new Error(`Erro ao atualizar nota: ${error?.message}`);
      return data;
    }

    const { data, error } = await supabase
      .from("user_notes")
      .insert({
        user_id: params.userId,
        topic_id: params.topicId,
        subtopic_id: params.subtopicId ?? null,
        title: params.title,
        content_markdown: params.contentMarkdown,
      })
      .select("*")
      .single();

    if (error || !data) throw new Error(`Erro ao salvar nota: ${error?.message}`);
    return data;
  },

  async deleteNote(noteId: string) {
    const { error } = await supabase.from("user_notes").delete().eq("id", noteId);
    if (error) throw new Error(`Erro ao excluir anotação: ${error.message}`);
  },

  // Favoritos
  async listFavorites(userId: string): Promise<UserFavorite[]> {
    const { data, error } = await supabase
      .from("user_favorites")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw new Error(`Erro ao carregar favoritos: ${error.message}`);
    return data ?? [];
  },

  async toggleFavorite(params: {
    userId: string;
    entityType: "topic" | "study_material" | "question";
    entityId: string;
  }): Promise<boolean> {
    const { data: existing } = await supabase
      .from("user_favorites")
      .select("id")
      .eq("user_id", params.userId)
      .eq("entity_type", params.entityType)
      .eq("entity_id", params.entityId)
      .maybeSingle();

    if (existing) {
      await supabase.from("user_favorites").delete().eq("id", existing.id);
      return false;
    }

    await supabase.from("user_favorites").insert({
      user_id: params.userId,
      entity_type: params.entityType,
      entity_id: params.entityId,
    });
    return true;
  },
};