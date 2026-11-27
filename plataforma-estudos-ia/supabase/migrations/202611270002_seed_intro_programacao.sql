-- ============================================================================
-- MIGRAÇÃO 0002: DISCIPLINA INICIAL — INTRODUÇÃO À PROGRAMAÇÃO DE COMPUTADORES
-- ============================================================================

INSERT INTO public.subjects (id, user_id, is_system, title, description, primary_language, pseudocode_dialect, order_index)
VALUES (
  '10000000-0000-0000-0000-000000000001',
  NULL,
  TRUE,
  'Introdução à Programação de Computadores',
  'Fundamentos de algoritmos, pensamento computacional, pseudocódigo em Portugol Studio e programação estruturada em linguagem C (padrão C17), com foco aprofundado em vetores e matrizes.',
  'C17',
  'Portugol Studio',
  1
)
ON CONFLICT (id) DO NOTHING;

-- MÓDULOS (1 a 10)
INSERT INTO public.topics (id, subject_id, is_system, code, title, description, pedagogical_priority, order_index) VALUES
('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', TRUE, 'MOD-01', 'Solução de Problemas e Pensamento Computacional', 'Decomposição, padrões, abstração, fluxo entrada-processamento-saída, fluxogramas e pseudocódigo.', 1, 1),
('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', TRUE, 'MOD-02', 'Fundamentos da Linguagem C', 'Processo de compilação, estrutura de um programa C17, main(), bibliotecas, variáveis, constantes e erros.', 1, 2),
('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', TRUE, 'MOD-03', 'Tipos de Dados, Expressões e Operadores', 'Tipos primitivos, divisão inteira vs. real, módulo, precedência, associatividade e conversões de tipo.', 1, 3),
('20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001', TRUE, 'MOD-04', 'Lógica Booleana e Tabela-Verdade', 'Proposições, operadores AND, OR, NOT, XOR, negação, tabelas-verdade e expressões compostas.', 1, 4),
('20000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000001', TRUE, 'MOD-05', 'Comandos de Entrada e Saída', 'printf(), scanf(), fgets(), especificadores (%d, %f, %lf, %c), operador & e tratamento de buffer.', 1, 5),
('20000000-0000-0000-0000-000000000006', '10000000-0000-0000-0000-000000000001', TRUE, 'MOD-06', 'Estruturas de Decisão', 'if, else, else if, decisões aninhadas, condições compostas, switch/case e uso correto de break.', 1, 6),
('20000000-0000-0000-0000-000000000007', '10000000-0000-0000-0000-000000000001', TRUE, 'MOD-07', 'Estruturas de Repetição', 'for, while, do while, contadores, acumuladores, laços aninhados, break, continue e rastreamento.', 1, 7),
('20000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000001', TRUE, 'MOD-08', 'Vetores Unidimensionais', 'Ensino completo desde o zero: índices base 0, declaração em C e Portugol, percurso, somas, médias, buscas e limites.', 2, 8),
('20000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000001', TRUE, 'MOD-09', 'Vetores Bidimensionais e Matrizes', 'Ensino completo desde o zero: linhas e colunas, índices bidimensionais, laços aninhados, somas por linha/coluna e rastreamento.', 2, 9),
('20000000-0000-0000-0000-000000000010', '10000000-0000-0000-0000-000000000001', TRUE, 'MOD-10', 'Integração dos Conteúdos', 'Problemas completos combinando entrada, operadores, condições, laços, vetores e matrizes simultaneamente.', 1, 10)
ON CONFLICT (id) DO NOTHING;

-- SUBTÓPICOS — MÓDULO 1 (15)
INSERT INTO public.subtopics (topic_id, is_system, title, order_index) VALUES
('20000000-0000-0000-0000-000000000001', TRUE, 'O que é um problema computacional', 1),
('20000000-0000-0000-0000-000000000001', TRUE, 'O que é um algoritmo', 2),
('20000000-0000-0000-0000-000000000001', TRUE, 'Características de um algoritmo', 3),
('20000000-0000-0000-0000-000000000001', TRUE, 'Pensamento computacional', 4),
('20000000-0000-0000-0000-000000000001', TRUE, 'Decomposição de problemas', 5),
('20000000-0000-0000-0000-000000000001', TRUE, 'Reconhecimento de padrões', 6),
('20000000-0000-0000-0000-000000000001', TRUE, 'Abstração', 7),
('20000000-0000-0000-0000-000000000001', TRUE, 'Construção de algoritmos', 8),
('20000000-0000-0000-0000-000000000001', TRUE, 'Etapas de resolução de problemas', 9),
('20000000-0000-0000-0000-000000000001', TRUE, 'Entrada, processamento e saída', 10),
('20000000-0000-0000-0000-000000000001', TRUE, 'Representação de algoritmos', 11),
('20000000-0000-0000-0000-000000000001', TRUE, 'Fluxogramas e seus símbolos', 12),
('20000000-0000-0000-0000-000000000001', TRUE, 'Pseudocódigo', 13),
('20000000-0000-0000-0000-000000000001', TRUE, 'Diferença entre algoritmo, pseudocódigo e programa', 14),
('20000000-0000-0000-0000-000000000001', TRUE, 'Interpretação de situações-problema', 15);

-- SUBTÓPICOS — MÓDULO 2 (15)
INSERT INTO public.subtopics (topic_id, is_system, title, order_index) VALUES
('20000000-0000-0000-0000-000000000002', TRUE, 'O que é a linguagem C', 1),
('20000000-0000-0000-0000-000000000002', TRUE, 'Linguagem compilada e interpretação do processo de compilação', 2),
('20000000-0000-0000-0000-000000000002', TRUE, 'Estrutura básica de um programa em C', 3),
('20000000-0000-0000-0000-000000000002', TRUE, 'Função main()', 4),
('20000000-0000-0000-0000-000000000002', TRUE, 'Bibliotecas e diretivas #include', 5),
('20000000-0000-0000-0000-000000000002', TRUE, 'Declaração de variáveis', 6),
('20000000-0000-0000-0000-000000000002', TRUE, 'Identificadores', 7),
('20000000-0000-0000-0000-000000000002', TRUE, 'Palavras reservadas', 8),
('20000000-0000-0000-0000-000000000002', TRUE, 'Comentários', 9),
('20000000-0000-0000-0000-000000000002', TRUE, 'Constantes', 10),
('20000000-0000-0000-0000-000000000002', TRUE, 'Tipos de dados', 11),
('20000000-0000-0000-0000-000000000002', TRUE, 'Inicialização de variáveis', 12),
('20000000-0000-0000-0000-000000000002', TRUE, 'Conversão de tipos', 13),
('20000000-0000-0000-0000-000000000002', TRUE, 'Diferença entre declaração, atribuição e inicialização', 14),
('20000000-0000-0000-0000-000000000002', TRUE, 'Erros de sintaxe e erros lógicos', 15);

-- SUBTÓPICOS — MÓDULO 3 (20)
INSERT INTO public.subtopics (topic_id, is_system, title, order_index) VALUES
('20000000-0000-0000-0000-000000000003', TRUE, 'Tipos inteiros', 1),
('20000000-0000-0000-0000-000000000003', TRUE, 'Tipos reais', 2),
('20000000-0000-0000-0000-000000000003', TRUE, 'Caracteres', 3),
('20000000-0000-0000-0000-000000000003', TRUE, 'Cadeias de caracteres', 4),
('20000000-0000-0000-0000-000000000003', TRUE, 'Valores lógicos', 5),
('20000000-0000-0000-0000-000000000003', TRUE, 'Variáveis e constantes', 6),
('20000000-0000-0000-0000-000000000003', TRUE, 'Expressões aritméticas', 7),
('20000000-0000-0000-0000-000000000003', TRUE, 'Operadores aritméticos', 8),
('20000000-0000-0000-0000-000000000003', TRUE, 'Operadores relacionais', 9),
('20000000-0000-0000-0000-000000000003', TRUE, 'Operadores lógicos', 10),
('20000000-0000-0000-0000-000000000003', TRUE, 'Operadores de atribuição', 11),
('20000000-0000-0000-0000-000000000003', TRUE, 'Incremento e decremento', 12),
('20000000-0000-0000-0000-000000000003', TRUE, 'Precedência dos operadores', 13),
('20000000-0000-0000-0000-000000000003', TRUE, 'Associatividade', 14),
('20000000-0000-0000-0000-000000000003', TRUE, 'Conversão implícita e explícita de tipos', 15),
('20000000-0000-0000-0000-000000000003', TRUE, 'Divisão inteira e divisão real', 16),
('20000000-0000-0000-0000-000000000003', TRUE, 'Operador módulo', 17),
('20000000-0000-0000-0000-000000000003', TRUE, 'Diferença entre = e ==', 18),
('20000000-0000-0000-0000-000000000003', TRUE, 'Diferença entre &&, || e !', 19),
('20000000-0000-0000-0000-000000000003', TRUE, 'Avaliação de expressões', 20);

-- SUBTÓPICOS — MÓDULO 4 (13)
INSERT INTO public.subtopics (topic_id, is_system, title, order_index) VALUES
('20000000-0000-0000-0000-000000000004', TRUE, 'Valores verdadeiro e falso', 1),
('20000000-0000-0000-0000-000000000004', TRUE, 'Proposições lógicas', 2),
('20000000-0000-0000-0000-000000000004', TRUE, 'Operador E (AND)', 3),
('20000000-0000-0000-0000-000000000004', TRUE, 'Operador OU (OR)', 4),
('20000000-0000-0000-0000-000000000004', TRUE, 'Operador NÃO (NOT)', 5),
('20000000-0000-0000-0000-000000000004', TRUE, 'Operador OU exclusivo (XOR)', 6),
('20000000-0000-0000-0000-000000000004', TRUE, 'Tabela-verdade', 7),
('20000000-0000-0000-0000-000000000004', TRUE, 'Negação de proposições', 8),
('20000000-0000-0000-0000-000000000004', TRUE, 'Combinação de condições', 9),
('20000000-0000-0000-0000-000000000004', TRUE, 'Precedência de operadores lógicos', 10),
('20000000-0000-0000-0000-000000000004', TRUE, 'Avaliação de expressões compostas', 11),
('20000000-0000-0000-0000-000000000004', TRUE, 'Aplicação da lógica booleana em programas', 12),
('20000000-0000-0000-0000-000000000004', TRUE, 'Relação entre lógica booleana e estruturas de decisão', 13);

-- SUBTÓPICOS — MÓDULO 5 (13)
INSERT INTO public.subtopics (topic_id, is_system, title, order_index) VALUES
('20000000-0000-0000-0000-000000000005', TRUE, 'Entrada e saída de dados', 1),
('20000000-0000-0000-0000-000000000005', TRUE, 'Função printf()', 2),
('20000000-0000-0000-0000-000000000005', TRUE, 'Função scanf()', 3),
('20000000-0000-0000-0000-000000000005', TRUE, 'Especificadores de formato (%d, %f, %lf, %c)', 4),
('20000000-0000-0000-0000-000000000005', TRUE, 'Entrada de números inteiros e reais', 5),
('20000000-0000-0000-0000-000000000005', TRUE, 'Entrada de caracteres', 6),
('20000000-0000-0000-0000-000000000005', TRUE, 'Entrada de textos', 7),
('20000000-0000-0000-0000-000000000005', TRUE, 'Utilização de & no scanf()', 8),
('20000000-0000-0000-0000-000000000005', TRUE, 'Diferença entre scanf() e fgets()', 9),
('20000000-0000-0000-0000-000000000005', TRUE, 'Formatação da saída', 10),
('20000000-0000-0000-0000-000000000005', TRUE, 'Quebra de linha', 11),
('20000000-0000-0000-0000-000000000005', TRUE, 'Erros comuns na leitura de dados', 12),
('20000000-0000-0000-0000-000000000005', TRUE, 'Relação entre entrada, processamento e saída', 13);

-- SUBTÓPICOS — MÓDULO 6 (13)
INSERT INTO public.subtopics (topic_id, is_system, title, order_index) VALUES
('20000000-0000-0000-0000-000000000006', TRUE, 'Tomada de decisão em algoritmos', 1),
('20000000-0000-0000-0000-000000000006', TRUE, 'Estrutura if', 2),
('20000000-0000-0000-0000-000000000006', TRUE, 'Estrutura else', 3),
('20000000-0000-0000-0000-000000000006', TRUE, 'Estrutura else if', 4),
('20000000-0000-0000-0000-000000000006', TRUE, 'Decisões aninhadas', 5),
('20000000-0000-0000-0000-000000000006', TRUE, 'Condições simples e compostas', 6),
('20000000-0000-0000-0000-000000000006', TRUE, 'Utilização de operadores relacionais e lógicos', 7),
('20000000-0000-0000-0000-000000000006', TRUE, 'Estrutura switch e case', 8),
('20000000-0000-0000-0000-000000000006', TRUE, 'Utilização de break', 9),
('20000000-0000-0000-0000-000000000006', TRUE, 'Diferenças entre as estruturas', 10),
('20000000-0000-0000-0000-000000000006', TRUE, 'Construção de condições', 11),
('20000000-0000-0000-0000-000000000006', TRUE, 'Interpretação de fluxos de decisão', 12),
('20000000-0000-0000-0000-000000000006', TRUE, 'Erros comuns em condições', 13);

-- SUBTÓPICOS — MÓDULO 7 (16)
INSERT INTO public.subtopics (topic_id, is_system, title, order_index) VALUES
('20000000-0000-0000-0000-000000000007', TRUE, 'Conceito de repetição', 1),
('20000000-0000-0000-0000-000000000007', TRUE, 'Laços de repetição', 2),
('20000000-0000-0000-0000-000000000007', TRUE, 'Estrutura for', 3),
('20000000-0000-0000-0000-000000000007', TRUE, 'Estrutura while', 4),
('20000000-0000-0000-0000-000000000007', TRUE, 'Estrutura do while', 5),
('20000000-0000-0000-0000-000000000007', TRUE, 'Diferenças entre os laços', 6),
('20000000-0000-0000-0000-000000000007', TRUE, 'Contadores', 7),
('20000000-0000-0000-0000-000000000007', TRUE, 'Acumuladores', 8),
('20000000-0000-0000-0000-000000000007', TRUE, 'Condições de parada', 9),
('20000000-0000-0000-0000-000000000007', TRUE, 'Repetições determinadas e indeterminadas', 10),
('20000000-0000-0000-0000-000000000007', TRUE, 'Repetições aninhadas', 11),
('20000000-0000-0000-0000-000000000007', TRUE, 'Utilização de break', 12),
('20000000-0000-0000-0000-000000000007', TRUE, 'Utilização de continue', 13),
('20000000-0000-0000-0000-000000000007', TRUE, 'Laços infinitos', 14),
('20000000-0000-0000-0000-000000000007', TRUE, 'Rastreamento de variáveis durante uma repetição', 15),
('20000000-0000-0000-0000-000000000007', TRUE, 'Interpretação de algoritmos com laços', 16);

-- SUBTÓPICOS — MÓDULO 8: VETORES UNIDIMENSIONAIS (20)
INSERT INTO public.subtopics (topic_id, is_system, title, order_index) VALUES
('20000000-0000-0000-0000-000000000008', TRUE, 'O que é um vetor', 1),
('20000000-0000-0000-0000-000000000008', TRUE, 'Para que serve', 2),
('20000000-0000-0000-0000-000000000008', TRUE, 'Declaração de vetores em C', 3),
('20000000-0000-0000-0000-000000000008', TRUE, 'Declaração de vetores em Portugol', 4),
('20000000-0000-0000-0000-000000000008', TRUE, 'Índices', 5),
('20000000-0000-0000-0000-000000000008', TRUE, 'Posições', 6),
('20000000-0000-0000-0000-000000000008', TRUE, 'Acesso aos elementos', 7),
('20000000-0000-0000-0000-000000000008', TRUE, 'Inicialização', 8),
('20000000-0000-0000-0000-000000000008', TRUE, 'Atribuição de valores', 9),
('20000000-0000-0000-0000-000000000008', TRUE, 'Leitura de valores', 10),
('20000000-0000-0000-0000-000000000008', TRUE, 'Exibição de elementos', 11),
('20000000-0000-0000-0000-000000000008', TRUE, 'Percorrer vetores com laços de repetição', 12),
('20000000-0000-0000-0000-000000000008', TRUE, 'Preencher vetores utilizando for', 13),
('20000000-0000-0000-0000-000000000008', TRUE, 'Somar elementos', 14),
('20000000-0000-0000-0000-000000000008', TRUE, 'Calcular médias', 15),
('20000000-0000-0000-0000-000000000008', TRUE, 'Encontrar maior e menor valor', 16),
('20000000-0000-0000-0000-000000000008', TRUE, 'Pesquisar elementos', 17),
('20000000-0000-0000-0000-000000000008', TRUE, 'Alterar valores armazenados', 18),
('20000000-0000-0000-0000-000000000008', TRUE, 'Erros de índice', 19),
('20000000-0000-0000-0000-000000000008', TRUE, 'Relação entre vetores e estruturas de repetição', 20);

-- SUBTÓPICOS — MÓDULO 9: VETORES BIDIMENSIONAIS E MATRIZES (19)
INSERT INTO public.subtopics (topic_id, is_system, title, order_index) VALUES
('20000000-0000-0000-0000-000000000009', TRUE, 'O que é uma matriz', 1),
('20000000-0000-0000-0000-000000000009', TRUE, 'Diferença entre vetor e matriz', 2),
('20000000-0000-0000-0000-000000000009', TRUE, 'Linhas e colunas', 3),
('20000000-0000-0000-0000-000000000009', TRUE, 'Declaração de matrizes em C', 4),
('20000000-0000-0000-0000-000000000009', TRUE, 'Declaração de matrizes em Portugol', 5),
('20000000-0000-0000-0000-000000000009', TRUE, 'Índices bidimensionais', 6),
('20000000-0000-0000-0000-000000000009', TRUE, 'Acesso aos elementos', 7),
('20000000-0000-0000-0000-000000000009', TRUE, 'Inicialização', 8),
('20000000-0000-0000-0000-000000000009', TRUE, 'Atribuição de valores', 9),
('20000000-0000-0000-0000-000000000009', TRUE, 'Leitura de dados', 10),
('20000000-0000-0000-0000-000000000009', TRUE, 'Exibição dos elementos', 11),
('20000000-0000-0000-0000-000000000009', TRUE, 'Percorrer matrizes', 12),
('20000000-0000-0000-0000-000000000009', TRUE, 'Utilização de laços aninhados', 13),
('20000000-0000-0000-0000-000000000009', TRUE, 'Relação entre linhas, colunas e posições', 14),
('20000000-0000-0000-0000-000000000009', TRUE, 'Soma de elementos', 15),
('20000000-0000-0000-0000-000000000009', TRUE, 'Cálculo de somas por linha e coluna', 16),
('20000000-0000-0000-0000-000000000009', TRUE, 'Pesquisa de valores', 17),
('20000000-0000-0000-0000-000000000009', TRUE, 'Identificação de erros de índice', 18),
('20000000-0000-0000-0000-000000000009', TRUE, 'Rastreamento de algoritmos envolvendo matrizes', 19);

-- SUBTÓPICOS — MÓDULO 10: INTEGRAÇÃO DOS CONTEÚDOS (5)
INSERT INTO public.subtopics (topic_id, is_system, title, order_index) VALUES
('20000000-0000-0000-0000-000000000010', TRUE, 'Algoritmos com entrada, operadores lógicos e tomada de decisão', 1),
('20000000-0000-0000-0000-000000000010', TRUE, 'Programas com laços de repetição para processamento de múltiplos valores', 2),
('20000000-0000-0000-0000-000000000010', TRUE, 'Cálculo de médias e análise estatística usando vetores', 3),
('20000000-0000-0000-0000-000000000010', TRUE, 'Busca e processamento em matrizes bidimensionais', 4),
('20000000-0000-0000-0000-000000000010', TRUE, 'Problemas completos integrando entrada, operadores, condições, laços e vetores', 5);

-- COMPETÊNCIAS DIAGNÓSTICAS GRANULARES (Permite apontar exatamente onde está a dificuldade)
INSERT INTO public.competencies (topic_id, slug, name, description) VALUES
('20000000-0000-0000-0000-000000000001', 'algoritmos.decomposicao_abstracao', 'Decomposição e Abstração', 'Quebrar problemas complexos em etapas menores e filtrar dados relevantes.'),
('20000000-0000-0000-0000-000000000001', 'algoritmos.eps_fluxo', 'Entrada, Processamento e Saída', 'Identificar dados de entrada, transformações necessárias e saídas esperadas.'),
('20000000-0000-0000-0000-000000000002', 'c_fundamentos.compilacao_estrutura', 'Compilação e Estrutura C17', 'Compreender etapas de compilação, diretivas #include e assinatura da função main().'),
('20000000-0000-0000-0000-000000000002', 'c_fundamentos.declaracao_inicializacao', 'Declaração, Inicialização e Atribuição', 'Evitar lixo de memória inicializando variáveis antes da leitura/uso.'),
('20000000-0000-0000-0000-000000000003', 'operadores.divisao_inteira_modulo', 'Divisão Inteira, Real e Módulo (%)', 'Distinguir 5 / 2 (resultado 2) de 5.0 / 2 (resultado 2.5) e aplicar resto %.'),
('20000000-0000-0000-0000-000000000003', 'operadores.precedencia_atribuicao', 'Precedência e = vs ==', 'Avaliar expressões conforme precedência/associatividade e não confundir atribuição com igualdade.'),
('20000000-0000-0000-0000-000000000004', 'booleana.tabelas_operadores', 'Operadores Lógicos e Tabela-Verdade', 'Avaliar AND, OR, NOT, XOR e aplicar negação de expressões compostas.'),
('20000000-0000-0000-0000-000000000005', 'io.especificadores_endereco', 'Especificadores e Operador &', 'Associar %d, %f, %lf, %c aos tipos corretos e passar endereço (&) no scanf().'),
('20000000-0000-0000-0000-000000000005', 'io.buffer_strings', 'Leitura de Caracteres e Strings', 'Lidar com quebra de linha residual no buffer e escolher entre scanf e fgets.'),
('20000000-0000-0000-0000-000000000006', 'decisao.condicoes_compostas', 'Construção de Condições if/else', 'Formular intervalos (ex: x >= 0 && x <= 10) e encadear else if corretamente.'),
('20000000-0000-0000-0000-000000000006', 'decisao.switch_break', 'Estrutura switch/case e break', 'Controlar o fluxo de seleção múltipla e evitar fall-through acidental.'),
('20000000-0000-0000-0000-000000000007', 'repeticao.controle_lacos', 'Controle de Laços (for, while, do-while)', 'Definir inicialização, condição de parada e atualização sem laços infinitos.'),
('20000000-0000-0000-0000-000000000007', 'repeticao.contadores_acumuladores', 'Contadores, Acumuladores e Rastreamento', 'Inicializar acumuladores em zero e executar teste de mesa passo a passo.'),
('20000000-0000-0000-0000-000000000008', 'vetores.indices_limites', 'Índices Base 0 e Limites de Vetor', 'Compreender que um vetor de tamanho N vai de 0 até N-1 e evitar acesso fora dos limites.'),
('20000000-0000-0000-0000-000000000008', 'vetores.percurso_agregacao', 'Percurso e Algoritmos em Vetores', 'Preencher, somar, calcular médias, buscar elementos e achar maior/menor valor com for.'),
('20000000-0000-0000-0000-000000000009', 'matrizes.indices_bidimensionais', 'Índices Bidimensionais [linha][coluna]', 'Distinguir índice de linha e índice de coluna na declaração e no acesso em C e Portugol.'),
('20000000-0000-0000-0000-000000000009', 'matrizes.lacos_aninhados_somas', 'Laços Aninhados e Somas por Linha/Coluna', 'Percorrer matrizes com dois laços aninhados e acumular somas totais, por linha e por coluna.'),
('20000000-0000-0000-0000-000000000010', 'integracao.sintese_algoritmica', 'Integração Multi-conceito', 'Combinar leitura, lógica booleana, decisões, laços e estruturas indexadas em um mesmo problema.')
ON CONFLICT (slug) DO NOTHING;

-- REFERÊNCIAS TÉCNICAS CONSOLIDADAS (Sem referências inventadas)
INSERT INTO public.study_references (subject_id, is_system, title, author_or_source, reference_type, url_or_citation) VALUES
('10000000-0000-0000-0000-000000000001', TRUE, 'ISO/IEC 9899:2018 (C17 Standard)', 'International Organization for Standardization', 'especificacao', 'Especificação oficial da linguagem C17'),
('10000000-0000-0000-0000-000000000001', TRUE, 'The C Programming Language (2nd Edition)', 'Brian W. Kernighan & Dennis M. Ritchie', 'livro', 'Prentice Hall, ISBN 978-0131103627'),
('10000000-0000-0000-0000-000000000001', TRUE, 'Documentação Oficial do Portugol Studio', 'UNIVALI / LITE', 'documentacao', 'https://univali-lite.github.io/Portugol-Studio/'),
('10000000-0000-0000-0000-000000000001', TRUE, 'GCC Online Documentation — C Dialect Options', 'GNU Project', 'documentacao', 'https://gcc.gnu.org/onlinedocs/')
ON CONFLICT DO NOTHING;