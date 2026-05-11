---
trigger: manual
---

# Prompt para Antigravity — Rateio Dinâmico Mensal

Analise o projeto atual e implemente um módulo de **rateio dinâmico mensal** para uso em **requisições de compra** e **requisições de despesa**.

Objetivo: substituir a planilha manual mensal por uma funcionalidade no sistema, mantendo a lógica da planilha de referência **Rateio Março/2026 Financeiro + Contábil**.

---

## 1. Contexto

Hoje o rateio é feito em planilha com duas bases principais.

### Base_Colaboradores

Contém colaboradores com:

```text
Nome
Centro de custo
Tipo de vínculo, como CLT ou PJ
```

Na referência existem **398 colaboradores**.

### Rateio

A aba de rateio consolida:

```text
Quantidade de colaboradores por centro de custo
Percentual de participação de cada centro
Valor rateado
Contrapartida negativa para fechamento contábil
```

Regra principal:

```text
percentual_centro = qtd_colaboradores_centro / total_colaboradores
valor_rateado = valor_total * percentual_centro
contrapartida = valor_rateado * -1
```

Exemplo:

```text
Total colaboradores: 398
Support: 81 colaboradores
Percentual: 81 / 398 = 20,35175879%
Valor base: R$ 1.499,39
Valor rateado: aprox. R$ 305,15
Contrapartida: -R$ 305,15
```

---

## 2. Centros de custo

O sistema deve suportar centros como:

```text
Administrative e Financial
Channels
Customer Success (CS)
Implementation Success (IS)
Marketing
People e Culture
Presales
Product
Revenue Operations (RevOps)
Sales
Support
Technology
```

Não fixar centros no código. Eles devem vir dinamicamente da base de colaboradores ou da tabela de centros de custo existente.

---

## 3. Competência mensal

O rateio tem recorrência mensal.

Cada competência deve ter sua própria base de cálculo, pois o headcount muda com o tempo.

O sistema deve permitir:

```text
Criar competência mensal
Selecionar ou importar base de colaboradores
Calcular quantidade por centro de custo
Calcular percentual por centro
Salvar rateio mensal
Fechar competência
Usar rateio em compras
Usar rateio em despesas
Consultar histórico
Duplicar competência anterior para o mês seguinte
Bloquear edição de rateios fechados ou já utilizados
```

Exemplos:

```text
Março/2026
Abril/2026
Maio/2026
```

---

## 4. Uso em compras e despesas

Nas requisições de compra e despesa, o usuário deve poder selecionar uma competência de rateio já fechada.

Ao informar o valor total da compra ou despesa, o sistema deve gerar automaticamente linhas como:

```text
Centro de custo | Percentual | Valor positivo | Contrapartida negativa
```

O total rateado deve fechar exatamente com o valor original da requisição.

---

## 5. Regras de cálculo

Implementar:

```text
1. Calcular total de colaboradores automaticamente.
2. Calcular colaboradores por centro automaticamente.
3. Calcular percentual: qtd_colaboradores_centro / total_colaboradores.
4. A soma dos percentuais deve fechar em 100%.
5. Calcular valor rateado: valor_total_requisicao * percentual_centro.
6. A soma dos valores positivos deve fechar com o valor total.
7. Gerar contrapartida: valor_rateado * -1.
8. Validar fechamento contábil.
9. Não permitir salvar, fechar ou usar rateio inválido.
```

Fechamento obrigatório:

```text
soma_positivos = valor_total_original
soma_negativos = valor_total_original * -1
saldo_final = 0
```

### Arredondamento

Usar precisão decimal interna e exibir 2 casas decimais.

Se houver diferença de centavos:

```text
Ajustar na última linha ou na linha de maior valor
Registrar o ajuste para auditoria
Garantir fechamento exato do total
```

---

## 6. Colunas informativas

A planilha possui marcações por centro:

```text
Hub Spot 01
PIPEFY
Ocupação
```

Cada campo pode ser SIM ou NÃO.

Implementar esses campos como atributos opcionais do centro de custo dentro da competência.

Nesta primeira entrega, eles **não devem alterar o cálculo principal**, salvo se já existir regra explícita no sistema.

Eles devem permitir filtros futuros:

```text
Rateio geral por headcount
Rateio apenas Hub Spot 01 = SIM
Rateio apenas PIPEFY = SIM
Rateio apenas Ocupação = SIM
Rateio manual por percentual
```

---

## 7. Rateio manual e parceiros

Além do rateio automático por headcount, a planilha tem **Custos Parceiros**, como:

```text
Traction
Code Builder
Data Center
```

Implementar dois tipos:

```text
1. Rateio automático por headcount
2. Rateio manual por percentuais definidos
```

No rateio manual, informar:

```text
Competência
Parceiro
Responsável, quando houver
Valor base
Centros de custo
Percentual por centro
Valor calculado
Contrapartida negativa
```

Validações:

```text
Percentuais devem somar 100%
Valores positivos devem fechar com o valor base
Contrapartidas devem fechar com o valor base negativo
Tratar arredondamento de centavos
Não permitir salvar rateio manual inválido
```

Exemplos da planilha:

```text
Traction | Anderson Onzi | R$ 10.000,00
Administrative e Financial: 20%
Channels: 26,66%
Presales: 26,67%
Sales: 26,67%

Traction | Bruno Tusset | R$ 10.000,00
Administrative e Financial: 20%
Customer Success (CS): 20%
Implementation Success (IS): 20%
Marketing: 20%
People e Culture: 20%

Code Builder | Kenner Grings | R$ 10.000,00
Product: 50%
Support: 25%
Technology: 25%

Code Builder | Eric | R$ 10.000,00
Technology: 100%
```

---

## 8. Modelagem sugerida

Seguir os padrões do projeto. Não criar arquitetura paralela.

Caso precise criar tabelas, usar algo equivalente a:

### rateio_competencias

```text
id
competencia_mes
competencia_ano
descricao
status
total_colaboradores
valor_referencia_opcional
created_at
updated_at
closed_at
created_by
```

Status:

```text
rascunho
calculado
fechado
utilizado
cancelado
```

### rateio_colaboradores_base

```text
id
rateio_competencia_id
nome_colaborador
centro_custo_id
tipo_vinculo
ativo
created_at
updated_at
```

### rateio_centros_custo

```text
id
rateio_competencia_id
centro_custo_id
quantidade_colaboradores
percentual
hubspot
pipefy
ocupacao
created_at
updated_at
```

### rateio_linhas

```text
id
rateio_competencia_id
tipo_rateio
origem
parceiro_nome
responsavel_nome
centro_custo_id
percentual
valor_base
valor_rateado
valor_contrapartida
ordem
created_at
updated_at
```

Tipos:

```text
headcount
manual
parceiro
```

### Vínculo com requisições

Relacionar com requisição de compra e despesa.

Campos sugeridos nas linhas da requisição:

```text
requisicao_id
tipo_requisicao
rateio_competencia_id
centro_custo_id
percentual_rateio
valor_rateado
valor_contrapartida
```

---

## 9. Tela ou fluxo

Criar tela ou fluxo de gestão mensal com:

```text
Listagem de competências
Criação de competência
Importação ou seleção da base de colaboradores
Visualização do total de colaboradores
Visualização por centro de custo
Percentual por centro
Edição das marcações Hub Spot 01, PIPEFY e Ocupação
Cálculo do rateio
Validação de fechamento
Fechamento da competência
Duplicação da competência anterior
Histórico mensal
Exportação semelhante à planilha, se já houver exportação
```

---

## 10. Geração mensal

Permitir gerar novo rateio a partir do mês anterior.

Ao duplicar:

```text
Copiar centros de custo
Copiar marcações Hub Spot 01, PIPEFY e Ocupação
Copiar regras manuais recorrentes de parceiros
Atualizar base de colaboradores
Recalcular percentuais
Preservar histórico anterior
```

Competências fechadas ou utilizadas não podem ser alteradas diretamente.

---

## 11. Auditoria e bloqueios

Implementar:

```text
Rateio rascunho pode ser editado
Rateio fechado não pode ser editado diretamente
Rateio utilizado não pode ser excluído
Alteração em rateio fechado deve gerar nova versão ou nova competência
Registrar usuário, data e hora de criação, alteração e fechamento
Registrar diferenças de arredondamento
Registrar origem: automático, manual ou parceiro
```

---

## 12. Critérios de aceite

A entrega deve atender:

```text
1. Base com 398 colaboradores calcula total corretamente.
2. Março/2026 reproduz os percentuais da planilha.
3. Valor base de R$ 1.499,39 gera valores proporcionais.
4. Soma dos positivos fecha em R$ 1.499,39.
5. Soma dos negativos fecha em -R$ 1.499,39.
6. Saldo final é zero.
7. Rateio pode ser usado em requisição de compra.
8. Rateio pode ser usado em requisição de despesa.
9. Rateio não fechado não pode ser usado.
10. Rateios manuais de parceiros são suportados.
11. Rateio manual deve somar 100%.
12. Diferença de centavos é tratada.
13. Histórico mensal é preservado.
14. Competências anteriores não são sobrescritas.
15. Padrões do projeto são respeitados.
```

Percentuais da referência:

```text
Administrative e Financial: 17 / 398 = 4,271356784%
Channels: 9 / 398 = 2,261306533%
Customer Success (CS): 42 / 398 = 10,55276382%
Implementation Success (IS): 61 / 398 = 15,32663317%
Marketing: 17 / 398 = 4,271356784%
People e Culture: 13 / 398 = 3,266331658%
Presales: 33 / 398 = 8,291457286%
Product: 22 / 398 = 5,527638191%
Revenue Operations (RevOps): 17 / 398 = 4,271356784%
Sales: 39 / 398 = 9,798994975%
Support: 81 / 398 = 20,35175879%
Technology: 47 / 398 = 11,80904523%
```

---

## 13. Antes de implementar

Analise:

```text
Stack utilizada
Backend
Frontend
ORM ou camada de banco
Padrão de migrations
Padrão de testes
Como compras são armazenadas
Como despesas são armazenadas
Como centros de custo são armazenados
Como usuários e permissões funcionam
```

Depois implemente usando os padrões existentes.

---

## 14. Testes obrigatórios

Criar testes para:

```text
Percentual por centro
Valor rateado
Fechamento positivo e negativo
Arredondamento
Competência mensal
Duplicação de competência
Bloqueio de edição de rateio fechado
Uso em compra
Uso em despesa
Rateio manual válido com 100%
Rateio manual inválido
Rateio de parceiro
Histórico mensal
```

---

## 15. Resultado esperado

Fluxo final:

```text
1. Financeiro cria competência.
2. Sistema carrega ou importa colaboradores.
3. Sistema calcula quantidade por centro.
4. Sistema calcula percentuais.
5. Financeiro revisa.
6. Financeiro fecha competência.
7. Usuários aplicam rateio em compras e despesas.
8. Sistema gera linhas automaticamente.
9. Totais fecham com a requisição.
10. Histórico mensal fica preservado.
```

A primeira entrega deve fechar exatamente com a lógica e os números da planilha de referência.
