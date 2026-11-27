import { corsHeaders } from "../_shared/cors.ts";
import { AuthError, requireAuthenticatedUser } from "../_shared/auth.ts";

interface TestCaseInput {
  input: string;
  expected_output: string;
  description: string;
}

interface ExecuteRequest {
  source_code: string;
  custom_stdin?: string;
  test_cases?: TestCaseInput[];
}

async function resolveCLanguageId(
  baseUrl: string,
  headers: Record<string, string>
): Promise<number> {
  const configuredId = Deno.env.get("JUDGE0_C_LANGUAGE_ID");
  if (configuredId) return Number(configuredId);

  const res = await fetch(`${baseUrl}/languages`, { headers });
  if (!res.ok) {
    throw new Error("Falha ao consultar linguagens no serviço de compilação.");
  }
  const languages: Array<{ id: number; name: string }> = await res.json();
  const gccEntry = languages.find((l) => /^C\s*\(GCC/i.test(l.name));
  if (!gccEntry) {
    throw new Error("Compilador C (GCC) não encontrado na instância configurada.");
  }
  return gccEntry.id;
}

async function runSingleExecution(
  baseUrl: string,
  headers: Record<string, string>,
  languageId: number,
  sourceCode: string,
  stdin: string
) {
  const createRes = await fetch(
    `${baseUrl}/submissions?base64_encoded=false&wait=false`,
    {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        source_code: sourceCode,
        language_id: languageId,
        stdin,
        compiler_options: "-std=c17 -Wall -Wextra",
        cpu_time_limit: 2.0,
        memory_limit: 128000,
      }),
    }
  );

  if (!createRes.ok) {
    throw new Error(`Erro ao submeter código ao sandbox (${createRes.status}).`);
  }

  const { token } = await createRes.json();

  for (let attempt = 0; attempt < 16; attempt++) {
    await new Promise((r) => setTimeout(r, 500));
    const pollRes = await fetch(
      `${baseUrl}/submissions/${token}?base64_encoded=false&fields=stdout,stderr,compile_output,status,time,memory`,
      { headers }
    );
    if (!pollRes.ok) continue;
    const result = await pollRes.json();
    if (result.status && result.status.id > 2) {
      return result;
    }
  }

  throw new Error("Tempo limite de resposta do serviço de compilação excedido.");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    await requireAuthenticatedUser(req);

    const judgeUrl = Deno.env.get("JUDGE0_API_URL")?.replace(/\/$/, "");
    if (!judgeUrl) {
      return new Response(
        JSON.stringify({
          configured: false,
          message:
            "O serviço de compilação C17 isolado ainda não está configurado (variável JUDGE0_API_URL ausente). As atividades teóricas, Portugol e análise de código continuam disponíveis normalmente.",
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const apiKey = Deno.env.get("JUDGE0_API_KEY");
    const authHeader = Deno.env.get("JUDGE0_AUTH_HEADER") || "X-Auth-Token";
    const headers: Record<string, string> = apiKey ? { [authHeader]: apiKey } : {};

    const body: ExecuteRequest = await req.json();
    if (!body.source_code || body.source_code.length > 32_000) {
      return new Response(
        JSON.stringify({ error: "Código-fonte ausente ou excede o limite de 32 KB." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const languageId = await resolveCLanguageId(judgeUrl, headers);

    // Modo 1: Execução interativa com stdin manual
    if (!body.test_cases || body.test_cases.length === 0) {
      const execResult = await runSingleExecution(
        judgeUrl,
        headers,
        languageId,
        body.source_code,
        body.custom_stdin ?? ""
      );

      return new Response(
        JSON.stringify({
          configured: true,
          mode: "interactive",
          compiled: execResult.status.id !== 6,
          status: execResult.status,
          compile_output: execResult.compile_output,
          stdout: execResult.stdout,
          stderr: execResult.stderr,
          time: execResult.time,
          memory: execResult.memory,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Modo 2: Avaliação automatizada com casos de teste verificáveis
    const testResults = [];
    for (const tc of body.test_cases) {
      const execResult = await runSingleExecution(
        judgeUrl,
        headers,
        languageId,
        body.source_code,
        tc.input
      );

      const compiled = execResult.status.id !== 6;
      const actualClean = (execResult.stdout ?? "").trim().replace(/\r\n/g, "\n");
      const expectedClean = tc.expected_output.trim().replace(/\r\n/g, "\n");
      const passed =
        compiled && execResult.status.id === 3 && actualClean === expectedClean;

      testResults.push({
        description: tc.description,
        input: tc.input,
        expected_output: expectedClean,
        actual_output: actualClean,
        passed,
        compiled,
        status_description: execResult.status.description,
        compile_output: execResult.compile_output,
        stderr: execResult.stderr,
      });

      if (!compiled) break;
    }

    return new Response(
      JSON.stringify({
        configured: true,
        mode: "automated_tests",
        all_passed:
          testResults.length === body.test_cases.length &&
          testResults.every((t) => t.passed),
        results: testResults,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    const status = err instanceof AuthError ? 401 : 500;
    return new Response(
      JSON.stringify({
        configured: true,
        error: err instanceof Error ? err.message : "Erro interno na execução C17.",
      }),
      { status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});