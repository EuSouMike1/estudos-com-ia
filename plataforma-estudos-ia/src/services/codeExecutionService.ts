import { supabase } from "./supabaseClient";
import { CExecutionResponse, CodeTestCase } from "../domain/types";

export const codeExecutionService = {
  async runC17Code(params: {
    sourceCode: string;
    customStdin?: string;
    testCases?: CodeTestCase[];
  }): Promise<CExecutionResponse> {
    const { data, error } = await supabase.functions.invoke("execute-c17", {
      body: {
        source_code: params.sourceCode,
        custom_stdin: params.customStdin ?? "",
        test_cases: params.testCases,
      },
    });

    if (error) {
      return {
        configured: true,
        error: `Erro de comunicação com o serviço de execução: ${error.message}`,
      };
    }

    return data as CExecutionResponse;
  },
};