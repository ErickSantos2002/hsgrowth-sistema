# Parcerias — ajustes do feedback da Klose (homologação)

**Data:** 09/12/2026 · **Origem:** doc "Feedback HSGrowth: Programa de Parceiros (homologação) v6"
(Ketlin Scalco e Davi Xavier, 30/11/2026), discutido item a item com o usuário em 09/12.

**Entregas:** 3 versões, nesta ordem.

| Entrega | Conteúdo | Migration | Afeta Vendas |
|---|---|---|---|
| A — Pacote rápido | itens 3, 4, 6, 7, 8 | não | não |
| B — Card do parceiro e ativação | item 5 e Regra 2 | não (stage é texto) | não |
| C — Reserva de CNPJ | itens 1, 2 e Regra 1 | sim, aditiva | **sim** (produção) |

Produção tinha **0 parceiros** em 09/12/2026 (lido no banco). Trocar texto livre por lista e
mudar as situações da Aquisição não exige conversão de dados reais; no homo os dados de teste
ficam como estão (texto antigo continua aparecendo até alguém editar).

---

## Entrega A — Pacote rápido

### A1. UF da oportunidade em lista (item 3)

- Nova Oportunidade e card da oportunidade (bloco Empresa e contato): o campo UF vira lista com
  as 27 UFs (`SelectMenu`). O backend já aceita só 2 letras; passa a aceitar só uma das 27.
- Valor antigo fora da lista continua aparecendo (opção extra "XX (antigo)") até ser trocado.

### A2. Segmento dependente do Setor (item 3)

- O **Setor da empresa** continua com a lista de Vendas (`SECTORS`).
- O **Segmento** (`company_segment`) vira lista que **depende do Setor**: só aparecem os
  segmentos do setor escolhido. Trocar o Setor limpa o Segmento. Opcional, como hoje.
- Oportunidade antiga com Segmento digitado à mão mostra o texto como opção "(antigo)" até alguém
  trocar. Sem migration (as colunas já existem).
- A lista fica num arquivo só (`frontend/src/constants/segmentos.ts`), e o backend valida o par
  Setor→Segmento com a mesma tabela (`backend/app/services/parcerias/listas.py`).
- Rascunho aprovado pelo usuário (validar com Klose/H&S sem travar a entrega). Todo setor termina
  com "Outro":

| Setor | Segmentos |
|---|---|
| Indústria (manufatura em geral) | Metalmecânica · Plásticos e borracha · Têxtil e confecção · Móveis e madeira · Eletroeletrônicos · Máquinas e equipamentos |
| Indústrias de Transformação | Cerâmica e vidro · Cimento e concreto · Embalagens · Higiene e limpeza · Farmacêutica |
| Alimentos e Bebidas | Laticínios · Bebidas · Panificação e massas · Conservas · Rações |
| Frigoríficos | Bovinos · Aves · Suínos · Pescados |
| Agroindústria / Agronegócio | Produção de grãos · Hortifrúti · Pecuária · Florestal · Insumos agrícolas |
| Processadoras de Grãos | Esmagamento de soja · Moinho de trigo · Arroz e feijão · Milho e derivados · Armazéns e silos |
| Usinas de Açúcar / Etanol | Açúcar · Etanol · Bioenergia / cogeração |
| Componentes Automotivos | Autopeças · Montadora · Pneus · Implementos rodoviários |
| Logística e Transporte | Transporte de cargas · Produtos perigosos / combustíveis · Transporte de passageiros / fretamento · Armazenagem / CD · Operador logístico |
| Construção Civil | Obras residenciais · Infraestrutura / obras pesadas · Incorporação · Pavimentação |
| Mineração | Minério de ferro · Agregados (brita e areia) · Calcário · Metais preciosos · Carvão |
| Óleo e Gás / Energia | Distribuição de combustíveis · Postos de combustível · Geração de energia · Transmissão e distribuição elétrica · Petróleo e gás |
| Química / Petroquímica | Fertilizantes · Tintas e vernizes · Defensivos agrícolas · Gases industriais |
| Papel e Celulose | Celulose · Papel · Embalagens de papelão |
| Metalurgia / Siderurgia | Siderurgia · Fundição · Laminação · Galvanização |
| Portos e Terminais | Porto público · Terminal privado · Granéis · Contêineres |
| Saneamento / Utilidades Públicas | Água e esgoto · Coleta de resíduos · Gás canalizado |
| Serviços Industriais / Facilities | Limpeza e conservação · Segurança patrimonial · Manutenção industrial · Terceirização de mão de obra |
| Cooperativas / Associações Produtivas | Cooperativa agrícola · Cooperativa de transporte · Associação industrial |
| Outros | Outro |

### A3. Campos do parceiro em lista (item 4)

Novo Parceiro e card do parceiro (Dados do parceiro). Colunas atuais, sem migration:

- **Tipo de parceiro** (`partner_type`): Revenda de controle de acesso/catracas · Integrador ·
  Consultoria de SST · Distribuidor de EPI · Representante comercial · Outro.
- **Origem do parceiro** (`origin`): Indicação de hunter · Prospecção H&S · Evento · Site ·
  LinkedIn · Outro. Empresa indicada por hunter recebe "Indicação de hunter" automaticamente.
- **Região** (`region`): UFs com **multisseleção**, gravadas como texto separado por vírgula
  ("PR,RS,SC", ordem alfabética).
- **Segmento** (`segment`) passa a se chamar **"Setores em que atua"**: lista `SECTORS` com
  multisseleção, gravada separada por " | " (os nomes de setor têm vírgula e barra).
- Backend valida cada valor contra a lista (422 com mensagem em português). Valor antigo fora da
  lista é preservado se o campo não for enviado (o Salvar já manda só o que mudou).

### A4. Preencher a empresa pelo CNPJ (item 6)

- Rota nova em Parcerias, `GET /parcerias/cnpj/{cnpj}/dados`, para parceiro, equipe do parceiro,
  hunter e interno (o parceiro não acessa `/clients`). Reaproveita `cnpj_lookup_service`.
  Não conta no limite diário de consultas do semáforo.
- Responde razão social, cidade, UF, CNAE (código e descrição) e **Setor sugerido**.
- Setor sugerido sai de uma tabela CNAE (2 primeiros dígitos, a "divisão") → Setor, em
  `backend/app/services/parcerias/cnae_setor.py`. Sem correspondência = sem sugestão.
- Nova Oportunidade: depois do Consultar dar livre ou amarelo, o front chama a rota e preenche
  **só campos vazios** (razão social, cidade, UF, setor). Falha na busca não atrapalha: só não
  preenche.
- Novo Parceiro (Empresa): ao sair do campo CNPJ válido, preenche o nome se estiver vazio.

### A5. Obrigatórios no Novo Parceiro (item 7)

- Empresa: **CNPJ obrigatório e validado** (`app/utils/cnpj.py`). Hunter segue como hoje
  (CPF ou CNPJ).
- **Responsável H&S** aparece no cadastro, **opcional** ("Nenhum"), mesmas opções do card.

### A6. Aba Oportunidades clicável (item 8)

- Cada contador por etapa vira botão; clicado, mostra abaixo a lista das oportunidades daquele
  parceiro naquela etapa (título, empresa, valor, vendedor) com link para o card.
- O rótulo "Aguardando Pedido" deixa de ser cortado (quebra de linha em vez de truncar).

---

## Entrega B — Card do parceiro e ativação

### B1. Card do parceiro (item 5)

- CNPJ só em **Dados do parceiro** (sai do bloco Programa de Parceiros).
- Os três botões Salvar (Programa de Parceiros, Dados do parceiro, Qualificação) saem. Hoje os
  três já chamam a mesma função e salvam tudo; o problema é só a tela.
- No lugar, uma **faixa fixa no rodapé da coluna da esquerda**, que só aparece quando há
  alteração: "Alterações não salvas · Descartar · Salvar". Some ao salvar, ao descartar ou se a
  pessoa desfizer a edição na mão. Quem não pode editar nunca vê a faixa.
- Sair do card (voltar, outro menu, fechar a aba) com alteração pendente pergunta
  "Sair sem salvar?".
- **Equipe** e **Acessos ao CRM** viram um bloco só, **"Equipe"**: uma lista com etiqueta por
  pessoa (**Responsável da empresa** = acesso; **Vendedor** = membro da equipe), "Dar acesso ao
  CRM" por pessoa sem login, e um formulário de adicionar com a escolha Responsável/Vendedor.
  O banco não muda (só a tela junta as duas listas). Regras de quem vê e quem mexe continuam as
  de hoje.

### B2. Ativo x Ativado, Perdido (Regra 2)

Situações da Aquisição:

> Potencial → Convidado → **Ativo** → **Ativado** · Bloqueado · **Perdido**

- **Ativo** = aceitou os termos (é o "Ativado" de hoje, renomeado; código `ativo`).
- **Ativado** (código `ativado`) = usou o canal. Muda **sozinho** na primeira de:
  elegibilidade validada (`oportunidade_validada`), oportunidade chega em Proposta
  (`proposta_enviada`), Ganho confirmado (`primeira_venda`). Grava `activation_evidence`,
  `activated_at` e `activation_opportunity_id` (colunas que já existem). Só sobe de Ativo para
  Ativado; nunca desce sozinho.
- Cabeçalho do card: "Ativado em dd/mm — primeira proposta enviada".
- **Perdido** (código `perdido`): só admin e gerente, com motivo (Sem interesse · Não assinou os
  termos · Sem perfil · Outro) e detalhe opcional; usa `loss_reason`, `loss_detail`, `lost_at`.
  **Reabrir** volta para a situação calculada (Potencial/Convidado/Ativo/Ativado), como o
  Desbloquear faz hoje. Parceiro Perdido não cria oportunidade (como o Bloqueado).
- **Alerta de 30 dias**: parceiro em **Ativo** há 30 dias (desde o aceite) sem nenhuma
  oportunidade → aviso pelo sino e e-mail para o Responsável H&S (sem responsável, os admins —
  mesmo padrão do alerta de convite), uma vez por parceiro. Usa o interruptor do convite
  (Configurações → Notificações → Parcerias, renomeado "Convite e parceiro sem uso"), para não
  precisar de migration.
- Dashboard: mostrar **Ativos** e **Ativados** separados.
- Migration: não precisa (`stage` é texto). Cards do homo em "ativado" com termos aceitos e sem
  evidência passam a "ativo" por um script de dados rodado no homo (produção sem parceiros).

---

## Entrega C — Reserva de CNPJ

### Regra geral (vale para Parcerias e Vendas)

| Situação do CNPJ | Hoje | Depois |
|---|---|---|
| Nenhum registro | Livre, cadastra | Igual |
| Registro **protegido** (negociação viva) | Bloqueia; vendedor pode pedir liberação; parceiro não | Bloqueia; **vendedor e parceiro** podem pedir liberação |
| Compra recente / perda recente | Bloqueia até a data; vendedor pode pedir; parceiro não | Bloqueia; **vendedor e parceiro** podem pedir |
| Registro **aberto e parado** (proteção vencida) | Some: "Livre", e ficam dois registros abertos | **Bloqueia com motivo "parado"**; quem quiser cadastrar **pede liberação** |

- "Parado" = aberto e sem proteção (mesma regra de hoje: sem atividade agendada, sem atraso de
  até N dias, sem movimento nos últimos N dias; N configurável, padrão 10).
- O pedido guarda os dados preenchidos; **o card/oportunidade só nasce quando admin ou gerente
  liberam** (como o `criar_card` de Vendas). Recusado, nada é criado e quem pediu vê o motivo.
- Ao liberar, o registro antigo **não fecha sozinho**; a gestão fecha na mão se quiser.
- Quem decide: **admin e gerente** (como hoje em Vendas).
- Gestão (admin/gerente) continua podendo cadastrar direto com justificativa, como hoje.
- Sem botão "Avise-me quando liberar".

### C1. Consulta de CNPJ (item 1)

- Novo motivo `parado` no semáforo (vermelho), frase "Existe um registro parado com esta empresa.
  Para cadastrar, peça liberação à H&S."
- Para admin, gerente, vendedor e SDR, os registros aparecem com o detalhe ("sem movimentação
  desde dd/mm"). Para o parceiro, sem nome de outro parceiro (como hoje).
- A frase "Nenhum card de Vendas nem oportunidade…" só aparece quando de fato não há registro.

### C2. Pedido de liberação do parceiro (item 2)

- Nova Oportunidade bloqueada (qualquer motivo vermelho) mostra **"Pedir liberação"** com
  justificativa; o pedido guarda os dados da oportunidade.
- A aba **Liberações** da Consulta de CNPJ passa a listar pedidos de Vendas e de Parceiros, com
  filtro **Vendas x Parceiros**. Quem pediu acompanha os próprios pedidos (o parceiro vê só os
  dele).
- Ao liberar, a oportunidade é criada com a liberação registrada (`cnpj_liberado_por_id`,
  `cnpj_justificativa`), elegibilidade "Em análise" como qualquer outra.
- Migration aditiva em `cnpj_release_requests`: `partner_id` e `opportunity_id` (FK, nullable),
  novo kind `criar_oportunidade`.

### C3. Vendas: card parado vira pedido

- A trava de Vendas (`parcerias/vendas.py`) passa a barrar também o card **parado** de outro
  vendedor (e a oportunidade parada de parceiro), em criar, vincular, reabrir e clonar, com o
  mesmo 409 `cnpj_bloqueado` que já abre o pedido de liberação na tela.
- Continua valendo o que não bloqueia hoje: card do próprio usuário (responsável ou SDR), da
  dupla do card de origem, lead de integração e importação de planilha.
- **Muda o dia a dia de Vendas em produção.** Antes do deploy, medir (só lendo) quantos cards
  abertos estão parados hoje e avisar o time.

### C4. Regra 1 (elegibilidade)

- Sem pausa: os 10 dias correm durante "Em análise". A elegibilidade não trava etapa nenhuma
  (desde 04/11), então o parceiro trabalha normalmente. Parado > N dias cai em C3/C2.
- Sem prazo e sem alerta para a H&S validar.
- Resposta para a Klose: "Os 10 dias correm normalmente durante a análise, porque a análise não
  trava o parceiro. Se a oportunidade parar, outro parceiro só pega com liberação da H&S."

---

## Fora do escopo

- Link "Cliente/Pessoa no CRM" no card da oportunidade: fica como está (decisão do usuário).
- Voltar às 6 etapas completas do documento guia na Aquisição.
- "Avise-me quando liberar" e prazo de validação da elegibilidade.

## Perguntas para a Klose/H&S (não travam as entregas)

1. Validar a tabela Setor → Segmento (A2).
2. Validar as listas de Tipo e Origem (A3) — são as sugeridas por elas.
3. Validar os motivos de Perdido do parceiro (B2).

## Testes

- Backend com pytest (SQLite em memória) para listas e validações (A), ativação automática,
  Perdido/Reabrir e alerta de 30 dias (B), semáforo `parado`, pedido do parceiro e trava de
  Vendas com card parado (C).
- Front: `npm run type-check` e `npm run build`; conferência pelo homo.
