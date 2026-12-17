# Changelog — HSGrowth CRM

Todas as mudanças notáveis neste projeto são documentadas aqui.
Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/).

---

## [1.11.47] — 16/12/2026

### Corrigido
- **Parcerias — pedido de liberação do parceiro:** ao liberar, o histórico da oportunidade (que o
  parceiro lê) não mostra mais com quem o CNPJ estava; esse detalhe fica só na justificativa, que o
  parceiro não vê. Também some o ponto duplo ("..") no texto da liberação quando o motivo ou a
  observação já terminam com ponto (vale para Vendas também).

## [1.11.46] — 15/12/2026

### Alterado
- **Reserva de CNPJ (feedback da Klose) — vale para Parcerias e Vendas:** card ou oportunidade **aberto
  e parado** (sem nada agendado e sem movimento há mais de 10 dias) agora **bloqueia** o CNPJ com o
  motivo "Parado". Antes ele sumia da consulta e o CNPJ aparecia Livre, abrindo dois registros da mesma
  empresa. Quem quiser cadastrar pede liberação; o registro antigo não fecha sozinho.
- **Consulta de CNPJ:** mostra "sem movimentação desde dd/mm/aaaa" no registro parado, e as regras do
  semáforo explicam o Parado.
- **Trava de Vendas:** a mensagem mostra o caso mais forte (em negociação antes de parado) e, no parado,
  desde quando o card está sem movimentação.

### Adicionado
- **Parceiro pede liberação de CNPJ:** no vermelho, a Nova Oportunidade tem "Pedir liberação à H&S"
  (motivo + dados da oportunidade); a oportunidade só entra no Pipeline quando admin ou gerente liberam.
  O parceiro vê os próprios pedidos na aba Liberações (sem ver com quem o CNPJ está); a gestão filtra
  Vendas e Parceiros.

### Banco de dados
- Migration aditiva `6e7f8a9b0c1d` (`cnpj_release_requests`: `partner_id`, `opportunity_id`). Pode rodar
  antes do código.

### Aviso ao time de Vendas
- Cards abertos e parados de outro vendedor passam a pedir liberação. Medição na produção em
  15/12/2026: 62 cards parados (61 CNPJs), 58 deles da mesma vendedora; 40 sem movimento há mais de 90
  dias. Script de conferência: `python scripts/parcerias/medir_cards_parados.py` (só leitura).

## [1.11.45] — 15/12/2026

### Alterado
- **Aquisição de Parceiros — Ativo x Ativado (feedback da Klose):** aceitar os termos agora deixa o
  parceiro **Ativo**; ele vira **Ativado** sozinho no primeiro uso do canal (oportunidade validada,
  oportunidade em Proposta ou além, ou venda confirmada), com a data e o motivo no cabeçalho do card.
  O dashboard da H&S mostra Parceiros ativos e Parceiros ativados, e "Empresas paradas" passa a
  incluir as ativas sem uso.
- **Card do parceiro:** CNPJ só em "Dados do parceiro"; os três botões Salvar viram uma faixa
  "Alterações não salvas · Descartar · Salvar" no pé da coluna, que só aparece quando há alteração;
  sair do card com alteração pendente pergunta antes. Equipe e Acessos ao CRM viram um bloco só,
  "Equipe", com etiqueta Responsável da empresa / Vendedor.

### Adicionado
- **Parceiro Perdido:** admin e gerente marcam com motivo (Sem interesse, Não assinou os termos, Sem
  perfil, Outro) e detalhe opcional; Reabrir volta para a situação calculada. Parceiro Perdido não
  registra oportunidade.
- **Alerta:** parceiro ativo há 30 dias sem nenhuma oportunidade avisa o Responsável H&S (ou os admins)
  pelo sino e e-mail, no mesmo interruptor do convite (renomeado "Convite e parceiro sem uso").

### Dados
- Sem migration. No homo, rodar `python scripts/parcerias/ativo_x_ativado.py --dry` e depois sem
  `--dry` (parceiros "ativado" sem evidência de uso viram "ativo").

## [1.11.44] — 15/12/2026

### Corrigido
- **Parcerias — listas cortadas:** nos formulários de parceiro e oportunidade (modais e cards), a lista
  aberta não é mais cortada pela borda do modal ou do painel: fica por cima da tela e abre para cima
  quando falta espaço embaixo. Vale para as listas comuns e para Região/Setores.
- **Região e Setores com mais de 3 itens:** passar o mouse em "N selecionados" mostra quais são.

## [1.11.43] — 15/12/2026

### Alterado
- **Parcerias — listas fechadas (feedback da Klose):** UF da oportunidade em lista; Segmento passa a
  depender do Setor (trocar o Setor limpa o Segmento que não serve). No parceiro, Tipo, Origem, Região
  (várias UFs) e Setores em que atua (vários) viram listas. Empresa indicada por hunter recebe a origem
  "Indicação de hunter" sozinha. Valores antigos em texto livre continuam até alguém trocar
  (aparecem como "(antigo)" ou "Antes: ...").
- **Novo Parceiro:** CNPJ obrigatório e validado; Responsável H&S (opcional) já no cadastro.

### Adicionado
- **Empresa preenchida pelo CNPJ:** na Nova Oportunidade, depois do Consultar, razão social, cidade, UF
  e um Setor sugerido pelo CNAE vêm da Receita (só nos campos vazios). No Novo Parceiro, o nome.
  Rota nova `GET /parcerias/cnpj/{cnpj}/dados` (não conta no limite de consultas).
- **Aba Oportunidades do parceiro:** os contadores por etapa abrem a lista das oportunidades.

## [1.11.42] — 14/12/2026

### Corrigido
- **Informação de contato:** os botões Subir, Descer, Editar pessoa e Desvincular dividem a largura
  da faixa por igual, centralizados.

## [1.11.41] — 10/12/2026

### Corrigido
- **Informação de contato:** o menu ⋮ de cada pessoa (Subir, Descer, Editar, Desvincular) era cortado
  pela borda da seção; agora abre como uma faixa dentro da própria linha.
- Vincular, marcar responsável ou mudar a ordem não fecha mais a seção (o card recarrega sem a tela
  de "Carregando...").
- Em card ganho/perdido (somente leitura) dá para abrir cada pessoa e ver e-mails e telefones.

## [1.11.40] — 10/12/2026

### Adicionado
- **Vários contatos por negócio (Vendas):** "Informação de contato" virou uma lista (Pessoa 1, 2, 3…),
  cada pessoa com o check **Responsável**. Vincular/Cadastrar adicionam ao fim da lista em vez de
  substituir. Cards existentes: a pessoa atual virou a Pessoa 1, já responsável.
- **Trava do Agendado:** para ir de Conectado para Agendado é preciso ao menos 1 responsável, e cada
  responsável com nome, e-mail, cargo e área. Do Agendado em diante o negócio não fica sem responsável.
- **Discador "Para quem ligar?":** escolhe a pessoa e depois o número, no botão Ligar, no 📞 de cada
  pessoa, na Seção de Foco e no Modo Foco (que agora enxerga os 6 números).

### Alterado
- Convite de reunião, lembretes e "Enviar e-mail" vão para os responsáveis marcados (ou para a
  Pessoa 1, se ninguém estiver marcado).
- Histórico do card registra pessoa vinculada/desvinculada e marcada/desmarcada como responsável.
- Filtro por pessoa e token do Agent Growth acham o card pela pessoa em qualquer posição da lista.

### Migration
- `5d6e7f8a9b0c` (aditiva): tabela `card_persons` + cópia da pessoa atual de cada card. Pode rodar
  antes do deploy.

## [1.11.39] — 08/12/2026

### Adicionado
- **Motivo de perda "Aparelho em garantia" nos boards de Serviço e Cobrança:** entra na lista
  `SERVICE_LOSS_REASONS`, então aparece na janela de perda, no filtro "Motivo de perda" do
  kanban e no gráfico de motivos da dashboard de Serviços.
- **Total no Ranking Vendedores (dashboard do vendedor):** linha "Total" no fim do ranking
  com a soma do valor e dos negócios fechados dos vendedores listados (os 5 primeiros do
  período — o servidor já manda só eles).
- **Troca do número da proposta no card de Serviços (de OS) confere com o GestorHS:** ao
  alterar o número, o CRM consulta o GestorHS e corrige a caixa. Se o GestorHS recusar, a
  troca é bloqueada e o motivo aparece na tela, mantendo o Resumo em edição com o que foi
  digitado.
  - **Dependência de deploy:** exige a rota `PUT /integracao/growthhs/caixas/{id}/proposta`
    no GestorHS já em produção antes de subir esta versão.
- **Filtro `card_aberto` nas tarefas (para o Guardi, no HS.OS):** `GET /card-tasks` e
  `GET /card-tasks/overdue` aceitam `card_aberto=true` (só tarefas de card aberto) ou
  `false` (só de card ganho/perdido); sem o parâmetro, nada muda. A resposta ganha
  `card_is_won` (0 aberto, 1 ganho, -1 perdido). Fechar o card continua sem concluir as
  tarefas dele — o time as usa de lembrete.

### Corrigido
- **Card de Serviços com a caixa já finalizada no GestorHS não fechava:** caixas que seguiram
  o fluxo no GestorHS sem passar pelo Ganho do CRM recusavam o número da proposta ("a
  proposta só pode ser trocada até Preparando Retorno"), e sem ele o Ganho ficava travado.
  Agora, quando o GestorHS recusa por fase (409), o número é gravado só no CRM, o card fica
  marcado (`service_cards.gestorhs_finalizada_em`) e aparece o aviso "essa caixa já foi
  finalizada no GestorHS". O Ganho desses cards também não é enviado ao GestorHS (nem o
  no-op, que regravaria a proposta da caixa); a confirmação do Ganho repete o aviso e o
  histórico registra "Ganho não enviado ao GestorHS". As demais recusas (proposta
  inexistente, de outro cliente) continuam bloqueando.
  - **Migration aditiva** (`4c5d6e7f8a9b`): pode rodar antes do deploy.
- **Build do frontend no Easypanel:** o rollup 4.68.6 (publicado em 18/11/2026) quebra o
  `vite build` no Alpine (`Code is nested too deeply` em `react-dom/client.js`). Como o
  Dockerfile apaga o `package-lock.json`, a versão nova entrava sozinha. Fixado em `4.68.5`
  via `overrides` no `package.json` — retirar quando sair uma versão corrigida.

---

## [1.11.38] — 04/12/2026

### Adicionado
- **Reverter Ganho nos boards de Serviço e de Cobrança:** o mesmo botão que já existe em
  Vendas, só para admin. O card que ganhou por engano volta para a etapa em que estava antes
  do Ganho (sem histórico, vai para a etapa ativa mais adiantada) e o histórico registra
  "Ganho revertido". Não desfaz o que o Ganho já fez: as atividades concluídas continuam
  concluídas e, em card de OS, o aviso de Ganho já mandado ao GestorHS não volta.
- **Dashboard de Serviços sem o ganho revertido:** com filtro por colaborador, o funil, o
  ranking, as recalibrações e a evolução contavam pelo evento de Ganho; agora só contam os
  cards que continuam em Ganho. Sem filtro, a contagem já seguia a etapa atual do card.

---

## [1.11.37] — 30/11/2026

### Alterado
- **Contador na aba Liberações da Consulta de CNPJ:** o número amarelo de pedidos de liberação
  pendentes, que já aparecia no menu ao lado de "Consulta de CNPJ", agora aparece também na aba
  Liberações (só para admin e gerente). Os dois se atualizam juntos ao liberar ou recusar.
- **Usuários em ordem alfabética:** a página de Usuários listava na ordem em que o banco
  devolvia, sem padrão. Agora a lista vem de A a Z pelo nome (acentos e maiúsculas não atrapalham),
  e os filtros de perfil, status e a busca continuam valendo sobre ela.

---

## [1.11.36] — 27/11/2026

### Corrigido
- **Link da reunião por vídeo "expirado" depois de remarcar:** ao mudar a data da reunião, a
  sala do Daily nunca era estendida (o endpoint passava a resposta da API, sem o nome da sala,
  e o erro ficava só no log). Agora a sala acompanha a nova data; se ela já tiver vencido, nasce
  uma sala nova (`hsg-<id>-2`) e o link do cliente continua o mesmo. Remarcar também limpa a
  tentativa anterior, e a tela avisa o vendedor se a sala não acompanhar.
- **Entrar no link antes da hora e sair "encerrava" a reunião:** a sala vazia disparava
  `meeting.ended` e o link do cliente passava a dizer "Esta reunião já foi encerrada.". Agora
  a entrada vale pelo horário (fim previsto + 4h); o cliente continua na sala de espera até o
  vendedor aceitar. Sem migration.
- **Horário errado na tela de entrada do cliente:** a página `/entrar/...` mostrava a hora em
  UTC (3h adiantada — reunião das 15:35 aparecia como 18:35). Agora mostra o horário de Brasília.

---

## [1.11.35] — 26/11/2026

### Alterado
- **Pedido de liberação de CNPJ também no resgate e no clone:** o vendedor ou SDR barrado pela
  trava de CNPJ ao reabrir um card perdido ou ao clonar um card agora pede a liberação na
  própria janela do bloqueio, com o motivo, em vez de só ver "Fale com o gerente". Admin e
  gerente decidem na aba Liberações da Consulta de CNPJ. Ao liberar, o resgate ou o clone é
  feito em nome de quem pediu e o card novo registra a liberação no histórico. Sem migration.

---

## [1.11.34] — 24/11/2026

### Alterado
- **Cobrança: Número da proposta no Resumo, igual ao Serviço:** o card de Cobrança ganhou o
  campo Número da proposta em Informações de Negócio.
  - Para avançar de **Proposta → Operações** passa a ser obrigatório o **número** (mais o
    Formulário enviado, como antes). O anexo da Proposta em Documentos ficou **opcional**,
    como já era no Serviço.
  - O número fica só no CRM: os cards de Cobrança vêm de calibração/atrasados, não de uma OS,
    então não há caixa no GestorHS para conferir.
  - A troca do número entra no histórico do card ("Número da proposta alterado de #X para #Y").
  - Sem migration (o número fica no `business_info`).

---

## [1.11.33] — 23/11/2026

### Alterado
- **Aba Liberações da Consulta de CNPJ com paginação:** a lista de pedidos mostra 10 por
  página, com a mesma paginação do Histórico de consultas. Trocar o filtro de situação volta
  para a página 1. Antes a lista cortava sem aviso nos 200 pedidos mais recentes.
  - `GET /api/v1/parcerias/liberacoes-cnpj` recebe `pagina` e devolve `{ total, itens }`.
  - Sem migration.

---

## [1.11.32] — 19/11/2026

### Adicionado
- **Pedido de liberação de CNPJ em Vendas:** o vendedor ou SDR barrado pela trava de CNPJ (CNPJ
  com um parceiro ou com outro vendedor) não fica mais só com o "Fale com o gerente". A janela do
  bloqueio pede o motivo e envia um **pedido de liberação**. Vale para criar card no board e para
  vincular empresa no card.
  - O card **só é criado quando a gestão liberar**. Até lá, o pedido guarda os dados preenchidos.
  - Admin e gerente recebem aviso no sino e decidem na nova aba **Liberações** da **Consulta de
    CNPJ**: **Liberar** (observação opcional) cria o card, ou vincula a empresa, em nome de quem
    pediu, e o histórico do card registra quem liberou e por quê; **Recusar** exige o motivo.
  - Quem pediu recebe a decisão no sino, acompanha os próprios pedidos na mesma aba e pode
    cancelar um pedido pendente.
  - O menu mostra, para admin e gerente, quantos pedidos estão esperando.
  - Reabrir e clonar card perdido, e a tela de editar card, continuam como antes.

### Banco de dados
- Migration `3b4c5d6e7f8a`: tabela nova `cnpj_release_requests`. **Aditiva**: pode rodar antes de
  subir o código.

---

## [1.11.31] — 19/11/2026

### Adicionado
- **Cadastro de hunter pelo board de Parcerias:** o botão Novo Parceiro (e o Adicionar card) do
  board de Aquisição agora tem duas abas, *Empresa parceira* e *Hunter*. Na aba Hunter, admin e
  gerente cadastram o hunter (pessoa ou empresa, com CPF/CNPJ, PIX e login por convite ou senha
  inicial): o card entra em Convidado e o login é criado na hora. Antes só o admin cadastrava
  hunter, pela tela Usuários (que continua funcionando).

### Banco de dados
- Nenhuma migration.

---

## [1.11.30] — 18/11/2026

### Corrigido
- **Envio de e-mail pelo card dava "Erro" com o e-mail já enviado:** com vários destinatários e
  anexos, o envio passava dos 30 segundos de espera da tela. A pessoa via "Erro ao enviar e-mail."
  e reenviava, e o cliente recebia em dobro (6 casos entre 02 e 15/10).
  - Os destinatários recebem ao mesmo tempo (até 4 por vez, o limite da Microsoft), não mais um
    por um.
  - A tela espera até 3 minutos só neste envio.
  - Se mesmo assim a tela não receber resposta, o aviso diz que o e-mail pode ter saído e pede
    para conferir a lista de e-mails do card antes de reenviar. A lista é recarregada.
  - Enquanto um e-mail é enviado, o resto do sistema não fica mais travado para os outros
    usuários.
- **Falha parcial no envio aparecia como sucesso:** se o e-mail saía para um destinatário e falhava
  para outro, a tela dizia "enviado". Agora avisa para quem falhou, e a atividade do card registra
  só quem recebeu.

### Banco de dados
- Nenhuma migration.

---

## [1.11.29] — 17/11/2026

### Alterado
- **Dashboard de Parcerias no padrão dos dashboards de SDR, Vendas e Serviços:** seções
  **Visão Geral**, **Evolução das Vendas** (linha dos últimos 6 meses, em vez da barra única de
  "Este mês"), **Pipeline por Etapa**, **Conversão** e **Atenção · Riscos**. Cada perfil continua
  vendo só os próprios números, e o vendedor da equipe continua sem comissão.
  - **Visão geral:** oportunidades novas e em negociação (com o valor), além das vendas, do
    valor vendido, do ticket médio e das comissões.
  - **Conversão:**
    - taxa de fechamento (ganhos ÷ ganhos + perdidos);
    - taxa de elegibilidade (validadas ÷ validadas + rejeitadas);
    - tempo médio até o ganho.
  - **Riscos:**
    - oportunidades que perdem a proteção do CNPJ em até 3 dias (a mesma conta dos alertas);
    - atividades vencidas;
    - só para a H&S: ganho a confirmar, elegibilidade em análise e convites sem ativação há
      23 dias ou mais.

    Clicar no card abre a lista, com o link para cada uma.

### Banco de dados
- Nenhuma migration.

---

## [1.11.28] — 16/11/2026

### Corrigido
- **Trava de CNPJ bloqueava o vendedor de reabrir o próprio card perdido (Vendas):** a reabertura
  era barrada por perdas antigas do mesmo CNPJ feitas pelo SDR do próprio card (ex.: tentativas
  de Prospecção só do SDR). Agora, ao reabrir, clonar ou vincular, não bloqueiam os cards cujos
  donos (vendedor e SDR) são todos da dupla do card de origem. O card de outro vendedor continua
  bloqueando, mesmo que tenha o mesmo SDR.

---

## [1.11.27] — 16/11/2026

### Corrigido
- **Vincular empresa com CNPJ travado ficava "Carregando..." para sempre (Vendas):** ao vincular
  na seção Cliente (Organização) do card um CNPJ que já está com outro vendedor ou com um parceiro, a
  janela da justificativa do admin/gerente não aparecia. A seção entrava em "Carregando..." e a
  janela só existia na outra tela da seção. Agora a janela abre e, com a justificativa, o vínculo
  segue e fica registrado no histórico do card. O vendedor continua vendo a mensagem
  "Fale com o gerente".

---

## [1.11.26] — 16/11/2026

### Adicionado
- **Parcerias — alertas (Entrega 4):** todo dia às 8h, sino e e-mail.
  - **Proteção do CNPJ:** 3 dias antes de uma oportunidade de parceiro perder a proteção por falta de atividade (o prazo da Consulta de CNPJ, hoje 10 dias) e no dia em que perde. Recebem o vendedor da oportunidade, o dono do parceiro (ou o hunter) e o Responsável H&S. Registrar atividade recomeça a contagem.
  - **Convite sem ativação:** quando uma empresa ou hunter convidado passa de 23 e de 30 dias sem aceitar os termos. Recebem o Responsável H&S (sem ele, os admins) e quem indicou. Só avisa: a situação continua "Convidado".
- **Configurações → Notificações → Parcerias:** um interruptor para cada alerta (desliga sino e e-mail). Começam ligados.

### Banco de dados
- Migration aditiva `2a3b4c5d6e7f` (down `1f2a3b4c5d6e`): colunas `parcerias_protecao` e `parcerias_convite` em `user_notification_settings`, ligadas para todos. Pode rodar antes do código.

---

## [1.11.25] — 13/11/2026

### Adicionado
- **Trava de CNPJ entre vendedores (Vendas):** o vendedor não cria card, não vincula empresa, não reabre nem clona card com um CNPJ que **outro vendedor** está trabalhando, pelas mesmas regras da Consulta de CNPJ: em negociação (atividade agendada ou movimento nos últimos 10 dias), compra há menos de 30 dias ou perda há menos de 90 dias. Não contam: o card do próprio vendedor (responsável ou SDR), os leads automáticos (RD Station, site, integrações), a importação de planilha e, no reabrir e no clonar, o card de origem. A mensagem diz com quem está e em qual card.
- **Liberação pela gestão com justificativa:** admin e gerente que caem na trava (parceiro ou outro vendedor) veem uma janela com a justificativa; ela fica registrada no histórico do card ("CNPJ liberado por ..."). Antes a gestão passava direto pela trava do parceiro, sem justificativa.
- **Configurações → Consulta de CNPJ** (só admin): dias de proteção da negociação, de compra recente e de perda recente, consultas por dia de parceiro e hunter, e liga/desliga da trava entre vendedores. 0 dias desliga a regra. O "Como funciona" da consulta passa a mostrar os números configurados.
- **Tela "Capacidade" do Guardi:** nova rota `GET /api/v1/agente/capacidades`, só para token de agente (login normal recebe 404). Devolve o papel da pessoa (`"Vendedor"`, `"Serviço"`, `"Gerente"`…) e as rotas da lista do agente que o login dela alcança. O HS.OS usa a resposta para mostrar o que o Guardi consegue fazer aqui.
  - Cada rota da lista do agente declara os papéis que a alcançam (`PAPEIS_AGENTE` em `backend/app/core/agente.py`). Um teste confere, papel a papel, que a tabela bate com as checagens das rotas.
  - **Pelo agente**, a tabela agora também é aplicada (403 fora do papel). Vendas fica com admin, gerente, vendedor e SDR (o visualizador só lê). Serviços fica com admin, gerente e serviço. Cliente, contato e busca geral o serviço só lê. Muda o que antes passava: o papel serviço não entra mais em Vendas pelo agente, como já não entra pela tela, e o visualizador não cria nota nem tarefa pelo agente.

### Alterado
- **API de cards:** quando a trava de CNPJ bloqueia, o 409 de `POST /cards`, `PUT /cards/{id}`, `/reopen` e `/clone` passa a trazer `detail` em objeto (`code: "cnpj_bloqueado"`, `message`, `pode_liberar`). Os 4 aceitam `cnpj_justificativa` (o clone, num corpo opcional).

### Banco de dados
- Migration aditiva `1f2a3b4c5d6e` (down `0e1f2a3b4c5d`): tabela `cnpj_rules_config`, já com os valores de hoje (10/30/90 dias, 20 consultas, trava ligada). Pode rodar antes do código.

---

## [1.11.24] — 13/11/2026

### Alterado
- **Parcerias — empresa e contato obrigatórios:** na Nova oportunidade, Razão social, Cidade, UF, Nome, Telefone e E-mail do contato passam a ser obrigatórios (só o Cargo é opcional), porque viram Cliente e Pessoa no cadastro geral. Na edição do card, esses campos não podem ser apagados; oportunidade antiga sem esses dados pede para completar antes de salvar. Na Indicação, o telefone do contato também passa a ser obrigatório. Vale na tela e na API.
- **Parcerias — formulários explicados:** placeholders dizendo o que escrever em cada campo (ex.: "Nome da pessoa com quem você fala na empresa"), rótulos mais claros ("Nome do contato", "Telefone do contato") e a Nova oportunidade separada em Empresa e Contato na empresa.
- **Parcerias — Qualificação só da gestão:** status de qualificação e data de onboarding passam a ser alterados só por admin e gerente (antes o parceiro, o hunter e o vendedor também mudavam). Quando a empresa veio por indicação, a Qualificação mostra o **Hunter responsável** (quem indicou), ao lado do Responsável H&S.
- **Consulta de CNPJ:** a frase do amarelo agora diz "Outra unidade desta empresa já está com a H&S ou com um parceiro".
- **Filtros dos boards de Parcerias:** a lista do filtro alarga até caber o nome inteiro; no Pipeline, "Todas" virou "Todos os status".

### Banco de dados
- Sem migration.

---

## [1.11.23] — 13/11/2026

### Alterado
- **Menu do parceiro e do hunter:** Dashboard, Boards (Parcerias), Consulta de CNPJ, Indicações, Comissões e Configurações, nessa ordem. "Boards (Parcerias)" abre a tela com os dois boards, como para a H&S: na Aquisição, o dono vê o próprio card e o hunter vê as empresas que indicou. O vendedor do parceiro continua indo direto ao Pipeline ("Oportunidades").
- **Filtros nos boards de Parcerias**, no padrão dos boards de Serviços (botão de funil, "Limpar filtros", guardados no navegador por board).
  - **Aquisição:** tipo (empresa/hunter), indicado por, responsável H&S, qualificação, etiqueta de atividade e data de cadastro. Parceiro e hunter veem só etiqueta e data.
  - **Pipeline:** parceiro, quem vendeu (empresa/hunter), rede do hunter (oportunidades das empresas que ele indicou), responsável H&S, vendedor da equipe, status (começa em Todas), elegibilidade, ganho a confirmar/confirmado, UF, etiqueta, criação e fechamento. O "Minhas / Das indicadas" do parceiro e do hunter foi para dentro do painel.
- **Consulta de CNPJ explica o resultado:** botão "Como funciona" no cabeçalho e "?" no resultado (também no cadastro da oportunidade) com as regras do Livre, Bloqueado e Para análise; o resultado mostra o motivo e uma linha com o porquê (ex.: a raiz com outra unidade em negociação).
- **Card do parceiro, aba Oportunidades:** as etapas do Pipeline numa faixa só, ocupando a largura toda, com o total no topo; etapas abertas em azul, Ganho em verde e Perdido em vermelho.

### Banco de dados
- Sem migration.

---

## [1.11.22] — 13/11/2026

### Adicionado
- **Comissões com os valores reais do Programa de Parceiros** (spec `2026-11-13-parcerias-comissoes-valores-reais-design.md`).
  - **Configurações → Comissões** ganhou **"Venda própria do hunter (%)"**, separada da venda própria da empresa, e **"Anuidade de referência (R$)"**, usada só na previsão das renovações.
  - **Quadro "Desconto × sua remuneração"** em Comissões, para a empresa e o hunter: quanto cada faixa de desconto paga por aparelho. Endpoint `GET /parcerias/comissoes/tabela-desconto`.
  - **Previsão das 2 renovações por aparelho** na seção Calibrações da oportunidade: data prevista (ganho + 12 e + 24 meses), valor previsto, selo "faltam X dias" (a partir de 60 dias) ou "vencida há X dias". Lançada a calibração, a linha mostra a data, o valor pago, a comissão e se está Pendente ou Paga.

### Alterado
- **Desconto da oportunidade de parceria só 0%, 2%, 4% ou 6%**, para todos que editam (inclusive a H&S). O preço do aparelho fica **travado no do catálogo** e o desconto por item saiu; só a quantidade muda.
- **Comissão de venda sobre o preço cheio:** a venda própria (empresa ou hunter) **cai meio ponto a cada ponto de desconto** (10% → 9/8/7% com 2/4/6%). A indicação (rede do hunter) e o bônus de ativação **não mudam com o desconto**. Comissões já geradas não são recalculadas.
- **Uma série por aparelho vendido:** a calibração de um nº de série novo é recusada quando todos os aparelhos da oportunidade já têm série.
- A API `GET /parcerias/oportunidades/{id}/calibracoes` passou a devolver `{aparelhos, sem_comissao}`.

### Banco de dados
- Migration **aditiva** `0e1f2a3b4c5d` (down `9d0e1f2a3b4c`): `partner_commission_config.hunter_own_sale_pct` e `annual_fee_reference`. Pode rodar antes do código. **Só no homo.**

---

## [1.11.21] — 13/11/2026

### Adicionado
- **Token de agente do HS.OS (Guardi):** o assistente de cada colaborador, que roda no HS.OS, passa a agir no HSGrowth como a própria pessoa, com a função dela. Vale para Vendas (vendedor) e Serviços.
  - Token JWT EdDSA de 5 minutos (`iss=hsos`, `aud=hsgrowth`), verificado com a chave pública do HS.OS na env **`HSOS_AGENTE_CHAVE_PUBLICA`**. Sem a env, o token é recusado e nada muda.
  - Só entra numa lista fechada de rotas (`backend/app/core/agente.py`); qualquer outra responde 403, inclusive leitura. Fora: excluir, reatribuir, reabrir, anexos, propostas, e-mail, usuários, admin.
  - **Vendas:** o agente só escreve em card em que a pessoa é vendedora ou SDR, inclusive campos, nota, tarefa e contato. Não muda responsável, SDR nem ganho/perda pelo `PUT`, não cria campo personalizado por nome e só altera cliente ou contato ligado a um card aberto da pessoa.
  - **Serviços:** o agente não move card pelo `PUT` (só pelo `/move`, dentro do mesmo quadro) nem o apaga ou clona.
  - Histórico do card, atividades de Serviços e auditoria trazem **"(via <bot>)"** no que veio pelo Guardi.
  - O card de Serviços passa a informar `external_source`/`external_id` (de onde ele veio, ex.: caixa do GestorHS).

### Corrigido
- **Busca de clientes por CPF/CNPJ** acha também os cadastrados com pontuação ao buscar só os dígitos.
- **Kanban de Serviços:** as rotas do card conferem que ele é do quadro da URL, e editar/remover produto ou serviço confere que o item é daquele card (antes respondiam por qualquer id).

### Alterado
- **Hunter e Parceiro nascem em Usuários:** a modal "Novo Usuário" ganhou os perfis **Hunter** e **Parceiro**. A lista de Usuários, com o filtro por perfil, mostra os dois.
  - **Hunter:** Pessoa (CPF) ou Empresa (CNPJ), Chave PIX opcional, convite por e-mail ou senha inicial.
  - **Parceiro:** escolhe a empresa do board de Aquisição (as bloqueadas não aparecem). Convite ou senha inicial, igual ao acesso criado no card.
  - **Bloquear/Desbloquear o hunter** foi para a edição do usuário, junto com a contagem de empresas indicadas.
- **Termos e Comissões viraram abas de Configurações.** "Termos" aparece para admin e gerente. "Comissões" aparece para admin e gerente, que editam, e para o Financeiro, que só lê. O botão "Config. comissões" da página de Comissões abre essa aba. Os endereços antigos redirecionam para as abas.
- **Abas de Configurações em duas linhas** quando há mais de 6, para os nomes não ficarem espremidos.
- **Seletor de Função da modal de usuário** abre por cima da modal, sem esticá-la.
- **Parcerias no padrão visual do CRM:**
  - **Comissões e Indicações:** cabeçalho e tabelas iguais aos de Clientes, com paginação de 10 em 10 e ações em botão de ícone ("Marcar pago", "Ver"). Os totais viraram cards de resumo, e as abas de Comissões têm o formato das abas de Configurações.
  - **Dashboard de Parcerias:** cabeçalho padrão na página própria, filtro de período igual ao do Dashboard geral (Este Mês, Mês Passado, Últimos 12 Meses, Personalizado), comissões em cards de resumo e listas paginadas de 10 em 10.
  - **Configurações → Termos:** sub-abas, campo de texto e botão no padrão do sistema.
  - **Consulta de CNPJ:** cabeçalho igual ao das outras páginas.
  - **Convite:** "Reenviar" e "Copiar link" viraram botões de ícone (Usuários e card do parceiro).
  - **Card do parceiro (Equipe e Acessos):** "Dar acesso" (chave) e "Desativar"/"Reativar" também viraram botões de ícone.
  - **Modal de usuário:** seletor de Função na mesma altura dos campos, Pessoa/Empresa do hunter no formato de abas e a caixinha "Usuário Ativo" clara no modo claro.
  - **Telas de login, senha e aceite dos termos:** mensagem de erro legível no modo claro e caixinha do "Li e aceito" no padrão.
  - **Calibrações da oportunidade:** erro ao lançar aparece em aviso, como no resto do sistema.
- **Calibrações por aparelho, com as recorrências:** a seção agrupa as calibrações por número de série e mostra quantas das 2 recorrências com comissão o aparelho já usou ("1 de 2 recorrências", "2 de 2 · limite atingido"). Cada calibração mostra a ordem (1ª, 2ª), a data, o valor, a comissão e a situação ("Pendente" ou "Paga em dd/mm/aaaa"). A API das calibrações passou a devolver `recorrencia`, `commission_status` e `commission_paid_at`.

### Removido
- **Página Parcerias → Hunters** e o item do menu. O cadastro de hunter agora é só do admin, pela tela Usuários.
- **Item "Termos" do menu de Parcerias** (agora é uma aba de Configurações).

### Documentação
- **`docs/programa-de-parceiros.md`:** guia do módulo de Parcerias, com perfis, regras, telas, mapa do código, migrations, pendências e a lista de specs e planos.

### Banco de dados
- Sem migration.

---

## [1.11.20] — 12/11/2026

### Adicionado
- **Dashboard de Parcerias:**
  - **Carteira do hunter:** empresas indicadas, vendas, valor, última venda, "parada há X dias" a partir de 30 dias, prazo de indicação, comissões "Pendente (a pagar)" e "Pago". Mostra também as vendas da carteira, mesmo sem vendas próprias.
  - **Visão da empresa:** vendas por vendedor, unidades indicadas e comissões.
  - **Visão do vendedor do parceiro:** só as próprias vendas, sem comissão.
  - **Visão da H&S:** filtros por período, hunter e empresa, ranking de empresas e de hunters, empresas paradas e totais de comissão. Os filtros também funcionam para o Financeiro. Com filtro de hunter ou empresa, as comissões mostradas são as recebidas pelos parceiros filtrados.
- **Onde fica:** admin e gerente em Dashboard → Parcerias; hunter, empresa, vendedor e Financeiro em Parcerias → Dashboard.

### Regras
- Valor vendido = base da comissão (produtos menos desconto, sem frete); só vendas com ganho confirmado. Locação não conta.
- "Parada há X dias" (a partir de 30, só empresa ativada) conta a última venda, a oportunidade criada e a última atividade nas oportunidades.
- Vendas sem vendedor da equipe aparecem como "Direto (empresa)".

### Banco de dados
- Sem migration.

---

## [1.11.19] — 11/11/2026

### Adicionado
- **Comissões do Programa de Parceiros:** geradas quando o Financeiro confirma o ganho da oportunidade.
  - **Venda própria (Y%):** para a empresa parceira e para o hunter dono da venda.
  - **Indicação (X%):** para quem indicou, por um prazo que conta da 1ª venda confirmada da empresa indicada.
  - **Bônus fixo** na 1ª venda da empresa indicada.
  - **Calibração (Z%):** lançada à mão pelo Financeiro, até 2 por aparelho.
- **Tela Comissões:** "Minhas comissões" para empresa e hunter; "A pagar" por beneficiário, com PIX, marcar como pago e exportar CSV; e a lista de todos os lançamentos.
- **Configuração** dos percentuais em Parcerias → Comissões.

### Regras
- Base de cálculo = produtos menos desconto, sem frete.
- Só venda gera comissão (locação não).
- Troca de indicador vale dali pra frente.
- Ganho desfeito antes do pagamento cancela os lançamentos pendentes da oportunidade, calibração inclusive; lançamento pago nunca é desfeito. Reconfirmado o ganho, a calibração cancelada não volta sozinha.
- Se a 1ª venda for desfeita, a âncora passa para a venda confirmada mais antiga que restar (entre as que têm lançamento) e o bônus vai para o indicador dela, se não estiver bloqueado nem excluído.
- Filtros de período (De/até) e o pagamento por período usam o dia de São Paulo.

### Alterado
- Com o ganho confirmado, produtos, desconto e modalidade ficam travados (desfaça o ganho para alterar).
- Não se confirma ganho de parceiro bloqueado ou excluído, nem se lança calibração para ele.
- Confirmar o ganho duas vezes agora dá aviso.

### Banco
- Migration `9d0e1f2a3b4c` (aditiva; pode ser aplicada antes do código). Cria a configuração de comissões zerada, com prazo de 24 meses.

### Configuração
- Preencher os percentuais em Parcerias → Comissões → Configuração. Enquanto estiverem zerados, nenhum lançamento é gerado.
- Vendas confirmadas antes desta versão não contam como 1ª venda; o prazo e o bônus só começam a contar depois que a H&S preencher os percentuais (X% de indicação ou o bônus).
- Percentuais e bônus aceitam no máximo 2 casas decimais.

---

## [1.11.18] — 11/11/2026

### Adicionado
- **Parcerias — Hunter:** novo perfil de hunter (pessoa ou empresa), cadastrado só pela H&S, com tela própria em Hunters.
- **Indicação de empresas:** hunters e empresas parceiras (unidades) indicam empresas, em um nível só. O convite sai automaticamente e CNPJ repetido é recusado.
- **Termos do Programa de Parceiros:** o aceite registra data, hora, quem aceitou, IP e versão, ativa a empresa na hora e avisa a gestão.
- **Tela Termos:** a gestão publica novas versões dos termos.
- **Bloquear/desbloquear parceiro:** derruba e devolve os acessos do parceiro e da equipe dele.
- **Cadastro:** chave PIX, CPF e "Indicado por".
- **Indicadores:** quem indicou acompanha a empresa indicada só para leitura; as atividades e os arquivos das oportunidades dela ficam só com ela.
- **Hunter:** entra direto nas Oportunidades (filtro Minhas / Das indicadas / Todas), com Indicações no menu ao lado.

### Alterado
- **Aquisição de Parceiros:** passa a ter 4 situações (Potencial, Convidado, Ativado, Bloqueado), sem arrastar cards.
- **Só venda:** parceiros trabalham apenas com venda (a locação some para eles).
- **Nova oportunidade:** a gestão agora grava a modalidade ao criar.
- **CNPJ repetido:** também é recusado quando a H&S cadastra ou edita um parceiro; só admin e gerente trocam o CNPJ.
- **Parceiro bloqueado:** não ganha acesso, convite nem reativação de login até ser desbloqueado.
- **Pendências:** termos a aceitar ou senha a trocar levam direto para a tela certa, já a partir do login.

### Segurança
- O IP do aceite e do login vem só do último valor do `X-Forwarded-For` (o que o proxy confiável acrescenta); sem ele, o IP da conexão. `X-Real-IP` e os valores anteriores (forjáveis) não contam.
- A empresa indicada não vê quem a indicou (nem no card, nem no histórico).
- PIX e CPF só aparecem para admin, gerente, Financeiro e o dono do card.
- A tela de Usuários e os cadastros de admin recusam login de hunter.

### Banco
- Migration `8c9d0e1f2a3b`, aplicada só no homo. **Não é só aditiva:** reescreve `partners.stage`. Aplicar junto com o deploy do código (código primeiro, migration logo depois) — a versão anterior não conhece as situações novas. Converte as etapas antigas de Aquisição: Ativação/Ativado viram Ativado, Perdido vira Bloqueado e as demais viram Convidado (se o dono já tem login) ou Potencial. Parceiros já existentes terão de aceitar os termos no próximo login.

### Configuração
- Publicar os termos (Empresa e Hunter) em Parcerias → Termos antes de liberar parceiros. Sem termos publicados ninguém é barrado, mas empresas e hunters convidados ficam em Convidado até existirem termos para aceitar — publique os termos antes de convidar.

---

## [1.11.17] — 09/11/2026

### Adicionado
- **Parcerias — vendedor do parceiro:** novo perfil de acesso para os vendedores da equipe do parceiro, que veem só as próprias oportunidades.
- **Parcerias — logins da equipe:** o dono do parceiro cadastra e dá acesso aos vendedores da própria equipe.
- **Convite por e-mail:** o login novo pode ser criado por convite. A pessoa recebe um e-mail com o link para definir a senha; quem cadastra também pode usar "Copiar link" e enviar por outro meio. O convite pode ser reenviado.
- **Senha inicial com troca obrigatória:** o login também pode ser criado com uma senha inicial; no primeiro acesso a pessoa é obrigada a trocá-la.
- **Esqueci minha senha:** novo link na tela de login para pedir a redefinição por e-mail.
- **Definir senha:** nova tela aberta pelo link do e-mail, usada no convite e na redefinição.
- **Validade do convite:** Usuários, Acessos ao CRM e Equipe do parceiro mostram "Convite pendente — expira em dd/mm".
- **API:** novo `PUT /users/me` para o próprio usuário salvar o perfil (nome, telefone, foto e assinatura).

### Corrigido
- **Configurações — trocar senha:** a troca de senha funciona para todos os perfis.
- **Configurações — perfil:** parceiro e Financeiro conseguem salvar o próprio perfil.
- **Login:** o e-mail não diferencia mais maiúsculas de minúsculas.
- **Esqueci minha senha:** agora realmente envia o e-mail.
- **Login Microsoft:** os erros passam a aparecer na tela.
- **Nomes curtos:** login com nome de 1 ou 2 letras (ex.: "Zé") não quebra mais a tela.

### Segurança
- Trocar ou redefinir a senha derruba as sessões antigas.
- A redefinição de senha pelo admin passa a obrigar a troca no próximo acesso e encerra as sessões da pessoa.
- Senha mínima passa de 6 para 8 caracteres na troca de senha e na redefinição.
- Enquanto a troca obrigatória estiver pendente, só respondem login, sessão, perfil e a própria troca.
- Login de parceiro (dono ou vendedor) não aceita e-mail da Health & Safety (@healthsafetytech.com).
- "Esqueci minha senha" tem limite de 3 pedidos por hora e responde igual exista ou não o e-mail cadastrado.

### Banco
- Migration `7b8c9d0e1f2a` (aditiva), aplicada só no homo: Parcerias vai somente para o homo por enquanto.

### Configuração
- `EMAIL_PROVIDER=resend`
- `RESEND_API_KEY`
- `EMAIL_FROM` (padrão `HSGrowth CRM <nao-responda@crm.healthsafetytech.com>`; o domínio crm.healthsafetytech.com precisa estar verificado no Resend)
- `FRONTEND_URL`: vai dentro dos links dos e-mails; no homo = `https://homo-hsgrowth.healthsafetytech.com`

---

## [1.11.16] — 09/11/2026

### Alterado
- **Parcerias — Consulta de CNPJ:** a consulta e o histórico ficam juntos no mesmo quadro. O histórico mostra 10 consultas por página, e a paginação aparece sempre, mesmo com uma página só.

---

## [1.11.15] — 05/11/2026

### Adicionado
- **Clientes, Pessoas, Produtos (inclusive a aba de equipamentos de Serviço) e Serviços — botão "Ver" (olhinho):** abre o cadastro só para consulta, com os campos travados e sem Salvar. Quem pode editar tem o botão "Editar" ali mesmo. Visualizadores também passam a ver o cadastro completo (antes não tinham ação nenhuma na lista).

### Corrigido
- **Parcerias — Cliente ligado:** a razão social digitada pelo parceiro vai para o campo "Empresa" do Cliente (antes ia para "Nome Fantasia"). O histórico de alterações passa a chamar os campos de "Empresa" e "Nome fantasia", como na tela.
- **Clientes — busca da tela:** acha o cliente pelo CPF/CNPJ digitado com ou sem pontuação (antes só achava se digitado igual ao gravado).
- **Clientes — editar:** o CPF/CNPJ já abre com a máscara.

---

## [1.11.14] — 05/11/2026

### Alterado
- **CNPJ com letras em todo o CRM:** desde jul/2026 a Receita emite CNPJ com letras nas 12 primeiras posições. Clientes (cadastro, conferência de duplicado, busca e consulta na Receita), card de Vendas e de Serviço, busca dos boards e a busca geral (Ctrl+K), importação de cards e PDF da proposta passam a aceitar e mostrar o CNPJ com letras. Antes as letras eram apagadas ao digitar ou salvar o cliente.

### Corrigido
- **Parcerias — e-mail:** os e-mails de Parcerias (contato da oportunidade, equipe e acessos do parceiro) seguem a mesma regra do cadastro de Pessoas. Antes, um e-mail de domínio reservado (ex.: ".test", ".local") passava na oportunidade e, copiado para a Pessoa ligada, travava a abertura dela e as listas de Pessoas em que ela aparecia.

---

## [1.11.13] — 05/11/2026

### Adicionado
- **Pipeline de Parceiros — Cliente e Pessoa do CRM:** a empresa e o contato da oportunidade passam a ser o mesmo Cliente e a mesma Pessoa de Vendas. O sistema acha o Cliente pelo CNPJ (ou cria, como Lead) e a Pessoa dentro dele pelo e-mail ou nome (ou cria). O que a equipe do parceiro preencher atualiza o cadastro; campo vazio não apaga. O parceiro não vê a base da H&S; a H&S vê "Cliente no CRM" e "Pessoa no CRM" no card, com atalho para o cadastro.
- **Clientes e Pessoas — histórico de alterações:** cada cadastro mostra o que mudou, quem mudou e quando, com a marca "via Parceria" quando veio da oportunidade de parceiro. O histórico passa a guardar todos os campos do cadastro.

### Banco
- Migration `6a7b8c9d0e1f`: `client_id` e `person_id` em `partner_opportunities`. As oportunidades existentes se ligam na próxima vez que forem salvas.

---

## [1.11.12] — 04/11/2026

### Corrigido
- **Aquisição de Parceiros — Salvar:** cada Salvar do detalhe do parceiro manda só o que mudou. Antes, um dado antigo fora da regra (ex.: telefone curto, cadastrado antes da validação) travava o Salvar da Qualificação com erro de outro campo.

### Alterado
- **Pipeline de Parceiros — seção Elegibilidade:** abre sozinha para admin, gerente e Financeiro quando há decisão pendente (elegibilidade em análise ou ganho a confirmar).

---

## [1.11.11] — 04/11/2026

### Adicionado
- **Aquisição de Parceiros — aba "Contrato":** no detalhe do parceiro, data do contrato e o contrato assinado anexado (o arquivo também fica no histórico). Os dois são exigidos para passar de Formalização para Onboarding.
- **Pipeline de Parceiros — confirmação do ganho:** o Ganho marcado pelo parceiro fica "a confirmar" até admin, gerente ou Financeiro confirmar. Negado (com motivo), o card volta para Aguardando Pedido. O card do board mostra "Ganho a confirmar" ou "Ganho confirmado".

### Alterado
- **Pipeline de Parceiros — elegibilidade:** não trava mais a saída de Novo Lead. A oportunidade anda livre e a H&S valida ou rejeita a elegibilidade em qualquer etapa, até depois do Ganho.

### Banco
- Migration `5f6a7b8c9d0e`: `contract_date` e `contract_activity_id` em `partners`; `won_confirmed_at` e `won_confirmed_by_id` em `partner_opportunities`.

---

## [1.11.10] — 04/11/2026

### Corrigido
- **Notificações:** só o admin cria notificação na mão (antes qualquer login, inclusive o de parceiro, mandava aviso com link para qualquer pessoa).
- **Parcerias — histórico:** o parceiro vê que a gestão liberou o CNPJ vermelho, mas não lê a justificativa interna.
- **Parcerias — mover:**
  - a gestão consegue voltar um parceiro de Ativado para Ativação (antes ele se ativava de novo na hora);
  - reordenar um card dentro de Perdido não apaga mais o motivo da perda.
- **Parcerias — valores:** frete, preço, desconto e quantidade gigantes dão mensagem clara em vez de erro no servidor.
- **Parcerias — produtos:** a opção "Liberado para parceiros" aparecia duas vezes no cadastro de Produtos.
- **Produtos:** mandar "ativo" ou "liberado para parceiros" vazio não dá mais erro no servidor.

### Alterado
- **Pipeline de Parceiros:**
  - oportunidade ganha ou perdida: produtos, desconto geral e frete só a gestão altera;
  - parceiro em Perdido não registra oportunidade nova (reabrir o parceiro antes);
  - o parceiro não edita nem conclui atividade lançada pela H&S.
- **Vendas:** a faixa e o bloqueio de CNPJ do parceiro valem só enquanto a oportunidade dele está em negociação (ganha ou perdida não segura mais o vendedor).
- **Consulta de CNPJ e cadastros de Parcerias:** aceitam o CNPJ com letras que a Receita emite desde julho de 2026.

---

## [1.11.9] — 03/11/2026

### Adicionado
- **Pipeline de Parceiros — seção Produtos:** no detalhe da oportunidade, os produtos ficam numa seção da coluna da esquerda, igual à de Serviços do card de Serviço:
  - cada linha tem quantidade, preço (vem do cadastro e pode ser mudado), desconto em R$ ou % e o total da linha;
  - no rodapé, subtotal, total dos produtos, desconto geral (R$ ou %), frete e o valor do negócio;
  - o valor do card no board, o total da coluna e o quadro "Valor do negócio" usam essa conta.
- **Produtos — "Liberado para parceiros":** nova opção no cadastro de Produtos. Só os produtos marcados entram nas oportunidades dos parceiros; o Phoebus já vem marcado.

### Alterado
- A aba "Produtos" da direita, no detalhe da oportunidade, saiu (os produtos foram para a seção nova).

### Banco
- Migration `4e5f6a7b8c9d`: `products.partner_enabled`, `partner_opportunity_products.discount` e `global_discount`, `global_discount_type` e `shipping` em `partner_opportunities`.

---

## [1.11.8] — 03/11/2026

### Alterado
- **Aquisição de Parceiros:** o selo de oportunidades no card do parceiro conta só as abertas ("1 oportunidade aberta"); as que estão em Ganho ou Perdido ficam de fora.

---

## [1.11.7] — 03/11/2026

### Alterado
- **Boards de Parcerias (Aquisição e Pipeline):**
  - os cards seguem o desenho dos boards de Vendas e Serviço: bolinha de atividade no canto, com o selo "Atrasada", "Para Hoje", "Futura" ou "Sem Atividade";
  - todos os cards ficam com a mesma altura;
  - o card do parceiro mostra o contato, o segmento e a região, a qualificação, quantas oportunidades ele tem e o avatar do Responsável H&S;
  - o card da oportunidade mostra a empresa, o parceiro (para o parceiro, o CNPJ), a elegibilidade, a previsão de fechamento (em vermelho quando passou), o valor e o avatar do vendedor do parceiro.
- **Detalhe do parceiro e da oportunidade:** as seções da esquerda abrem todas fechadas.

---

## [1.11.6] — 03/11/2026

### Alterado
- **Consulta de CNPJ:**
  - a página ganha 4 cards de KPI no topo, nos mesmos cartões do Dashboard: consultas de hoje (para o parceiro, "de 20 permitidas"), consultas dos últimos 30 dias, percentual de livres e bloqueadas, com as que foram para análise. Admin e gerente veem os números de todos; os demais perfis, só os próprios;
  - o histórico usa a paginação padrão do sistema;
  - os 4 filtros ficam com a mesma altura e largura;
  - o resultado "Livre" não aparece mais repetido ("Livre · Livre"), nem no histórico nem no selo da oportunidade.

---

## [1.11.5] — 03/11/2026

### Adicionado
- **Consulta de CNPJ (semáforo) do Programa de Parceiros:** antes de registrar uma oportunidade, o parceiro consulta o CNPJ e recebe uma cor.
  - 🔴 **Em negociação:** card de Vendas ou oportunidade de parceiro aberta e protegida. A proteção cai quando a atividade em aberto fica atrasada há mais de 10 dias e nada aconteceu no card nesse tempo; atividade agendada para o futuro mantém a proteção.
  - 🔴 **Compra recente:** ganho há menos de 30 dias.
  - 🔴 **Perdida há pouco:** perdido há menos de 90 dias, com a data em que libera.
  - 🟡 **Outra unidade:** outra filial da mesma empresa, com os 8 primeiros dígitos do CNPJ iguais, em negociação; entra para análise.
  - 🟢 **Livre.**
  - O parceiro vê só a cor e a frase. Vendedor, SDR, admin e gerente veem onde a empresa está.
  - No cadastro da oportunidade, o CNPJ é o primeiro passo. O vermelho bloqueia; admin e gerente cadastram mesmo assim com justificativa, que fica no histórico. Serviço não entra na conta, e oportunidade Rejeitada não protege.
- **Página "Consulta de CNPJ"** no menu, para parceiro, vendedor, SDR, admin e gerente. O parceiro tem limite de 20 consultas por dia. Admin e gerente veem o histórico de quem consultou, com filtros por pessoa, parceiro e período.
- **Vendas:**
  - o card cujo CNPJ está com um parceiro mostra uma faixa amarela ("CNPJ registrado pelo parceiro X em DD/MM");
  - criar, vincular cliente, clonar ou reabrir um card com esse CNPJ é bloqueado para vendedor e SDR ("fale com o gerente");
  - admin e gerente passam, e o card registra a liberação;
  - leads do site e do RD Station e importação de planilha não são bloqueados.

### Alterado
- **Vendedor acompanha os parceiros dos quais é Responsável H&S:** o Responsável H&S é o vendedor da H&S que treina o parceiro e faz o onboarding. Esse vendedor passa a entrar em Boards (Parcerias) e vê só os parceiros dos quais é o responsável e as oportunidades desses parceiros; os outros respondem 404. No card ele preenche os dados, a qualificação e a data de onboarding, cadastra a Equipe, move as etapas e registra atividades, anotações e arquivos, como o parceiro. Não cadastra parceiro, não troca o Responsável H&S, não marca Perdido, não cria Acessos ao CRM e não valida elegibilidade: isso continua com admin, gerente e Financeiro. SDR, serviço e visualizador seguem sem acesso.
- **Responsável H&S opcional:** o campo ganha a opção "Nenhum", para o parceiro que não precisa de treinamento; nesse caso nenhum vendedor vê o card, só a gestão e o Financeiro. A lista mostra só admin, gerente e vendedor ativos, e o backend recusa outros perfis. O campo deixa de ser exigido para sair de Potencial Parceiro; o contato principal continua obrigatório.

### Banco
- Migration `3d4e5f6a7b8c` (depois de `2c3d4e5f6a7b`): tabela `cnpj_consultas` e as colunas `cnpj_resultado`, `cnpj_motivo`, `cnpj_liberado_por_id` e `cnpj_justificativa` em `partner_opportunities`. Rodar no homo depois de subir o backend.

---

## [1.11.4] — 30/10/2026

### Alterado
- **Atividades de Parcerias iguais às do card de Serviço:** o detalhe do parceiro e o da oportunidade usam os próprios componentes de Serviço, com as abas **Atividade** (Adicionar Atividade com tipo, data, hora, duração e prioridade; **Foco** com concluir, resultado, editar, reagendar e remover; **Histórico** com filtros e busca), **Anotações** (com imagem colada por Ctrl+V) e **Arquivos** (até 10MB). As mudanças de etapa, cadastro, elegibilidade e ativação aparecem no Histórico como Alterações. Em Parcerias não há botão de ligar pelo API4Com. Para isso, os componentes de Serviço passaram a receber as operações de fora; Serviço segue igual.

### Corrigido
- **Formulários de Parcerias aceitavam qualquer coisa:** CNPJ e telefone ganham máscara e só aceitam números, o telefone pede DDD (10 ou 11 números), o e-mail precisa ter formato válido, a UF tem 2 letras e todos os campos têm limite de caracteres (o contexto da indicação, 2000). Vale no cadastro e no detalhe do parceiro e da oportunidade, na Equipe e nos Acessos. O backend confere o mesmo e guarda telefone e CNPJ só com números.

### Banco
- Migration `2c3d4e5f6a7b` (depois de `1b2c3d4e5f6a`): `partner_activities` ganha as colunas da atividade de Serviço (categoria, título, prioridade, concluída e dados do anexo), `due_at` vira `due_date` e a coluna `type` sai, com os registros convertidos. Rodar logo depois de subir o backend. Os anexos ficam em `/app/uploads/parcerias`.

---

## [1.11.3] — 30/10/2026

### Alterado
- **Cores de Parcerias:** sai o roxo. O "Visualizar" e o título dos boards, a busca, as abas do detalhe e as colunas do kanban ficam em azul (Ativado/Ganho seguem verdes e Perdido vermelho). Os botões de adicionar (Novo Parceiro, Nova Oportunidade e Adicionar card) ficam verdes.

---

## [1.11.2] — 30/10/2026

### Alterado
- **Parcerias com a cara dos boards de Vendas e de Serviços:** o menu passa a se chamar **Boards (Parcerias)**, e a página inicial lista os dois boards (Aquisição de Parceiros e Pipeline de Parceiros) no mesmo cartão colorido da página Boards (Serviços), com contagem de listas e cards. Os kanbans ganham o cabeçalho dos boards de Serviço (voltar, ícone, busca e botão roxo de novo card), as colunas coloridas com contador, os cards com selos, o "Adicionar card" na primeira coluna, o valor total no pé das colunas do Pipeline e o arrastar do fundo para rolar o quadro. O arrastar de cards entre colunas continua. O detalhe do parceiro e o da oportunidade seguem o card de Serviço: trilha de etapas no topo, botões Perdido/Ganho (ou o selo e o Reabrir), seções recolhíveis à esquerda e abas à direita (Atividades e Oportunidades no parceiro; Atividades e Produtos na oportunidade).
- **Etapas do parceiro:** o botão Perdido só aparece para admin e gerente, e Ativado não se escolhe na mão, nem na trilha nem arrastando o card, porque o parceiro vai para Ativado sozinho. Antes, o parceiro escolhia Perdido, preenchia o motivo e só então recebia a recusa do backend.

---

## [1.11.1] — 30/10/2026

### Segurança
- **Usuário comum conseguia virar admin:** o `PUT /api/v1/users/{id}` só conferia se a pessoa estava editando a si mesma, e gravava qualquer campo enviado. Assim, qualquer usuário logado (vendedor, SDR, serviço, visualizador) podia mandar o próprio `role_id` de admin ou mudar o próprio status. Agora só o admin altera o perfil (`role_id`) e o status (`is_active`) de um usuário; para os demais, a rota responde 403 se esses campos mudarem. Mandar o mesmo valor atual continua aceito, e a edição do próprio perfil em Configurações segue igual.

---

## [1.11.0] — 30/10/2026

Marco de versão: chega a seção **Parcerias** (Programa de Parceiros), Entrega 1.

### Adicionado
- **Seção Parcerias, com dois boards separados de Vendas e de Serviço:**
  - **Aquisição de Parceiros** (Potencial Parceiro → Qualificação → Proposta → Formalização → Onboarding → Ativação → Ativado, e Perdido): um card por parceiro, com a Equipe (vendedores do parceiro) e os acessos ao CRM, que a H&S cria no card. O parceiro vai para Ativado sozinho na primeira evidência de uso do canal: oportunidade validada, proposta ou venda. Para sair de Potencial é preciso contato principal e Responsável H&S; para passar da Qualificação, estar Aderente ou Parcialmente aderente; para Ativação, a data de onboarding. Perdido só admin ou gerente, com motivo.
  - **Pipeline de Parceiros** (Novo Lead → Oportunidade → Proposta → Negociação → Aguardando Pedido → Ganho/Perdido): título, tipo de negócio, setor, tipo de relacionamento, CNPJ, empresa e contexto da indicação são obrigatórios. Só sai de Novo Lead com a elegibilidade Validada; pede a data esperada de fechamento a partir de Negociação, venda ou locação no Ganho e motivo no Perdido. Produtos do catálogo, atividades e histórico em cada card. Só admin ou gerente reabrem oportunidade ganha ou perdida.
  - As etapas são fixas no código, e pular etapa não fura a trava: para estar numa etapa, o card cumpre as exigências de todas as anteriores.
- **Perfis Parceiro e Financeiro:** o parceiro vê só o próprio card e as oportunidades do próprio canal, e é ele quem dá sequência ao processo. O Financeiro acompanha tudo em Parcerias e valida ou rejeita a elegibilidade (rejeitar pede justificativa). O Financeiro se cadastra pela tela de Usuários; o login de parceiro nasce no card do parceiro, e a tela de Usuários recusa criar um.

### Segurança
- **Tranca geral para Parceiro e Financeiro:** no backend, esses perfis só alcançam Parcerias, login, o próprio perfil e as próprias notificações. Qualquer outra rota responde 403, inclusive as que forem criadas depois. Um parceiro nunca recebe dado de outro parceiro: o filtro é feito no backend, e card de outro parceiro responde como inexistente. Na tela, esses perfis só veem Parcerias e Configurações.

### Banco
- Migration `1b2c3d4e5f6a`: tabelas `partners`, `partner_team_members`, `partner_opportunities`, `partner_opportunity_products`, `partner_activities`, coluna `users.partner_id` e roles `partner`/`finance`. Só acrescenta; rodar antes de subir o backend.

---

## [1.10.23] — 29/10/2026

### Corrigido
- **Cancelar reunião criada por outra pessoa dava "The specified object was not found in the store":** o evento do Outlook mora no calendário de quem enviou o convite, mas cancelar e remarcar usavam a conta de quem clicou — e na agenda dessa pessoa o evento não existe. Agora cancelar e remarcar usam a conta de quem enviou o convite (`invite_organizer_id`; em reunião antiga, quem criou ou o responsável), a mesma regra do lembrete por e-mail. Evento que já tinha sido apagado direto pelo Outlook conta como apagado e o cancelamento segue.
- **Excluir reunião deixava o convite na agenda do cliente e a sala do Daily aberta:** excluir só apagava o registro no CRM. Agora, com convite enviado, excluir cancela o convite e apaga a sala antes — se o Outlook recusar, nada é excluído.
- **Reunião marcada pelo site (1.10.22) não guardava o vendedor como quem convidou:** lembrete e cancelamento cairiam no usuário de integração, que não tem Microsoft. Agora fica gravado o vendedor, e o usuário de integração nunca é tratado como organizador.
- **Nome da empresa nos e-mails:** convite, lembrete, aviso de cancelamento e a tela de entrada do cliente diziam "Health & Safety Tech"; agora "Health & Safety".

### Adicionado
- **Aviso de cancelamento aos convidados:** quem recebeu o convite e os lembretes (8h do dia e 1 hora antes) agora recebe um e-mail quando a reunião é cancelada ou excluída. É o cancelamento do próprio Outlook (ação `cancel` do Graph) com o nosso texto — título, data e hora da reunião e a assinatura — então é um e-mail só, que também tira a reunião da agenda do convidado. Sai da conta de quem enviou o convite; se essa pessoa não tem conta Microsoft conectada, cancela como aplicativo direto na caixa dela. O histórico do card registra "Reunião … cancelada/excluída — aviso de cancelamento enviado para …".

### Segurança
- **Cancelar reunião agora confere quem pode:** a rota `cancel-teams` não verificava o vínculo com o negócio — quem segurava, por acaso, era o Outlook recusando o evento alheio. Agora vale a mesma regra das outras ações da reunião (RN-037): admin e gerente, o responsável pela reunião, o vendedor ou o SDR do card.

---

## [1.10.22] — 28/10/2026

### Adicionado
- **Agendamento de reunião pelo MarketingHS (API de integração):** três rotas para a landing marcar reunião com um vendedor livre, todas restritas a usuário de integração (`is_integracao`, token do `client-credentials`). `GET /integration/vendedores` lista os vendedores; `GET /integration/agenda` devolve o livre/ocupado deles (só os blocos ocupados, sem assunto nem local, em UTC, até 15 dias); e `POST /card-tasks/{id}/daily-room` chamado por integração cria o convite **na agenda do vendedor da tarefa**, que vira o organizador, com o horário de fim pela duração da tarefa. Antes a integração caía sempre no 400 "Conecte sua conta Microsoft". Usa token de aplicativo da Microsoft, que só alcança as caixas do grupo de vendedores liberado no Exchange (RBAC para aplicativos). Usuário humano continua igual.

---

## [1.10.21] — 27/10/2026

### Corrigido
- **Anotação de lead do site com "\n" no texto:** a mensagem do formulário chega do RD Station em HTML, com `<br />` seguido de um `\n` escrito por extenso — na tela aparecia o "\n" no meio do texto. Agora a anotação da integração é gravada como texto limpo: quebras de linha de verdade, sem tags, e link como "texto (endereço)".

### Segurança
- **Anotações e histórico agora limpam HTML antes de mostrar (DOMPurify).** O histórico do card exibia o HTML das anotações sem nenhuma limpeza, e parte das telas usava uma limpeza por regex fácil de contornar. Como as anotações dos leads vêm do formulário público do site, alguém poderia mandar um código que rodaria no navegador de quem abrisse o card, com o login dessa pessoa. Verificado em 27/10: nenhuma anotação com código malicioso no banco. Efeito colateral: anotações coladas com página incorporada (iframe) ou estilo próprio passam a mostrar só o conteúdo.

---

## [1.10.20] — 26/10/2026

### Adicionado
- **Vendas — lembrete de reunião por e-mail aos convidados:** além do convite, os participantes (clientes e colegas) recebem dois lembretes, saindo da conta Outlook de quem enviou o convite:
  - **às 8h do dia da reunião** ("Lembrete: … — hoje às 14:00"), para reuniões a partir das 9h;
  - **1 hora antes** ("Começa em 1 hora: … — às 14:00"), exceto quando a reunião foi criada a menos de 1 hora do início.
  - Vale para reuniões pelo **Daily e pelo Teams** criadas no CRM, com o link certo de cada uma. Não sai para reunião cancelada ou concluída; **remarcou, os lembretes passam a valer para o novo horário**. Cada envio (ou falha, como conta Microsoft desconectada) fica no **histórico do card**.

### Deploy
- **1 migration nova** (`0a1b2c3d4e5f`, 3 colunas em `card_tasks`).

---

## [1.10.19] — 23/10/2026

### Alterado
- **Reunião reconecta sozinha:** quando a conexão de alguém com o Daily cai e não volta em 15 segundos, a tela sai e entra de novo na sala automaticamente (até 2 tentativas; depois aparece o botão "Recarregar"). Uma faixa acima do vídeo avisa "Sua conexão caiu", "Reconectando…" e "Conexão restabelecida", com o botão "Reconectar agora". O cliente volta para a sala de espera e o anfitrião libera de novo. Motivo: em 22/10 a conexão de recebimento de um participante caiu no meio de uma apresentação; o Daily tentou reconectar uma vez e desistiu, e para ele a tela ficou travada até apertar F5 — o cliente não sabe disso. Análise das 27 reuniões desde 30/09: foi o único caso confirmado.

---

## [1.10.18] — 21/10/2026

### Adicionado
- **Gclid Google no card:** campo novo no Rastreamento de Origem com o ID do clique do Google Ads (`gclid`), pedido pelo time de leads. Chega pela integração de criação de card junto com os UTMs (campo `gclid` no payload), aparece no Resumo (somente leitura), sai no webhook das automações (`card.gclid`) e entra nos Relatórios personalizados. Migration `f0a1b2c3d4e5`.

### Corrigido
- **Automação desligando sozinha por falhas antigas:** o limite de 5 falhas para auto-desligar passa a valer só para falhas seguidas — cada execução com sucesso zera o contador, e reativar a automação também. Antes ele nunca zerava: o "Webhook - Reunião agendada" juntou 5 falhas de março a agosto (as duas últimas por certificado vencido no destino) e ficou desligado de 17/08 a 21/10, sem enviar os cards que chegaram em Reunião Agendada nesse período.

---

## [1.10.17] — 20/10/2026

### Alterado
- **Parados da dashboard abrem a lista:** clicar em "Parados +3 dias" (SDR) ou "Negócios Parados (7d)" (Vendedor) mostra os cards, com board, lista, vendedor, SDR e há quantos dias estão parados; cada linha abre o card. Antes era só o número — em 16/10 foi preciso consultar o banco para achar o card parado de uma SDR, que estava em Aquisição e não em Prospecção.
- **Mesma regra do board:** o número passou a tirar os cards com tarefa agendada para hoje ou depois, como o filtro "Parado 3d+" do board já fazia desde a v1.10.5. Por isso ele pode diminuir.
- **Estados das reuniões:** "gravada" passa a ser só reunião com vídeo. Entram "cliente não entrou" (reunião do CRM encerrada sem o cliente; o motivo sugere marcar no-show), "conversa curta" (transcrição abaixo do mínimo da régua, com o motivo) e "transcrita" (conversa transcrita sem vídeo e sem avaliação). Antes, toda reunião aberta no CRM aparecia como gravada, porque a transcrição começa sozinha.

### Corrigido
- **Login:** senha errada mostra "Email ou senha incorretos" em vez de "Request failed with status code 401", e o sistema não tenta mais renovar uma sessão antiga quando o erro vem do próprio login.

---

## [1.10.16] — 15/10/2026

### Corrigido
- **Gravação de reunião grande não se perde mais no meio do caminho:** a gravação de uma reunião de 30 minutos (951 MB) falhou aos 76% porque o Daily fechou a conexão. O sistema desistia na primeira queda. Agora, se a conexão cair, ele tenta de novo (até 4 vezes, com link novo do Daily a cada uma) continuando do ponto onde parou, e o envio segue no mesmo arquivo. A gravação continua passando em pedaços pela memória, sem ocupar disco do servidor.

---

## [1.10.15] — 15/10/2026

### Adicionado
- **Novo lead do site em destaque:** o lead que chega pelo site sai como "Novo lead do site: <nome>", verde e com ícone próprio no sino — antes vinha com o mesmo título genérico de "Card atribuído" e era lido em 0–22% das vezes.
- **Resumo da manhã:** às 8h, de segunda a sexta, um aviso com o dia de cada um ("Hoje: 4 ligações, 1 reunião · 12 atrasadas"). Vale para Vendas e Serviço.
- **Reunião em 15 minutos:** aviso antes de cada reunião agendada.
- **Serviço recebe avisos:** card novo nos boards acompanhados, agrupado quando chegam vários ("101 cards novos em Cobrança").
- **Configurações > Notificações funcionando:** cada botão salva ao clicar; "Novo lead do site" e "Card atribuído" são obrigatórios; dá para escolher quais boards de Serviço acompanhar e desligar o pop-up do navegador.

### Corrigido
- **Fim do aviso da própria ação:** criar um card para si mesmo, se atribuir ou mexer no próprio card não gera mais aviso — era a maior parte do que chegava no sino.
- **Lembretes que nunca funcionaram** (card vencido, tarefa vencendo) saíram; os novos rodam no próprio servidor.
- **O sino não mostra mais notificações falsas** quando o servidor não responde.

### Alterado
- **Sino limpo na atualização:** as notificações antigas foram marcadas como lidas. Lidas somem depois de 30 dias.

---

## [1.10.14] — 13/10/2026

### Corrigido
- **Reunião no CRM — "Apresentação Phoebus" é avaliada mesmo sem gravar o vídeo:** a avaliação pelo roteiro esperava a gravação, mas a transcrição chega sozinha em toda reunião (ela começa quando alguém entra na sala; o vídeo só se o vendedor clicar em gravar). Com isso, apresentações sem vídeo ficavam sem nota. Agora o tipo da reunião basta. A análise antiga continua rodando só quando a reunião é gravada.
- **Análise da reunião lê a conversa inteira:** a análise (resumo, objeções, próximos passos) cortava a transcrição em 12 mil caracteres — numa reunião de 40 minutos, só o primeiro terço da conversa. O teto foi para 150 mil caracteres (~4 horas de conversa). Vale para o CRM e para o Teams; a avaliação pela régua já recebia a transcrição inteira.

### Alterado
- **Avaliação só de conversa de verdade:** a régua passa a exigir pelo menos **500 palavras** na transcrição e **duas pessoas falando** (o vendedor e o cliente). Vale para a avaliação automática e para o botão "Avaliar", que agora explica por que não dá. Antes, reuniões em que só o vendedor falou (esperando o cliente, ajustando a câmera) ou com transcrição vazia podiam receber nota — e a nota 0 entrava nos indicadores do time.

---

## [1.10.13] — 01/10/2026

### Adicionado
- **Boards de Vendas, Serviço e Cobrança — bolinha "concluído" pessoal (como no Trello):** ao passar o mouse no card aparece uma bolinha à esquerda do título; clicando, o card fica com um ✅ verde. A marcação é **só de quem marcou** — se o SDR marca e depois vincula um vendedor, o card continua marcado para o SDR e aparece em branco para o vendedor.
  - **Continua marcado** quando o card muda de lista dentro do mesmo board.
  - **Desmarca sozinho** quando o card vai para outro board, é dado como ganho ou perdido (inclui "Unificado") ou é reaberto. Marcado depois de ganho/perdido, fica até a pessoa desmarcar.
  - **Também no detalhe do card** (Vendas e Serviço): a mesma bolinha fica no topo, antes do botão "Clonar". Marcar em um lugar aparece no outro.
- **Filtro "Concluídos por mim"** no funil dos boards: mostrar todos, esconder os concluídos ou ver só os concluídos. Fica salvo como os demais filtros.
- **"Desmarcar meus concluídos (N)" nos 3 pontinhos da lista:** limpa de uma vez as suas bolinhas daquela lista (inclusive de cards escondidos pelo filtro), com confirmação. As marcações dos colegas não mudam. Os 3 pontinhos agora aparecem para todos quando há card marcado; **Editar, Arquivar e Excluir lista continuam só para admin e gerente**.

### Segurança
- **Editar e excluir lista agora são bloqueados também no servidor** para quem não é admin ou gerente (Vendas e Serviço). Antes só a tela escondia os botões: qualquer usuário (exceto visualizador) conseguia, chamando a API direto, editar ou apagar uma lista inteira com todos os cards.

### Deploy
- **1 migration nova** (`d8e9f0a1b2c3`, tabela `card_checks`). Se o backend subir antes da migration, os boards abrem normalmente, só sem as bolinhas, até ela ser rodada.

---

## [1.10.12] — 01/10/2026

### Adicionado
- **Clientes — busca de CNPJ com fontes reserva:** quando a **BrasilAPI** está fora do ar, a busca tenta automaticamente a **OpenCNPJ** e, por último, a **ReceitaWS**, e preenche o cadastro do mesmo jeito. A mensagem de sucesso mostra de onde vieram os dados (ex.: "via OpenCNPJ"). Se todas estiverem fora, a mensagem orienta a preencher manualmente. Motivo: em 01/10 a BrasilAPI passou a responder erro 500/504 para qualquer CNPJ, e a busca deixou de funcionar.

### Alterado
- **Tempo de espera da busca de CNPJ:** cada serviço agora espera no máximo 6–8 s antes de passar para o próximo (antes a BrasilAPI sozinha podia segurar 10 s e falhar).

---

## [1.10.11] — 01/10/2026

### Adicionado
- **Serviço/Cobrança — "Mostrar mais" no histórico do card:** o histórico passa a mostrar **10 itens por vez**, com **"Mostrar mais (N restantes)"** e **"Mostrar todos"**, igual ao card de Vendas. Antes carregava o histórico inteiro de uma vez.

### Segurança
- **Cadastro de usuários pela API restrito a admin:** a rota `POST /auth/register` aceitava pedidos **sem login** e deixava escolher o cargo da conta — dava para criar uma conta de administrador de fora do sistema. Agora exige login de **admin**. As contas continuam sendo criadas normalmente pela tela de **Usuários**. Não havia sinal de uso indevido: os 3 admins existentes são conhecidos e nenhuma conta foi criada nos 60 dias anteriores.
- **Recuperação de senha não devolve mais o código de redefinição:** a rota `POST /auth/forgot-password` retornava o token na própria resposta (resto de desenvolvimento), o que permitia redefinir a senha de qualquer conta sabendo só o e-mail. O envio do link por e-mail ainda não está ligado — enquanto isso, a senha é redefinida pelo admin na tela de Usuários.

### Corrigido
- **Vendas — filtro "parecia" não ficar salvo:** os filtros dos boards de Vendas já continuavam aplicados ao sair e voltar, mas o botão do funil voltava cinza e o painel fechado, sem nenhum sinal de que havia filtro ligado. Agora o funil fica **destacado sempre que há filtro ativo**, igual ao board de Serviço.
- **Relatório de vendas (API) dava erro 500:** a consulta usava campos calculados do card (`won_at`, `lost_at`, `is_lost`) como se fossem colunas do banco. Passou a usar `is_won` + `closed_at`, e o "novos cards" agora respeita o fim do período.
- **Salvar campo customizado pela rota `/cards/{id}/fields` dava erro 500** (variáveis usadas sem definição). A tela usa outra rota e não era afetada.
- **Atribuição manual de pontos (gamificação) dava erro 500** a cada atribuição bem-sucedida e era **liberada para qualquer usuário** — agora só admin e gerente.
- **Cadastro pela API:** recusava usuário sem *username* sempre que já existia outro sem *username*, e o cargo padrão caía em **gerente** — agora é **vendedor**.

### Interno
- **Testes automáticos atualizados para as regras atuais:** a suíte ficou **100% verde (687 testes)** — eram 20 falhando, todos testes de janeiro que tinham ficado para trás das regras novas (criação de card pelo vendedor, "É venda ou locação" no Ganho, nº do pedido, gamificação por board, rotas atuais). Foram incluídos testes que travam as correções de segurança acima.

---

## [1.10.10] — 29/09/2026

### Adicionado
- **Serviço/Cobrança — mover aparelhos entre cards do mesmo CNPJ:** no card, a nova seção **"Outros cards do mesmo CNPJ"** lista os cards **em aberto** do mesmo cliente e do mesmo board; dá para **puxar aparelhos** (selecionados ou a linha inteira do modelo) para o card atual, sem recadastrar nada. O movimento fica registrado no **histórico dos dois cards**. Serviços e valor não são alterados.
- **Busca de aparelhos dentro de "Outros cards do mesmo CNPJ":** ao expandir um card, uma lupa filtra os aparelhos por **nº de série, modelo ou módulo**, com o botão **"Marcar encontrados"** para selecionar de uma vez o que a busca achou. Cada aparelho fica numa linha só.
- **Card esvaziado vira "Unificado em outro card":** se o card de origem ficar sem aparelhos, ele é fechado automaticamente como **Perdido** com o motivo **"Unificado em outro card"** (com aviso antes). Esse motivo aparece no filtro "Motivo de perda" do kanban e **não conta** nas métricas de perda da dashboard de Serviço (Perdidos, Taxa de ganho, Motivos de perda e Evolução).
- **Serviço/Cobrança — busca do board (lupa) por CNPJ:** agora também encontra pelo **CNPJ/CPF** do cliente, com ou sem pontuação.
- **Vendas — busca do board (lupa) por cliente e CNPJ:** além de título, descrição e dados do contato, agora encontra pelo **nome do cliente vinculado** e pelo **CNPJ/CPF**, com ou sem pontuação.
- **Busca geral (Ctrl+K) com Vendas e Serviço:** passou a trazer também os cards de **Serviço/Cobrança**, separados em "Vendas" e "Serviço", e a buscar por **título, cliente, CNPJ/CPF e contato** — e, no Serviço, pelo **nº de série / nº do módulo** dos aparelhos. Cada resultado mostra por onde bateu (ex.: "CNPJ/CPF", "Nº de série/módulo"). Os cards de Serviço só aparecem para quem acessa o módulo (admin, gerente e serviço). Antes a busca geral olhava só o título dos cards de Vendas.

### Corrigido
- **Serviço/Cobrança — busca por nº de série / módulo:** passou a olhar os **aparelhos reais do card** (Produtos). Antes olhava só o registro que a integração mandou na criação, então um aparelho **movido para outro card** continuava sendo achado no card antigo — e cards criados à mão não eram encontrados por série.

---

## [1.10.9] — 24/09/2026

### Corrigido
- **Reunião no modo claro:** os modais de **Nova Reunião** e **Editar Reunião**, o bloco da avaliação e as sugestões da IA tinham as cores do modo escuro fixas e ficavam pretos no tema claro. Agora acompanham o tema, como o resto do sistema.
- **Filtros da página de Reuniões para o time:** os seletores de **Vendedor**, **SDR** e **Canal de aquisição** só eram montados para gestor — o vendedor e o SDR abriam a página sem eles. Agora as listas saem das reuniões que a pessoa já vê: o SDR filtra por vendedor, o vendedor filtra por SDR, e ninguém passa a enxergar reunião que não é sua.

### Alterado
- **"Onde vai acontecer?" começa em "No CRM":** a reunião por vídeo do CRM (que grava, transcreve e é avaliada pelo roteiro) passa a ser o padrão ao abrir o modal; o Teams continua a um clique.
- **Padrão visual do formulário de reunião:** os seletores de **Tipo de reunião** e **Duração** passaram a usar o mesmo componente de seleção do resto do sistema, e os dois modais ficaram mais largos.

---

## [1.10.8] — 24/09/2026

### Adicionado
- **Board de Vendas — etiqueta e filtro "Cross-sell":** negócios com **Tipo de negócio = Cross Sell** (venda para cliente da base) passam a exibir o selo **🔁 Cross-sell** direto no card, sem precisar abrir, e o filtro de etiqueta ganhou a opção **"🔁 Cross-sell"** para listar só esses negócios. Acompanha a importação da base Phoebus (148 negócios, Canal = Base / Tipo = Cross Sell).

### Corrigido
- **Tipo de negócio voltando na listagem do board:** a listagem enxuta que alimenta o Kanban não enviava o campo `deal_type`, então o selo de Cross-sell não aparecia e o filtro devolvia vazio.

---

## [1.10.7] — 24/09/2026

### Alterado
- **Dashboard de Serviço — receita reorganizada em "Receita Total":** as 3 KPIs de receita (Receita ganha, Receita Cobrança Phoebus e Receita de Cobrança concluída) foram unificadas em **um card "Receita Total"** = Receita ganha (Serviço) + Cobrança (Phoebus), com a **composição** logo abaixo: Serviço e Phoebus com seu peso em R$ e %, e a fatia **originada de Cobrança** (que já está dentro da Receita ganha). Fica mais claro o que soma no faturamento e o quanto a Cobrança pesa.

---

## [1.10.6] — 24/09/2026

### Alterado
- **Cobrança — cards da integração já vêm com "Recalibração e/ou Manutenção" = Recalibração:** os negócios criados pela integração (GestorHS) no board de **Cobrança** passam a chegar com o campo **Recalibração** já marcado (além do Tipo de cobrança e Canal de aquisição que já vinham). O vendedor pode trocar para Manutenção/Ambos depois. Não afeta o board de Serviços.

---

## [1.10.5] — 24/09/2026

### Alterado
- **Boards de Vendas e Serviço — "Parado 3d+/7d+" considera atividades agendadas:** um card com atividade/tarefa pendente para **hoje** ou **futura** deixa de ser marcado como "Parado", mesmo sem movimentação — pois já tem um próximo passo planejado. O selo (e o filtro) só aparece quando o card **não tem atividade à frente** (só **atrasada** ou nenhuma) e está sem movimentação há +3d/+7d úteis. Vale para os **boards de Vendas** e para os de **Serviço/Cobrança**.

---

## [1.10.4] — 22/09/2026

### Corrigido
- **Assinatura de e-mail — remover/trocar a imagem não persistia:** ao **trocar** ou **remover** a imagem da assinatura, a alteração agora é **salva na hora** no servidor (como a foto de perfil), sem depender do botão "Salvar Alterações". Antes a imagem "voltava" após atualizar a página. O preview também reflete exatamente o que será salvo.

---

## [1.10.3] — 21/09/2026

### Adicionado
- **Produtos de Serviço — cadastrar, editar e excluir:** a aba "Produtos de Serviço" ganhou o botão **"Novo Produto de Serviço"** e as ações de **editar/excluir** por linha, igual à aba de Produtos (sem preço — em Serviços o valor vem das propostas). Editar um equipamento vindo do GestorHS é seguro; excluir um do GestorHS pode fazê-lo reaparecer se a integração voltar a ver aquele modelo (os criados à mão somem de vez).

---

## [1.10.2] — 21/09/2026

### Adicionado
- **Serviço e Cobrança — "Valor total" e "Valor ponderado" no rodapé de cada lista:** igual aos boards de Vendas. O **Valor total** soma o valor dos negócios da etapa; o **Valor ponderado** soma apenas os que têm **data esperada de fechamento no mês atual** (com o % ao lado).

---

## [1.10.1] — 21/09/2026

### Adicionado
- **Serviço — origem "Cobrança" no Ganho:** ao marcar um negócio como **Ganho** no board de Serviço, se ainda não estiver respondido no Resumo, aparece a pergunta **"Este negócio foi originado de uma Cobrança?"** (Sim/Não). A resposta fica salva no Resumo (campo **"Origem: Cobrança?"**), que também pode ser editado direto lá.
- **Dashboard de Serviço — KPI "Receita de Cobrança (concluída)":** ao lado da "Receita Cobrança (Phoebus)", soma o valor dos negócios **ganhos no período** que foram marcados como originados de Cobrança. É a fatia da "Receita ganha" que veio de uma Cobrança.

---

## [1.10.0] — 18/09/2026

### Adicionado
- **Reunião por vídeo dentro do CRM (Daily.co):** a sala é criada pelo card e o cliente entra por um link no navegador, sem instalar nada e sem conta. Sala de espera: o cliente só entra quando o anfitrião libera. O convite sai pelo Outlook com a pauta escrita no CRM.
- **Gravação e transcrição automáticas:** ao encerrar, a gravação é baixada do Daily, guardada no Cloudflare R2 e ligada ao card, junto da transcrição em pt-BR e da análise da IA (14 campos). Gravações longas chegam em trechos, na ordem.
- **Ajuda da IA ao vivo:** botão "Me ajuda aqui" no painel lateral da sala — lê a conversa até ali e devolve leitura da situação, o que falar em seguida, uma pergunta para avançar, alertas e um fato do CRM. Cada pedido fica registrado no card, com quem pediu e o trecho da conversa.
- **Avaliação pela matriz da consultoria:** botão "Avaliar pelo roteiro" classifica os 26 critérios (4 blocos, pesos somando 100) com nota 0/1/2 ou N/A e **trecho literal da transcrição como evidência**. A IA classifica; o sistema calcula score, cobertura e veredito — assim a nota é reproduzível e contestável critério a critério. Cobertura abaixo de 70% não gera score comparável. A régua fica versionada no código e a versão usada é gravada em cada avaliação.
- **Página "Reuniões"** (`/reunioes`, na sidebar abaixo de Atividades): todas as reuniões do período, com ou sem avaliação, e os indicadores — score médio, % avaliadas, média por bloco, % que fechou com próximo passo e distribuição por veredito. Gerente e admin veem o quadro por vendedor. Visibilidade por vínculo com o negócio (RN-037, por id): vendedor e SDR do card veem a mesma reunião; nos indicadores ela conta para quem conduziu.

### Alterado
- **Só o anfitrião grava:** a permissão de gravação passou a ser emitida no token de quem conduz a reunião. No Daily, sala que libera gravação libera para todos os participantes — inclusive o cliente pelo link público.
- **Cancelar reunião do CRM apaga a sala** no Daily e invalida o link do cliente. Antes o cancelamento só limpava os campos do Teams e o link seguia funcionando.
- **Aviso de novidades a cada login**, fechando apenas pelo X.

### Corrigido
- **Webhook do Daily confere a sala:** o evento era casado só pelo número no nome da sala, sem verificar se aquela tarefa era mesmo daquela sala — uma gravação de homologação chegou a ser anexada a uma tarefa de e-mail de um cliente real em produção.
- **Ambientes separados:** prefixo de sala (`DAILY_ROOM_PREFIX`) e pasta própria no bucket (`R2_PREFIXO`) por ambiente, com produção repassando à homologação os eventos que não são dela (`DAILY_WEBHOOK_FORWARD_URL`) — o Daily aceita um webhook por conta.
- **Nota da avaliação estável:** temperatura zero e escala explicada no prompt. Antes a mesma reunião recebia 23 e depois 51, porque a IA lia a rubrica como tudo-ou-nada enquanto o avaliador humano classifica a maioria dos critérios como "fez em parte".
- **Ajuda ao vivo tolerante ao formato da resposta:** campo que voltava como lista derrubava o pedido no meio da reunião.
- **Transcrição ao vivo separa time e cliente** por marca no token, não mais por "é dono da sala" — com a gravação restrita ao anfitrião, o colega deixaria de ser dono e sua fala entraria como fala do cliente.

---

## [1.9.4] — 16/09/2026

### Adicionado
- **Serviço — novo motivo de perda "Sem Conserto":** disponível no modal de perda e no filtro de motivo dos boards de **Serviço** e de **Cobrança**.

---

## [1.9.3] — 02/09/2026

### Corrigido
- **Cliente — "Documento já cadastrado" indevido e duplicados por formatação:** a validação de CNPJ/CPF passou a comparar **apenas os dígitos**, então `30.511.844/0001-68` e `30511844000168` são reconhecidos como o **mesmo documento**. Isso evita o erro "Documento já cadastrado" ao editar um cliente e impede a criação de **clientes duplicados** só por diferença de pontuação.

---

## [1.9.2] — 01/09/2026

### Adicionado
- **RN-037 — visibilidade por vínculo:** vendedores e SDRs passam a enxergar e editar os negócios em que estão vinculados como **vendedor ou como SDR**. Antes, o cargo decidia sozinho qual vínculo era consultado, então quem mudava de cargo perdia o acesso a toda a carteira anterior. Agora a pessoa pode trocar de função sem que os negócios dela desapareçam.
- **Endpoint `GET /users/sdrs`:** alimenta os filtros e seletores de SDR com quem tem o cargo hoje **e** quem já atuou como SDR em algum negócio — assim um ex-SDR não some dos filtros e o histórico dele continua consultável.

### Alterado
- **Dashboard (Admin/Gerente):** ao filtrar por um usuário, a coluna consultada passa a vir da **visão ativa** (SDR ou Vendedor) em vez do cargo atual da pessoa. O histórico de quem mudou de cargo continua acessível e as métricas de SDR e de Vendedor seguem separadas.

---

## [1.9.1] — 24/08/2026

### Adicionado
- **Dashboard de Serviço — KPI "Receita Cobrança (Phoebus)":** novo indicador, ao lado de "Receita ganha", mostrando a receita **apenas dos serviços Phoebus** (anuidade da plataforma + calibração do módulo) nos negócios **ganhos** do board de Cobrança, no período — não o total da Cobrança, só as linhas desses serviços. Conta quando o card é **Ganho** e aparece **só na dashboard de Serviço**.

---

## [1.9.0] — 24/08/2026

> 🎉 **Marco de versão** — grande atualização consolidando todas as melhorias desde a 1.8.5, pronta para produção.

### Destaques desta versão
- **Tempo real** nos boards: mover um card reflete ao vivo para quem está com o mesmo board aberto.
- **Dashboards de Serviço e Cobrança** turbinados: filtro por usuário e por tipo de cobrança, funil **Atual/Fluxo**, KPI **"Receita ganha"** e alternador **Perda/Ganho**.
- **Vendas:** SDR **"Resgatar Negócio"**, filtros **"Motivo de perda"** e **"Sem SDR / Sem vendedor"**.
- **Contagem em dias úteis** nos "parados"; **cards entram no topo** da lista ao criar/avançar.
- **Serviço:** número (proposta/pedido) obrigatório com **anexos opcionais**; **clone completo** do card (Resumo + Produtos + Serviços); filtro de **motivo de perda**; "parados" somem dos ganhos/perdidos.
- **Modais** só fecham no **X**; filtros de **vencimento** com múltipla seleção.
- **Agent Growth:** perguntas próprias para **Serviço** e **Gerente/Admin** (separadas por módulo), com **links clicáveis**.
- **Dashboards:** **tooltip explicativo (ℹ️)** em todos os KPIs, explicando como cada número é calculado.

---

## [1.8.20] — 24/08/2026

### Adicionado
- **Dashboards — explicação (ℹ️) em cada KPI:** todos os indicadores dos dashboards de **SDR, Vendedor e Serviço/Cobrança** ganharam um ícone de informação. Ao passar o mouse, aparece uma explicação de **como aquele número é calculado**. O **Ranking SDR** também explica por que pode diferir um pouco do KPI "Reuniões Agendadas" (o ranking desconta no-shows não remarcados).

### Corrigido
- **SDR — textos de KPI que confundiam:** subtítulos como *"Cards no estágio Agendado"* foram corrigidos. Como uma automação move o card de "Agendado" para a Aquisição, a etapa fica sempre vazia; o número na verdade conta **quantas reuniões passaram pela etapa no período**. Ajustado também em "Em Prospecção", "Conectados" e "Reuniões Qualificadas".

---

## [1.8.19] — 19/08/2026

### Melhorado
- **Serviço — clonar card agora copia o pacote completo:** o botão **Clonar** passa a trazer **Resumo** (tipo de serviço, forma de fechamento, nº da proposta/pedido, aparelhos…), **Empresa (Cliente)**, **Contato (Pessoa)**, **Produtos** e **Serviços** já preenchidos (antes copiava só título/descrição/cliente/contato). Não copia o histórico (atividades/anexos) nem a origem externa. Vale para os boards de Serviço e de Cobrança.
- **Cobrança — filtros de vencimento com múltipla seleção:** os filtros **"Vence no mês"** e **"Ano"** agora permitem escolher **vários meses e/ou vários anos** (com checkbox, igual ao filtro de produtos). Se marcar só meses, mostra qualquer ano; só anos, qualquer mês; ambos, cruza os dois.

---

## [1.8.18] — 17/08/2026

### Adicionado
- **Agent Growth — perguntas de gestão para Gerente/Admin:** o assistente agora dá ao **admin/gerente** perguntas de **visão de time**, **separadas por módulo** (Vendas × Serviço) e no **mês atual** (antes caía no menu genérico). Perguntas: **Resumo do mês**, **Ganhos do mês** (por pessoa e por tipo), **Perdidos do mês** (com motivos), **Cards parados do time** e **Atividades atrasadas do time** — uma versão para Vendas e outra para Serviço. Os chips se ajustam ao board: num board de **Vendas** aparecem as de Vendas; num de **Serviço**, as de Serviço; no dashboard, um resumo dos dois.

---

## [1.8.17] — 17/08/2026

### Adicionado
- **Agent Growth — perguntas próprias para o time de Serviço:** o assistente agora reconhece o papel de **Serviço** e traz perguntas que leem os **dados certos** do módulo (antes o time de serviço caía num menu genérico que puxava dados de Vendas). Novas perguntas: **Minhas atividades de serviço hoje**, **Meus cards parados** (com link direto pro card), **Recalibrações vencendo**, **Como foi meu dia (serviço)**, **Resumir este card de serviço** e **Cobranças a vencer / atrasadas**.
- **Agent Growth — links clicáveis nas respostas:** quando o assistente lista cards (parados, atividades), cada card vira um **link** que abre o card direto (sem recarregar a página).

---

## [1.8.16] — 11/08/2026

### Corrigido
- **Serviço e Cobrança — "Parado 3d+/7d+" some dos ganhos/perdidos:** os cards nas listas **Negócio Ganho** e **Negócio Perdido** não mostram mais as etiquetas **"Parado 3d+"** e **"Parado 7d+"** (negócio fechado não deve contar tempo parado). Vale para os dois boards de Serviço.

---

## [1.8.15] — 11/08/2026

### Adicionado
- **Serviço e Cobrança — filtro "Motivo de perda":** ao filtrar por **"Apenas Perdidos"** nos boards de Serviço e de Cobrança, aparece um filtro para escolher o **motivo da perda** (igual ao dos boards de Vendas). Facilita achar os perdidos por motivo. Funciona também para os cards **já perdidos** (o motivo é lido do histórico de cada card, sem precisar reprocessar nada).
- **Serviço — novo motivo de perda "Cliente em standby":** disponível no modal de perda dos boards de Serviço e de Cobrança e no novo filtro.

---

## [1.8.14] — 11/08/2026

### Adicionado
- **Dashboard de Serviço e Cobrança — KPI "Receita ganha":** novo card com o **valor total ganho** no período (antes o valor só aparecia como legenda no card de "Ganhos"). O card de "Ganhos no período" continua mostrando a **quantidade**.
- **Dashboard de Serviço e Cobrança — alternador Perda/Ganho no gráfico:** o gráfico de "Motivos de perda" ganhou um botão **Perda / Ganho**. Em **Perda** mostra os motivos das perdas (como antes); em **Ganho** mostra os **ganhos por tipo de serviço** (Recalibração / Manutenção / Ambos) com % e quantidade.

### Alterado
- **Serviço (funil oficial) — número passa a valer mais que o anexo:** para **sair da etapa Proposta** agora basta o **Número da proposta preenchido** (novo comportamento) e, para dar **Ganho vindo de "Aguardando Pedido"**, o **Número do pedido preenchido** (campo novo, texto livre, no Resumo). Os **anexos** (Proposta e OC) passaram a ser **opcionais** — deixam de travar o avanço. *(O board de Cobrança não muda.)*

---

## [1.8.13] — 03/08/2026

### Melhorado
- **Modais não fecham mais ao clicar fora:** todas as janelas de formulário (criar/editar card de Vendas e Serviço, Cliente, Pessoa, Proposta, Enviar E-mail, etc.) agora **só fecham no botão X ou no Cancelar**. Antes, um clique acidental fora da janela fechava a modal e podia perder o que estava sendo preenchido. Aplicado de forma central, valendo para todas as modais do sistema.

---

## [1.8.12] — 03/08/2026

### Adicionado
- **Vendas — filtros "Sem vendedor" e "Sem SDR":** os filtros de **vendedor** e **SDR** dos boards de Vendas ganharam a opção **"Sem vendedor"** / **"Sem SDR"**, para localizar negócios sem responsável vinculado (ex.: os perdidos sem SDR, para resgate). Além disso, a lista de **vendedores** passa a mostrar **só quem é vendedor** e a de **SDRs só quem é SDR** (antes apareciam admin, gerente, etc.).
- **Atividades — filtro de Responsável no Serviço:** a aba **Serviço** da tela de Atividades ganhou o filtro de **Responsável** (antes só Vendedor e SDR tinham). Mostra só usuários com papel de **serviço** e fica visível para **admin, gerente e o próprio time de serviço**. Nas abas **Vendedor** e **SDR**, o filtro passou a listar **apenas** usuários do papel correspondente.
- **Vendas — filtro "Motivo de perda":** ao filtrar por **"Apenas Perdidos"** nos boards de Vendas (**Prospecção, Aquisição e Expansão**), aparece um novo filtro para escolher o **motivo da perda** (ex.: "Sem retorno", "Preço", "Descarte administrativo — erro de cadastro"). Facilita achar os perdidos que interessam num board com muitos cards.
- **Aquisição — SDR "Resgatar Negócio":** o **SDR** agora enxerga no board de **Aquisição** os negócios **perdidos que estão sem SDR vinculado** e ganha o botão **"Resgatar Negócio"**. Ao resgatar, o negócio é **clonado para a Prospecção (Lead Novo)** já vindo com o **vendedor original** e o **SDR que resgatou** vinculados; o card perdido original continua como está. Perdidos que **já têm** um SDR vinculado seguem visíveis **apenas para o próprio SDR**.

### Corrigido
- **Serviço — card novo não aparecia ao criar:** ao criar um card manualmente no board (ex.: Cobrança), ele nascia no **fim** da lista de entrada — que tem centenas de cards — e ficava invisível lá embaixo, além do aviso "Card criado!" demorar (o board inteiro era recarregado antes). Agora o card nasce no **topo** da lista, o aviso aparece **na hora** e o card surge imediatamente.

### Melhorado
- **Cards entram no topo da lista (Serviço e Vendas):** ao **criar** um card ou **avançar** de etapa, ele passa a entrar no **topo** da lista de destino (antes ia para o fim). Vale para os boards de **Serviços, Cobrança, Prospecção, Aquisição e Expansão**. Facilita achar o card recém-mexido em listas grandes. _(O resgate de negócio do SDR continua clonando para o fim da Lead Novo.)_
- **Cards parados — contagem em dias úteis:** as etiquetas **"Parado 3d+"** e **"Parado 7d+"** passam a **desconsiderar sábado e domingo**. Antes, um card parado desde **sexta** já aparecia como "Parado 3d+" na **segunda** (contava o fim de semana); agora só vira "Parado 3d+" na **quarta** (segunda/terça/quarta = 3 dias úteis). Vale para os **boards de Vendas e de Serviços** e para os **KPIs "parados" do dashboard de Vendas**. Como é calculado na hora, vale para **todos os cards** (inclusive os antigos) assim que a tela recarrega. _(O "Atrasados 3d+" do dashboard de Serviços continua em dias corridos, pois é sobre prazo de atividade vencido, não tempo sem movimentação.)_

---

## [1.8.11] — 29/07/2026

### Adicionado
- **Dashboard de Serviço — Funil "Atual / Fluxo":** novo botão no card do **Funil de serviços** para alternar entre **Atual** (o que está em cada etapa hoje) e **Fluxo** (quantos cards **entraram** em cada etapa no período filtrado). O modo Fluxo mostra a conversão do funil no período.
- **Dashboard de Serviço-Cobrança — filtro de Tipo de cobrança:** novo filtro no topo (**Todos os tipos de cobrança / Aparelhos a vencer / Aparelhos atrasados**), só na dashboard de Cobrança, que filtra toda a dashboard.
- **Serviço — motivo de perda administrativo:** novo motivo **"Descarte administrativo — erro de cadastro"**, visível **apenas para o Admin**, para dar **Perdido** em cards criados incorretamente sem apagar. Como a perda fica atribuída ao Admin (quem marcou), **não interfere** nas métricas de ganhos/perdidos do time.

### Melhorado
- **Dashboard de Serviço — filtros no topo:** o filtro de **usuário** foi movido para a **mesma linha** dos demais filtros (board, período, atualizar, exportar), nas dashes de Serviço e de Cobrança.

### Corrigido
- **Aquisição — voltar etapa:** no board de **Aquisição**, o vendedor não conseguia mover um negócio de volta para a etapa anterior (dava "Não é permitido voltar etapas pelo pipeline"). Corrigido — agora é possível **voltar 1 etapa por vez** (sem exigir nenhum campo), igual já funcionava na **Prospecção**. Pular mais de uma etapa continua bloqueado; as travas de **avanço** (proposta, follow-up, data) e os botões **Ganho/Perdido** seguem iguais.

---

## [1.8.10] — 28/07/2026

### Corrigido
- **Serviços no card — valores em reais:** ao editar um serviço, valores no formato brasileiro (ex.: **2.226,00** ou **2.500**) eram interpretados errado e viravam centavos (2,23 / 2,50). Corrigido — o **ponto** passa a ser separador de **milhar** e a **vírgula** o **decimal**, valendo para **preço, desconto, desconto global e frete**.

---

## [1.8.9] — 28/07/2026

### Adicionado
- **Dashboard de Serviço — filtro por usuário:** filtra a dashboard de **Serviço** e de **Cobrança** por um usuário. Mostra o pipeline dos negócios que ele está trabalhando (colaborador), os ganhos/perdidos que **ele marcou**, atividades no período/por tipo, evolução e motivos de perda — tudo daquele usuário. **Admin/Gerente** escolhem qualquer usuário; o **colaborador** vê só a própria dashboard (nome fixo, travado também no backend). O **Ranking de colaboradores** sempre mostra todos.

### Corrigido
- **Tempo real — dashboard com timeout ao ter várias abas abertas:** com muitas abas de board abertas, as conexões de tempo real esgotavam o limite de conexões do navegador (HTTP/1.1) e outras telas (ex.: dashboard) davam timeout. Agora a aba em segundo plano **libera a conexão** e a **reabre + re-sincroniza** ao voltar ao primeiro plano.

---

## [1.8.8] — 27/07/2026

### Adicionado
- **Cobrança — Canal de aquisição:** novo campo no **Resumo → Informações de Negócio** do board de **Cobrança**, com as opções **Importação (GestorHs)** e **Solicitação do Cliente (Inbound)**. Passa a ser **obrigatório** para avançar um card de **Oportunidade Existente → Tentativa de Contato**.

### Melhorado
- **Cobrança — Forma de fechamento removida:** o campo **Forma de fechamento** saiu do board de **Cobrança** (continua no board de **Serviço**, onde é usado nas regras da etapa Proposta).

---

## [1.8.7] — 27/07/2026

### Adicionado
- **Movimentação em tempo real:** quando alguém move um card de uma lista para outra, **todos os usuários com o mesmo board aberto veem a mudança na hora**, sem precisar atualizar a página (F5). Disponível nos boards de **Vendas** e de **Serviço**. *(Tecnicamente: SSE + Redis pub/sub; reconecta e re-sincroniza sozinho.)*

### Melhorado
- **Serviço/Cobrança — Admin e Gerente movem livre:** usuários **Administrador** e **Gerente** agora podem arrastar cards entre etapas **sem passar pelas travas de avanço** (campos obrigatórios, proposta anexada, etc.), igual já funcionava no board de **Vendas**. Os demais usuários continuam seguindo as regras do funil.

---

## [1.8.6] — 24/07/2026

### Adicionado
- **Abrir card em nova guia:** agora é possível abrir qualquer card em uma **nova aba** do navegador usando o **clique do meio do mouse** (a rolagem/bolinha) ou **Ctrl+clique** (Cmd+clique no Mac). Disponível nos boards de **Vendas** e de **Serviço**. O clique normal e o arrastar continuam funcionando como antes.

---

## [1.8.5] — 24/07/2026

### Adicionado
- **Propostas agora no GestorHS:** as propostas comerciais passam a ser **criadas e gerenciadas pelo GestorHS**. No CRM, a página **"Propostas"** foi removida da barra lateral e, no card de Serviço, a proposta agora é **anexada como documento** na seção **Documentos** do Resumo — com opções de **anexar, trocar e excluir** (mesmo padrão da OC). *(Os dados das propostas antigas continuam guardados no sistema, apenas sem tela de acesso.)*

### Melhorado
- **Valor do negócio pelos Serviços:** o **Valor do negócio** do card de Serviço voltou a ser calculado pelos **Serviços do card** (quantidade × preço − desconto). Agora com **Desconto global** (em R$ ou %) e **Frete** aplicados sobre o total dos serviços.
- **Regra de avanço:** nas etapas de **Proposta** (boards de Serviço e Cobrança), a exigência passou a ser a **Proposta anexada** (documento) no lugar da proposta vinculada — assim o funil acompanha as propostas feitas no **GestorHS**.

---

## [1.8.4] — 23/07/2026

### Corrigido
- **Exportar Cards — Motivo de perda:** a coluna "Motivo de perda" da planilha exportada vinha vazia. Agora o motivo é preenchido corretamente ao exportar os cards (inclusive os perdidos).
- **Kanban — etiqueta "Parado":** as etiquetas **"Parado 3d+"** e **"Parado 7d+"** deixaram de aparecer em cards de **Negócio Ganho** e **Negócio Perdido** — como são etapas finais, o card sempre ficaria "parado" e a etiqueta não fazia sentido ali.

---

## [1.8.3] — 23/07/2026

### Adicionado
- **Proposta — modelo de texto em "Outros itens":** novo seletor para escolher o modelo do texto padrão entre **Demais aparelhos** (padrão) e **Aparelho Phoebus** — cada um com seu conteúdo próprio (títulos, valores e códigos).
- **Proposta — Aparelho Phoebus automático:** ao criar a proposta por um card que tem um aparelho **Phoebus**, o modelo de texto já abre como **Aparelho Phoebus**, com o **Serial do Aparelho** (nº de série) e o **Número do Módulo** (campo "Módulo de álcool" do aparelho) já preenchidos a partir do card.

### Melhorado
- **Proposta — itens buscam Serviços:** na tabela "Itens de produto ou serviço", ao digitar na descrição o sistema passa a sugerir os **Serviços do catálogo** (antes sugeria produtos). Ao escolher, preenche descrição, código e preço do serviço.

### Corrigido
- **Proposta — PDF em produção:** concluída a correção que impedia a geração/visualização e o download do PDF da proposta no ambiente de produção.

---

## [1.8.2] — 22/07/2026

### Adicionado
- **Cobrança — Confirmação de envio:** novo campo no Resumo (Informações de Negócio) do board de Cobrança. Para marcar o negócio como **Ganho** na etapa **Operações**, é obrigatório que a Confirmação de envio esteja como **"Sim"**.
- **Proposta — editar dados do cliente:** botões de edição ao lado de **"Empresa / Cliente"** e **"Aos cuidados de"** permitem ajustar, **apenas naquela proposta**, os dados exibidos (nome, CNPJ, endereço, cidade/UF, e-mail, telefone e nome/e-mail da pessoa). Os dados valem no display e no PDF; **o cadastro do Cliente não é alterado**. Há um botão para restaurar os dados do cadastro.

### Melhorado
- **Serviço — filtro de produto:** o filtro de produto no board de Serviço/Cobrança agora permite selecionar **vários produtos** (múltipla seleção com caixas de seleção), mostrando os cards de qualquer um dos produtos marcados.
- **Serviço — OS não é mais exigida:** avançar de **Liberados do Laboratório → Dados Preenchidos** deixou de exigir a OS anexada, e o campo de anexar OS foi removido do Resumo (a OC continua disponível).

### Corrigido
- **Histórico do card — contagem de Atividades:** o número na aba "Atividades" agora reflete as **tarefas** exibidas na lista (antes contava cada evento — criada, concluída, editada — dando a impressão de que faltavam itens). O total de eventos aparece no detalhe.
- **Proposta — PDF em produção:** corrigida a geração/visualização e download do PDF da proposta que retornava erro no ambiente de produção.

---

## [1.8.1] — 14/07/2026

### Corrigido
- **Mensagem ao marcar Ganho/Perdido:** ao tentar marcar um negócio como Ganho (ou Perdido, ou ao reabrir), o sistema mostrava apenas um erro genérico. Agora exibe o **motivo real** — por exemplo, *"Preencha o campo 'É venda ou locação' no Resumo antes de marcar o negócio como Ganho"* — deixando claro o que falta preencher.
- **Histórico do card:** o histórico trazia apenas os eventos mais recentes e não havia como acessar os antigos. Agora o card carrega um histórico bem maior e a lista ganhou um botão **"Mostrar mais"** (e "Mostrar todos"), exibindo 10 eventos por vez com o total à vista.

---

## [1.8.0] — 09/07/2026

> **Módulo de Serviços em produção.** Esta versão libera o módulo de Serviço completo — boards, propostas comerciais e catálogo de serviços — para o time de Serviço (acesso para administrador, gerente e perfil "serviço").

### Adicionado
- **Boards de Serviço:** dois boards com funil e regras próprias — **Serviço** (funil oficial, 7 etapas) e **Cobrança** (Serviços - Atrasados, 6 etapas). Cada etapa tem obrigatoriedades para avançar, e Ganho/Perdido só pelos botões (com motivo da perda).
- **Dashboard de Serviço:** indicadores próprios (pipeline, ganhos, perdidos, ticket médio, taxa de ganho, atividades), recalibrações vencidas e a vencer (30/50/90 dias), funil, ranking de colaboradores e motivos de perda. Seleção entre as visões **Serviço** e **Cobrança**.
- **Propostas Comerciais:** novo módulo com página **"Propostas"** na barra lateral e uma seção **Propostas** dentro do card. Permite criar, editar, visualizar e excluir propostas, com **numeração automática** própria.
- **PDF da proposta:** geração do PDF com a identidade da H&S, **anexado automaticamente** ao card sempre que a proposta é criada, editada ou vinculada. Pode ser visualizado e baixado pela seção do card e pela página de Propostas.
- **Proposta a partir do card:** ao criar pelo card, a proposta já vem com **Cliente**, **Pessoa** e os **itens** preenchidos, além do texto padrão de calibração com Modelo e Aparelhos.
- **Endereço de entrega:** opção de informar um endereço de entrega diferente do de cobrança, com **busca automática pelo CEP**. No PDF, os dois endereços aparecem lado a lado.
- **Proposta compartilhada entre cards:** a mesma proposta pode ser vinculada a **vários cards e boards** (ex.: criada na Cobrança e reaproveitada no Serviço). A listagem mostra todos os cards vinculados.
- **Marcador da proposta:** classificação automática em **aprovada**, **não aprovada** ou **em aberto**, derivada da situação dos cards vinculados.
- **Histórico de versões da proposta:** a cada edição salva, a versão anterior é arquivada. Um novo ícone de histórico mostra a data, **quem alterou** e permite **visualizar e baixar o PDF** de cada versão anterior.
- **Botão "Atualizar dados" na proposta:** ao editar, repuxa do card as informações atuais de Cliente, Pessoa e itens (serviços), perguntando se deve reconstruir também o texto de Modelo/Aparelhos. As mudanças só valem após salvar — e ficam registradas no histórico.
- **Catálogo de Serviços:** nova aba **"Serviço"** na barra lateral, para cadastrar os tipos de serviço (ex.: calibração) com nome, código, preço e categoria. No card, os serviços são vinculados com quantidade, preço e desconto.

### Melhorado
- **Valor do negócio:** passa a ser a **soma dos totais das propostas vinculadas** ao card, refletido no Resumo, no card do board e na dashboard.
- **Produtos no card de Serviço:** deixam de trabalhar com valores. Agora registram apenas **quantidade de produtos e de aparelhos** (com os dados do laboratório por aparelho). Preço, desconto e condições de pagamento saíram da seção — o valor fica nas propostas.
- **Catálogo de Produtos:** removido o campo **"Valor da Calibração"**, que agora é atribuição do catálogo de Serviços.
- **Regras de avanço:** as etapas que exigiam produto passam a exigir **produto e serviço** vinculados. As etapas de Proposta passam a exigir uma **proposta vinculada ao card**, em vez de um documento anexado no Resumo.
- **Vendedor da proposta:** preenchido automaticamente com quem **criou** a proposta e não muda quando outra pessoa edita.
- **Campos da proposta:** máscaras de **CEP**, **CPF/CNPJ** e **telefone**; **Desconto** e **Frete** aceitam vírgula (padrão brasileiro); limites de tamanho nos demais campos.

---

## [1.7.36] — 26/06/2026

### Adicionado
- **Etiqueta "Parado 7d+":** cards parados há 7 dias ou mais ganham uma etiqueta e destaque em vermelho mais escuro, separando-os dos "Parado 3d+". Novo filtro de etiqueta "Parado 7d+" nos boards de Vendas e Serviço.

### Corrigido
- **Prospecção — Reunião:** a exigência de agendar reunião para avançar de "Conectado" para "Agendado" passou a valer apenas quando o aparelho Phoebus está vinculado; acessórios (bocais, impressoras, suportes) não disparam mais a regra.

### Melhorado
- **Prospecção — Empresa:** a obrigatoriedade de vincular a empresa (nome, tipo de relacionamento e segmento) passou de "Lead Novo → Prospecção" para "Prospecção → Conectado".

---

## [1.7.35] — 18/06/2026

### Adicionado
- **Negócio Ganho — Reverter (admin):** novo botão permite ao administrador desfazer um negócio marcado como Ganho, devolvendo o card para a última etapa ativa. A ação fica registrada no histórico e o negócio deixa de ser contabilizado como ganho.
- **Atividades — Visão por equipe:** administradores e gerentes podem alternar a página de Atividades entre Vendedor, SDR e Serviço, vendo as atividades de cada grupo.
- **É venda ou locação:** novo campo no Resumo do card. O negócio só pode ser marcado como Ganho depois de informar se é venda ou locação.

### Corrigido
- **Automações agendadas:** corrigido um problema no agendador que impedia as automações do tipo "agendada" de dispararem. Agora voltam a rodar normalmente.
- **Datas — Fuso horário:** corrigida a exibição de alguns horários que apareciam adiantados (em UTC em vez do horário de Brasília).

### Melhorado
- **Cards — Visual:** padronização do cabeçalho, abas, botões e da área de clique do título, deixando o card mais consistente e organizado.

---

## [1.7.34] — 29/05/2026

### Corrigido
- **Kanban — Data de fechamento:** data esperada de fechamento exibida nos cards do kanban não avançava mais um dia por conta de conversão de fuso horário incorreta.
- **Reuniões — Editar:** horário exibido no modal de edição estava 3 horas adiantado (UTC em vez de horário de Brasília). Agora mostra corretamente o horário local.

### Melhorado
- **Dashboard SDR — Reuniões Qualificadas:** passa a contar cards que entraram na etapa "Qualificação" do board Aquisição no período, em vez de depender do vendedor marcar a reunião manualmente como válida. Como Qualificação só é acessível vindo de Reunião Agendada, a métrica reflete fielmente as reuniões que avançaram no funil.

---

## [1.7.33] — 22/05/2026

### Corrigido
- **Reuniões — Responsável:** ao criar uma reunião, o sistema agora atribui corretamente ao vendedor do card em vez de quem está criando. Resolvia caso em que reuniões criadas pelo SDR ficavam no nome dele, sumindo do dashboard do vendedor.

### Melhorado
- **Reuniões — Validação:** não é mais possível agendar uma reunião em cards sem vendedor vinculado. O botão "Nova Reunião" fica desabilitado com aviso explicativo até que um vendedor seja atribuído ao card.

---

## [1.7.32] — 20/05/2026

### Adicionado
- **Reuniões — Editar:** novo botão "Editar" em reuniões pendentes abre modal pré-preenchido para corrigir título, data, hora, duração, contato e descrição.
- **Reuniões — Cancelar Reunião:** novo botão cancela o evento no Teams/Outlook e move a reunião para a seção "Reuniões canceladas" no card.
- **Reuniões — Seção de canceladas:** reuniões canceladas ficam em seção colapsável separada ao final da aba, igual ao histórico de concluídas.

### Melhorado
- **Reuniões — Confirmações:** botões "Concluir" e "Excluir" agora pedem confirmação antes de agir, evitando cliques acidentais.
- **Reuniões — Excluir:** botão só aparece em reuniões pendentes. Reuniões concluídas ou canceladas não podem ser excluídas.

---

## [1.7.31] — 19/05/2026

### Corrigido
- **Boards — Movimentação retroativa:** ao voltar um card para uma etapa anterior no board de Prospecção, a validação de campos obrigatórios não é mais exibida. As regras continuam sendo aplicadas normalmente ao avançar.

---

## [1.7.30] — 15/05/2026

### Adicionado
- **Dashboard SDR — Reuniões Reagendadas:** novo KPI no funil exibindo quantas reuniões tiveram no-show no período. Posicionado entre Reuniões Agendadas e Reuniões Qualificadas para refletir o fluxo real do funil.
- **Dashboard SDR — Funil completo:** sequência de KPI cards reorganizada para: Novos Leads → Em Prospecção → Conectados → Reuniões Agendadas → Reagendadas → Reuniões Qualificadas.

### Melhorado
- **Dashboard SDR — Taxa de Conexão:** passa a usar "Em Prospecção" como base do cálculo (Prospecção → Conectado), substituindo a base de Novos Leads.
- **Dashboard SDR — Taxa de Agendamento:** passa a usar "Em Prospecção" como base (Prospecção → Agendado), substituindo a base de Novos Leads.
- **Dashboard SDR — Seção Conversão:** ampliada de 4 para 6 cards: Lead → Prospecção, Prospecção → Conectado, Conectado → Agendado, Lead → Agendado, Prospecção → Agendado e Agendado → Ganho.

---

## [1.7.29] — 14/05/2026

### Adicionado
- **Produtos — Desconto global:** novo campo de desconto aplicado sobre o total geral, com toggle R$ ou %, painel de edição colapsável e preview em tempo real antes de salvar.
- **Produtos — Desconto por produto:** campo de desconto no modo de edição de cada produto agora suporta R$ ou %, com toggle visual.
- **Produtos — Linha de desconto total:** nova linha consolidando a soma dos descontos por produto e o desconto global.
- **Motivo de perda:** opção "Terceirizam o serviço" adicionada nos três boards (Prospecção, Aquisição e Expansão).
- **Histórico — Agrupamento por tarefa:** eventos da mesma tarefa (criação, edição, conclusão, reabertura, exclusão) agrupados em um único card colapsável. Registros anteriores ficam ocultos por padrão e podem ser expandidos clicando em "X registros anteriores".

### Melhorado
- **Produtos:** campos de valor e desconto agora aceitam vírgula como separador decimal (centavos).

---

## [1.7.28] — 06/05/2026

### Adicionado
- **Boards — Importação em lote:** novo botão "Importar" abre um assistente de 3 etapas para criar múltiplos cards via planilha .xlsx. Baixe o modelo, preencha os dados e faça upload — clientes, contatos e cards são criados automaticamente no Lead Novo do board Prospecção. Inclui prévia dos dados antes de confirmar a importação.

---

## [1.7.27] — 05/05/2026

### Adicionado
- **Reunião Teams:** ao reagendar uma tarefa do tipo Reunião, o evento no calendário do Outlook é atualizado automaticamente.
- **Clientes — Busca por CNPJ:** ao preencher o CNPJ no cadastro de cliente, os dados da empresa são buscados automaticamente na Receita Federal (BrasilAPI) e preenchidos nos campos: Razão Social, Nome Fantasia, Email, Telefone, CNAE, Logradouro, Cidade, Estado e País.

### Melhorado
- **Tarefas:** o SDR responsável pelo card agora pode editar, reagendar e concluir qualquer tarefa dele, mesmo que outro usuário tenha criado.
- **Clientes — formulário:** campo CPF/CNPJ reposicionado no topo dos Dados Principais, ocupando largura total. Cidade, Estado e País agora ficam lado a lado na seção de Endereço.

---

## [1.7.26] — 04/05/2026

### Adicionado
- **Dashboard — filtro "Mês Passado":** novo período disponível no seletor de data das dashboards SDR e Vendedor, posicionado entre "Este Mês" e "Este Trimestre".
- **Dashboard SDR — Reuniões Qualificadas:** novo KPI exibindo reuniões agendadas pelo SDR que o vendedor compareceu e marcou como concluídas no período (sem no-show).

### Melhorado
- **Dashboard SDR — Reuniões Agendadas:** passa a contar todas as reuniões enviadas ao estágio Agendado no período, incluindo as que resultaram em no-show. A diferença entre Agendadas e Qualificadas reflete os no-shows.
- **Dashboard SDR — layout dos KPI cards:** reorganizado em 5 cards na primeira linha e 4 na segunda, com preenchimento correto em telas de tablet (igual ao layout do Vendedor).

---

## [1.7.25] — 30/04/2026

### Adicionado
- **Histórico do card — Descrição e Notas:** histórico de atividades agora exibe a descrição e as anotações da tarefa com rótulos "Descrição:" e "Notas:", quando preenchidos.

### Corrigido
- **Histórico do card — task_created/task_edited:** ao criar ou editar uma tarefa, a descrição agora é salva corretamente no metadata do histórico e passa a ser exibida.

---

## [1.7.24] — 29/04/2026

### Adicionado
- **Dashboard Vendedor — Pipeline por Etapa (Prospecção):** gráfico de pipeline por etapa agora permite alternar entre o board de Aquisição e o board de Prospecção via toggle. Ambos os boards são consultados de forma independente.
- **Dashboard Vendedor — card Ganhos:** novo KPI exibindo quantidade de deals ganhos no período pelo vendedor (com contagem do dia).

### Melhorado
- **Dashboard Vendedor — layout dos KPI cards:** na tela intermediária (tablet), os 5 cards da primeira linha se reorganizam em 3 + 2, com os 2 inferiores ocupando a largura total sem deixar espaço vazio.

---

## [1.7.23] — 27/04/2026

### Adicionado
- **Exportar Cards — Período de fechamento:** novo filtro de data de fechamento no modal de exportação, baseado em `won_at`/`lost_at`. Cards sem data de fechamento são excluídos automaticamente quando o filtro está ativo.
- **Exportar Cards — novas colunas:** planilha exportada agora inclui CNPJ da empresa, nome do contato, telefone, e-mail e produto(s) vinculado(s) ao card.
- **Kanban — filtro "Criado em":** novo filtro de período baseado na data de criação do lead (hoje, ontem, esta semana, este mês, este trimestre, este ano, personalizado). Usa o mesmo critério do filtro "Período de criação" da exportação, permitindo comparar os números diretamente.

### Melhorado
- **Kanban — filtros de data:** filtro "Entrou na etapa" (`entered_at`) e filtro "Criado em" (`created_at`) coexistem na barra de filtros e podem ser combinados.

### Corrigido
- **Exportar Cards — campo removido:** campo "Cliente (busca por nome)" removido do modal de exportação.
- **Exportar Cards — dados de empresa e contato:** backend agora carrega empresa, contato e produtos no modo lista, preenchendo corretamente as novas colunas da planilha.

---

## [1.7.22] — 27/04/2026

### Melhorado
- **Cliente — CNAE:** campo agora aceita texto livre (ex: 11.22-4-01), sem máscara ou restrição de caracteres.

### Corrigido
- **Vincular cliente:** busca por CNPJ formatado (ex: 08.857) agora funciona corretamente — antes só encontrava sem pontos e barras.

---

## [1.7.21] — 27/04/2026

### Melhorado
- **Foco — atividades pendentes:** clicar em qualquer área da linha da atividade expande ou recolhe os detalhes. Antes era necessário clicar exatamente na setinha à direita.

---

## [1.7.20] — 24/04/2026

### Melhorado
- **Dashboard Vendedor — Reuniões Realizadas:** KPI renomeado de "Reuniões Agendadas" para "Reuniões Realizadas".

### Corrigido
- **Card — botão Clonar:** clone agora sempre vai para a lista "Lead Novo" no board de Prospecção, independente da etapa de origem. Impede que o clone seja criado em Negócio Ganho, Negócio Perdido ou qualquer outra etapa intermediária.
- **Card — botão Clonar:** título do clone prefixado com `[CLONE]` para identificação imediata.
- **Card — botão Clonar:** botão ocultado quando o card está em Negócio Perdido.
- **Card — botão Clonar:** SDR e Vendedor não recebem mais erro 403 ao clonar cards fora da lista "Lead Novo" — a operação de clone ignora a restrição de criação por role.
- **Dashboard Vendedor — Atividades no Período:** admin/gerente visualizando "Todos os Vendedores" exibia atividades de SDRs misturadas. Corrigido para filtrar apenas atividades de usuários com role `salesperson`.

---

## [1.7.19] — 23/04/2026

### Adicionado
- **Aquisição — etapa "Aguardando Pedido":** nova etapa entre Negociação e Negócio Ganho para leads que já decidiram comprar e aguardam a formalização do pedido. Saída apenas pelos botões Ganho ou Perdido.
- **Dashboard Vendedor — gráficos de Atividades e Canais:** dois novos gráficos na dashboard do vendedor — "Atividades no Período" (por tipo: ligação, WhatsApp, e-mail, tarefa, etc.) e "Cards por Canal" (Inbound, Outbound, Indicação, Parcerias, Eventos, Base) — ambos filtrados pelo período selecionado.
- **Dashboard Vendedor — Reuniões Realizadas:** novo card KPI "Reuniões Agendadas" exibindo reuniões concluídas pelo vendedor no período (mesmo critério das atividades: apenas concluídas).
- **Card — botão Clonar:** novo botão no header do card que cria uma cópia na mesma lista, copiando resumo, cliente, contato, produto e datas de tracking de boards. Não copia atividades, anotações nem arquivos. Registra nota automática em ambos os cards.

### Melhorado
- **Aquisição — regra Diagnóstico e Proposta → Negociação:** além de proposta em PDF e follow-up pendente, agora é obrigatório preencher a **Data esperada de fechamento** antes de avançar.

### Corrigido
- **Dashboard SDR — Reuniões Recebidas:** No-Show marcado pelo vendedor (após o card sair do board de Prospecção) agora é corretamente excluído da contagem de reuniões do SDR. Antes, apenas No-Shows marcados enquanto o card ainda estava na lista "Agendado" eram descartados.

---

## [1.7.18] — 23/04/2026

### Melhorado
- **E-mail — envio individual (mala direta):** ao enviar um e-mail para múltiplos destinatários, cada pessoa recebe seu próprio e-mail separado, sem ver os demais. Antes era enviado um único e-mail com todos os endereços visíveis no campo "Para:".

### Adicionado
- **Foco — botão "Sem e-mail":** em atividades de e-mail pendentes, novo botão cinza permite concluir a task registrando que o e-mail do contato não foi encontrado. A task fica marcada como `is_valid: false` com nota `"E-mail não encontrado"` para análise futura.

---

## [1.7.17] — 22/04/2026

### Adicionado
- **Kanban — filtro de data de entrada na lista:** novo seletor de período no painel de filtros (hoje, ontem, esta semana, este mês, este trimestre, este ano, personalizado) que filtra cards pelo momento em que entraram na lista atual, com base no histórico `CardListHistory.entered_at`.

### Melhorado
- **Kanban — barra de filtros:** filtro "Todas as listas" removido; "Qualquer entrada" movido para antes de "Qualquer fechamento"; botão "Fechar" removido — a barra fica aberta enquanto há filtros ativos.

---

## [1.7.16] — 22/04/2026

### Melhorado
- **Kanban — carregamento progressivo:** cards buscados de 100 em 100 com indicador de progresso no header ("Carregando cards… X/Y"). O board renderiza imediatamente após carregar listas; os demais cards chegam em background sem travar a UI. Boards grandes (~960 cards) ficam navegáveis em segundos.
- **Backend — filtro automático por role:** SDRs recebem apenas os cards onde são o SDR vinculado (`sdr_id`); Vendedores recebem apenas os cards onde são o responsável (`assigned_to_id`). Elimina tráfego desnecessário de dados que não seriam exibidos.

### Adicionado
- **Anotações — "Ver mais":** ao abrir um card com mais de 30 anotações, um botão "Ver mais X anotações" aparece ao fim da lista e carrega o histórico completo sob demanda, sem impactar a velocidade de carregamento inicial.

---

## [1.7.15] — 22/04/2026

### Melhorado
- **Calendário — filtro por mês visível:** atividades buscadas apenas para o intervalo do grid exibido (início da 1ª semana → fim da última semana do mês). Antes carregava todo o histórico sem filtro de data. Navegar entre meses refaz a busca com o novo intervalo automaticamente.
- **Kanban — recarregamento seletivo:** criar ou editar um card agora recarrega apenas os cards, sem recarregar board e listas. O evento de NoShow (`crm:card-moved`) também usa a rota mais leve. Reduz até 3× o volume de requisições por ação.
- **CardDetails — limites em atividades e notas:** histórico limitado a 30 atividades recentes (antes 50); notas limitadas a 30 mais recentes com contagem total. Cards com centenas de anotações carregam significativamente mais rápido.
- **Backend — N+1 eliminado no Kanban:** listas dos cards pré-carregadas em uma única query antes do loop de resposta, eliminando 1 query por card no modo completo.

---

## [1.7.14] — 17/04/2026

### Adicionado
- **Atividade E-mail — botão "Já enviado":** atividades do tipo E-mail no Foco agora exibem dois botões: "Enviar E-mail" (abre o compositor) e "Já enviado" (conclui a atividade diretamente, para quando o e-mail foi enviado por fora do sistema).

### Melhorado
- **Regras de avanço — Lead Novo → Prospecção:** removida a obrigatoriedade de nome, e-mail, cargo e área do contato nesta etapa. Agora exige apenas o contato vinculado. Os dados detalhados do contato passam a ser validados em Conectado → Agendado.
- **Regras de avanço — Prospecção → Conectado:** evidência de contato agora aceita qualquer atividade concluída (ligação, WhatsApp ou e-mail), não apenas ligação VOIP ou tarefa de ligação.
- **Regras de avanço — Conectado → Agendado:** adicionada validação de nome, e-mail, cargo e área do contato. Validação de reunião obrigatória agora considera produto "bafômetro" (antes era "Phoebus").

### Corrigido
- **Criação de atividade — tipo obrigatório:** nenhum tipo vem pré-selecionado ao abrir o formulário. O usuário deve escolher explicitamente (Ligação, Tarefa, WhatsApp, etc.) antes de salvar, evitando registros incorretos por esquecimento.
- **Filtro de SDR no Kanban — limpar filtros:** ao clicar em "Limpar filtros", o SDR volta automaticamente para o próprio filtro em vez de ficar em "Todos os SDRs" sem conseguir se reselecionar. Filtro permanece travado no próprio ID para SDRs, impedindo visualizar leads de outros SDRs.

---

## [1.7.13] — 16/04/2026

### Corrigido
- **Kanban — filtro de status:** ao selecionar "Ganhos", "Perdidos" ou "Todos" no Kanban, os cards correspondentes agora são carregados corretamente. Antes os cards ganhos/perdidos nunca apareciam pois eram sempre excluídos na busca inicial, independente do filtro selecionado.

---

## [1.7.12] — 16/04/2026

### Corrigido
- **NoShow — pipeline atualiza sem F5 (Kanban):** após marcar uma reunião como No-Show, o card é movido visualmente para a lista "Reagendamento" no Kanban em tempo real, sem necessidade de recarregar a página.
- **NoShow — pipeline atualiza sem F5 (CardDetails):** a barra de etapas dentro do próprio card também reflete a nova posição imediatamente após o No-Show, sem necessidade de F5.
- **NoShow — trigger de automação removido:** eliminada chamada `automationService.trigger(ID 12)` que era redundante (o endpoint `/noshow` já move o card) e estava hardcoded sem vínculo com automações cadastradas no sistema.
- **Dashboard — Reuniões Agendadas não conta No-Show:** cards cujas reuniões foram marcadas como No-Show são excluídos da métrica de reuniões agendadas (ranking de SDRs, total de reuniões recebidas e evolução mensal). A reunião reschdulada, se criar um card diferente, continua contando normalmente.

---

## [1.7.11] — 16/04/2026

### Adicionado
- **Edição de tipo de atividade:** no modo de edição de uma atividade no Foco, agora é possível alterar o tipo (Ligação, WhatsApp, E-mail, Tarefa, Follow Up, Prazo, Almoço, LinkedIn, Outro) sem precisar deletar e recriar a atividade.

### Melhorado
- **Kanban:** board agora carrega apenas cards ativos, excluindo ganhos e perdidos. Redução de ~96% no volume de dados (ex: board de Aquisição passou de 4.344 para ~191 cards), tornando o carregamento muito mais rápido.

---

## [1.7.10] — 15/04/2026

### Corrigido
- **NoShow:** o card agora é movido corretamente para a lista "Reagendamento" do board atual. Antes a movimentação falhava silenciosamente por depender de uma automação hardcoded (ID 12) que não existia, e a busca da lista não filtrava pelo board correto.

### Melhorado
- **NoShow:** após confirmar, a página recarrega automaticamente para refletir a nova posição do card no pipeline.

---

## [1.7.9] — 15/04/2026

### Adicionado
- **Horário por etapa na cadência:** ao configurar um template, cada etapa agora tem campo de horário (HH:MM). A task gerada automaticamente é agendada para o horário definido — permitindo separar atividades de manhã das de tarde.

---

## [1.7.8] — 15/04/2026

### Adicionado
- **Integração e-mail + cadência:** atividades do tipo E-mail criadas pela cadência aparecem no Foco com botão "Enviar E-mail". Ao clicar, o compositor abre diretamente (sem trocar de aba) e o envio conclui a tarefa automaticamente avançando a cadência.
- **Tipo E-mail no formulário de criação rápida:** agora é possível criar atividades de e-mail manualmente pelo formulário rápido no card.

### Melhorado
- **Compositor de e-mail:** modal abre instantaneamente — e-mails do contato são buscados em background com indicador de carregamento, sem travar a interface.

---

## [1.7.7] — 15/04/2026

### Corrigido
- **Indicador "Parado 3d+":** agora qualquer movimentação no histórico conta — mudança de etapa, tarefa criada/concluída ou anotação. Antes, apenas tarefas e notas eram consideradas, ignorando mudanças de etapa recentes.
- **Cards recém-adicionados ao board** nunca entram na contagem de parados, pois a entrada na etapa já conta como movimentação.

---

## [1.7.6] — 14/04/2026

### Adicionado
- **Novo tipo de atividade LinkedIn**: disponível ao criar atividades no card, com ícone e cor azul-céu em todo o sistema.
- **Conclusão Válida / Não Válida**: o botão "Concluir" foi substituído por dois botões — **Válido** (atividade realizada com sucesso) e **Não Válido** (tentativa sem resultado, ex: ligação não atendida). Ambos concluem a atividade e avançam a cadência normalmente. Gamificação pontua apenas para conclusões válidas. Badge diferenciado exibe "Concluída — Válida" ou "Concluída — Não Válida".

---

## [1.7.5] — 14/04/2026

### Corrigido
- **Seção Foco (card):** horário da atividade agora é exibido junto à data — ex: `14/04/2026 09:00` em vez de apenas `14 abr.`
- **Dashboard — Atividades no Período:** contagem corrigida para considerar apenas atividades **concluídas**, usando a data de conclusão (`completed_at`) em vez da data de criação. Anteriormente atividades pendentes e não concluídas entravam na contagem.

---

## [1.7.4] — 14/04/2026

### Adicionado
- **Sistema de Cadência Individual por Lead**: admin/gerente configura templates de cadência em Configurações → Cadências (etapas com tipo de atividade, título, descrição, prioridade e dias úteis de prazo). SDR/Vendedor inicia a cadência no card e as atividades são criadas automaticamente conforme cada etapa é concluída.
- Suporte a **pausar, retomar e cancelar** cadência: pausar suspende a criação automática; retomar cria a próxima atividade imediatamente (sem duplicatas); cancelar mantém as tarefas já criadas.
- Indicador visual de progresso da cadência no card: barra de progresso, etapa atual, badge de status (Ativa / Pausada / Concluída).
- Migração: tabelas `cadence_templates`, `cadence_steps`, `card_cadences` e coluna `card_cadence_id` em `card_tasks`.

### Melhorado
- Módulo "Cadências" (disparo de atividades em lote) renomeado para **"Disparo em Lote"** para diferenciar do novo sistema de cadência individual.

---

## [1.7.3] — 14/04/2026

### Adicionado
- Novo tipo de atividade **WhatsApp** disponível ao criar atividades — ícone e cor verde esmeralda em todo o sistema.

### Melhorado
- Calendário (aba Outlook): botão `+ Agendar` agora exibe `+ Agendar Reunião` em roxo e redireciona direto para a aba Reuniões, criando o evento no Teams automaticamente.

---

## [1.7.2] — 14/04/2026

### Corrigido
- Etiqueta "Parado 3d+" não aparece mais em cards sem histórico (recém criados ou importados). Agora só marca como parado cards que já tiveram pelo menos uma atividade ou anotação registrada.

---

## [1.7.1] — 13/04/2026

### Melhorado
- "Parado 3d+" e "Parado 7d+" recalculados: considera atividades registradas e anotações criadas no período, não mais o tempo na mesma etapa.
- Histórico do card: horário exibido ao lado da data em todos os eventos.
- Abas do card: scroll horizontal habilitado no desktop quando a janela é estreita.

### Corrigido
- Seletor de tipo de atividade exibia coluna vazia após remoção — grid ajustado para 4 colunas.

---

## [1.7.0] — 13/04/2026

### Adicionado
- Integração completa com Microsoft Teams: reunião criada no CRM gera evento no Outlook e link Teams automaticamente.
- Login com Microsoft 365 (SSO) via OAuth2.
- Seção de Calendário Outlook no card para visualizar eventos do usuário.

---

## [1.6.11] — versões anteriores

Versões anteriores não foram documentadas neste arquivo.
