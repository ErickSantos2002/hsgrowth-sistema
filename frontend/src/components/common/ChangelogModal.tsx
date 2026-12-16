import { Wrench, Sparkles, Zap, X } from "lucide-react";

/**
 * Tipos de entrada do changelog
 * - feature: nova funcionalidade
 * - fix: correção de bug
 * - improvement: melhoria em algo existente
 */
type EntryType = "feature" | "fix" | "improvement";

interface ChangelogEntry {
  type: EntryType;
  text: string;
}

interface ChangelogVersion {
  version: string;
  date: string;
  entries: ChangelogEntry[];
}

/**
 * Histórico de versões em linguagem acessível para todos os usuários.
 * Novas versões devem ser adicionadas no início da lista.
 */
const CHANGELOG: ChangelogVersion[] = [
  {
    version: "1.11.47",
    date: "16/12/2026",
    entries: [
      { type: "fix", text: "Liberação de CNPJ do parceiro: o histórico da oportunidade não mostra mais com quem o CNPJ estava." },
    ],
  },
  {
    version: "1.11.46",
    date: "15/12/2026",
    entries: [
      { type: "feature", text: "Card ou oportunidade parado agora bloqueia o CNPJ: para cadastrar, peça liberação." },
      { type: "feature", text: "Parceiro pode pedir liberação de CNPJ pela Nova Oportunidade." },
      { type: "feature", text: "Aba Liberações com pedidos de Vendas e Parceiros, com filtro." },
    ],
  },
  {
    version: "1.11.45",
    date: "15/12/2026",
    entries: [
      { type: "feature", text: "Parcerias: parceiro Ativo (aceitou os termos) e Ativado (usou o canal) separados; o Ativado muda sozinho." },
      { type: "feature", text: "Parceiro Perdido com motivo, e Reabrir (só admin e gerente)." },
      { type: "feature", text: "Card do parceiro com um Salvar só, que aparece quando há alteração, e aviso ao sair sem salvar." },
      { type: "feature", text: "Equipe e Acessos ao CRM juntos no bloco Equipe do card do parceiro." },
      { type: "feature", text: "Alerta de parceiro ativo há 30 dias sem oportunidade; dashboard com parceiros ativos e ativados." },
    ],
  },
  {
    version: "1.11.44",
    date: "15/12/2026",
    entries: [
      {
        type: "fix",
        text: "Parcerias: as listas dos cadastros de parceiro e oportunidade não ficam mais cortadas na borda do modal ou do card.",
      },
      {
        type: "fix",
        text: "Região e Setores: passar o mouse em \"N selecionados\" mostra quais são.",
      },
    ],
  },
  {
    version: "1.11.43",
    date: "15/12/2026",
    entries: [
      {
        type: "feature",
        text: "Parcerias: UF, Segmento (pelo Setor), Tipo, Origem, Região e Setores em que atua agora são listas.",
      },
      {
        type: "feature",
        text: "Nova Oportunidade: a empresa é preenchida pela Receita depois do Consultar.",
      },
      {
        type: "feature",
        text: "Novo Parceiro: CNPJ obrigatório e Responsável H&S no cadastro.",
      },
      {
        type: "feature",
        text: "Card do parceiro: os contadores da aba Oportunidades abrem a lista.",
      },
    ],
  },
  {
    version: "1.11.42",
    date: "14/12/2026",
    entries: [
      {
        type: "fix",
        text: "Informação de contato: os botões de ação de cada pessoa ocupam a largura toda da faixa.",
      },
    ],
  },
  {
    version: "1.11.41",
    date: "10/12/2026",
    entries: [
      {
        type: "fix",
        text: "Informação de contato: menu de cada pessoa não fica mais cortado e a seção não fecha a cada alteração.",
      },
      {
        type: "fix",
        text: "Card ganho/perdido: dá para abrir cada pessoa e ver os contatos.",
      },
    ],
  },
  {
    version: "1.11.40",
    date: "10/12/2026",
    entries: [
      {
        type: "feature",
        text: "Vendas: Informação de contato em lista — Pessoa 1, 2, 3… com o check Responsável.",
      },
      {
        type: "feature",
        text: "Para ir para Agendado: ao menos 1 responsável com nome, e-mail, cargo e área.",
      },
      {
        type: "feature",
        text: "Discador \"Para quem ligar?\": escolhe a pessoa e depois o número.",
      },
      {
        type: "feature",
        text: "Convite de reunião, lembretes e e-mail vão para os responsáveis.",
      },
    ],
  },
  {
    version: "1.11.39",
    date: "08/12/2026",
    entries: [
      {
        type: "feature",
        text: "Serviços e Cobrança: novo motivo de perda \"Aparelho em garantia\".",
      },
      {
        type: "feature",
        text: "Dashboard: o Ranking Vendedores mostra o Total no fim — soma do valor e dos negócios fechados.",
      },
      {
        type: "feature",
        text: "Serviços: trocar o número da proposta no card confere com o GestorHS e corrige a caixa. Se o GestorHS recusar, o motivo aparece na tela.",
      },
      {
        type: "fix",
        text: "Serviços: card com a caixa já finalizada no GestorHS agora consegue dar Ganho — aparece o aviso de que a caixa já foi finalizada lá.",
      },
    ],
  },
  {
    version: "1.11.38",
    date: "04/12/2026",
    entries: [
      {
        type: "feature",
        text: "Serviços e Cobrança: admin pode reverter um Ganho dado por engano. O card volta para a etapa anterior e sai da contagem do dashboard.",
      },
    ],
  },
  {
    version: "1.11.37",
    date: "30/11/2026",
    entries: [
      {
        type: "improvement",
        text: "Consulta de CNPJ: a aba Liberações agora mostra o número de pedidos esperando decisão, igual ao do menu.",
      },
      {
        type: "improvement",
        text: "Usuários: a lista agora aparece em ordem alfabética pelo nome.",
      },
    ],
  },
  {
    version: "1.11.36",
    date: "27/11/2026",
    entries: [
      {
        type: "fix",
        text: "Reunião por vídeo: ao remarcar a reunião, o link do cliente não aparece mais como expirado. Entrar na sala antes da hora e sair também não encerra mais a reunião: o link vale até o fim do horário marcado.",
      },
      {
        type: "fix",
        text: "Reunião por vídeo: a tela de entrada do cliente mostrava o horário da reunião 3 horas adiantado. Agora mostra o horário de Brasília.",
      },
    ],
  },
  {
    version: "1.11.35",
    date: "26/11/2026",
    entries: [
      {
        type: "improvement",
        text: "Resgatar card perdido e clonar card: quando o CNPJ está com outro vendedor ou com um parceiro, o vendedor e o SDR agora pedem a liberação ao gerente pela própria janela, com o motivo. Ao liberar, o card é criado em Lead Novo e você recebe o aviso no sino.",
      },
    ],
  },
  {
    version: "1.11.34",
    date: "24/11/2026",
    entries: [
      {
        type: "improvement",
        text: "Cobrança: o Resumo do card agora tem o Número da proposta, como no Serviço. Ele passa a ser obrigatório para avançar de Proposta para Operações, e o anexo da proposta fica opcional.",
      },
    ],
  },
  {
    version: "1.11.33",
    date: "23/11/2026",
    entries: [
      {
        type: "improvement",
        text: "Consulta de CNPJ: a aba Liberações agora tem paginação, com 10 pedidos por página.",
      },
    ],
  },
  {
    version: "1.11.32",
    date: "19/11/2026",
    entries: [
      {
        type: "feature",
        text: "Vendas: quando a trava de CNPJ bloqueia, o vendedor ou SDR pode pedir a liberação ao gerente, explicando o motivo. O card só é criado quando o gerente liberar.",
      },
      {
        type: "feature",
        text: "Consulta de CNPJ: nova aba Liberações. Admin e gerente liberam ou recusam os pedidos (com aviso no sino e contador no menu); o vendedor acompanha os próprios pedidos.",
      },
    ],
  },
  {
    version: "1.11.31",
    date: "19/11/2026",
    entries: [
      {
        type: "feature",
        text: "Parcerias: o Novo Parceiro do board de Aquisição agora cadastra também hunter (aba Hunter), já com o login, por convite ou senha inicial. Admin e gerente podem cadastrar.",
      },
    ],
  },
  {
    version: "1.11.30",
    date: "18/11/2026",
    entries: [
      {
        type: "fix",
        text: "Envio de e-mail pelo card: com vários destinatários e anexos a tela dava \"Erro\" com o e-mail já enviado. Agora envia para todos ao mesmo tempo, espera mais e, se não conseguir confirmar, avisa para conferir a lista antes de reenviar.",
      },
      {
        type: "fix",
        text: "Envio de e-mail pelo card: quando o e-mail falha só para parte dos destinatários, a tela avisa para quem falhou, e a atividade registra só quem recebeu.",
      },
    ],
  },
  {
    version: "1.11.29",
    date: "17/11/2026",
    entries: [
      {
        type: "improvement",
        text: "Dashboard de Parcerias no padrão dos outros dashboards: visão geral, evolução das vendas dos últimos 6 meses, pipeline por etapa, conversão (fechamento, elegibilidade e tempo até o ganho) e Atenção · Riscos.",
      },
      {
        type: "feature",
        text: "Riscos do Dashboard de Parcerias: proteção do CNPJ caindo em até 3 dias e atividades vencidas; para a H&S, também ganho a confirmar, elegibilidade em análise e convites sem ativação. Clique no card para ver a lista.",
      },
    ],
  },
  {
    version: "1.11.28",
    date: "16/11/2026",
    entries: [
      {
        type: "fix",
        text: "Card de Vendas: o vendedor não conseguia reabrir o próprio card perdido quando o SDR do card tinha perdas antigas da mesma empresa. Agora essas perdas da mesma dupla não bloqueiam.",
      },
    ],
  },
  {
    version: "1.11.27",
    date: "16/11/2026",
    entries: [
      {
        type: "fix",
        text: "Card de Vendas: vincular uma empresa cujo CNPJ está com outro vendedor ou parceiro ficava em \"Carregando...\" para sempre. Agora abre a janela da justificativa para admin e gerente.",
      },
    ],
  },
  {
    version: "1.11.26",
    date: "16/11/2026",
    entries: [
      {
        type: "feature",
        text: "Parcerias: alertas por sino e e-mail — 3 dias antes de uma oportunidade perder a proteção do CNPJ e no dia em que perde, e convite de empresa ou hunter sem ativação nos dias 23 e 30.",
      },
      {
        type: "feature",
        text: "Configurações → Notificações: seção Parcerias para ligar ou desligar cada alerta.",
      },
    ],
  },
  {
    version: "1.11.25",
    date: "13/11/2026",
    entries: [
      {
        type: "feature",
        text: "Vendas: o vendedor não cria nem reabre card com CNPJ que outro vendedor está trabalhando (em negociação, compra recente ou perda recente, as mesmas regras da Consulta de CNPJ). O próprio card e os leads automáticos não contam; admin e gerente liberam com justificativa, que fica no histórico do card.",
      },
      {
        type: "feature",
        text: "Configurações → Consulta de CNPJ (admin): prazos de proteção, compra e perda recente, consultas por dia e liga/desliga da trava entre vendedores.",
      },
    ],
  },
  {
    version: "1.11.24",
    date: "13/11/2026",
    entries: [
      {
        type: "improvement",
        text: "Parcerias: empresa e contato completos na oportunidade. Cidade, UF, nome, telefone e e-mail do contato passam a ser obrigatórios (vão para Clientes e Pessoas), com explicação do que escrever em cada campo. Na indicação, o telefone do contato também é obrigatório.",
      },
      {
        type: "improvement",
        text: "Parcerias: a Qualificação do parceiro (status e onboarding) passa a ser alterada só por admin e gerente, e mostra o hunter responsável quando a empresa veio por indicação.",
      },
      {
        type: "improvement",
        text: "Consulta de CNPJ e filtros: frase do amarelo mais clara, lista dos filtros mostra o nome inteiro e \"Todos os status\" no Pipeline.",
      },
    ],
  },
  {
    version: "1.11.23",
    date: "13/11/2026",
    entries: [
      {
        type: "feature",
        text: "Filtros nos boards de Parcerias, como nos boards de Serviços: na Aquisição, por empresa ou hunter, quem indicou, responsável H&S e qualificação; no Pipeline, por parceiro, rede de um hunter, vendedor, status, elegibilidade, ganho, UF e datas.",
      },
      {
        type: "improvement",
        text: "Consulta de CNPJ explica o resultado: botão \"Como funciona\" e \"?\" com as regras do Livre, Bloqueado e Para análise, e o porquê de cada resultado (por exemplo, outra unidade da mesma empresa em negociação).",
      },
      {
        type: "improvement",
        text: "Parceiro e hunter: menu na ordem Dashboard, Boards (Parcerias), Consulta de CNPJ, Indicações, Comissões e Configurações, com a tela dos dois boards. No card do parceiro, as etapas das oportunidades ficam numa faixa só.",
      },
    ],
  },
  {
    version: "1.11.22",
    date: "13/11/2026",
    entries: [
      {
        type: "improvement",
        text: "Oportunidade de parceria: preço do aparelho travado na tabela e desconto só de 0%, 2%, 4% ou 6%. Ao escolher o desconto, o parceiro e o hunter já veem quanto vai ser a comissão deles.",
      },
      {
        type: "improvement",
        text: "Comissão de venda calculada sobre o preço cheio: cada ponto de desconto tira meio ponto da comissão de quem vendeu. A comissão do hunter pela indicação e a ativação não mudam com o desconto.",
      },
      {
        type: "feature",
        text: "Calibrações mostram, para cada aparelho vendido, as 2 renovações previstas (12 e 24 meses após o ganho) com data e valor, avisando quando estão chegando.",
      },
      {
        type: "feature",
        text: "Em Comissões, a empresa e o hunter têm o quadro \"Desconto × sua remuneração\"; em Configurações, a venda própria do hunter e a anuidade de referência ficaram separadas.",
      },
    ],
  },
  {
    version: "1.11.21",
    date: "13/11/2026",
    entries: [
      {
        type: "improvement",
        text: "Hunter e Parceiro passam a ser criados em Usuários (modal Novo Usuário), com convite por e-mail ou senha inicial. Bloquear/desbloquear o hunter fica na edição do usuário.",
      },
      {
        type: "improvement",
        text: "Termos e Comissões viraram abas de Configurações. O Financeiro vê a aba Comissões só para leitura.",
      },
      {
        type: "improvement",
        text: "Telas de Parcerias no padrão do CRM: Comissões, Indicações, Dashboard, Consulta de CNPJ e Configurações com o mesmo cabeçalho, tabelas paginadas de 10 em 10, cards de resumo e ações em botões de ícone.",
      },
      {
        type: "feature",
        text: "Calibrações agrupadas por aparelho, mostrando quantas das 2 recorrências com comissão já foram usadas e, em cada calibração, a ordem, a data, o valor e se a comissão está Pendente ou Paga.",
      },
      {
        type: "fix",
        text: "Busca de clientes por CPF/CNPJ encontra também os cadastrados com pontuação quando você digita só os números.",
      },
    ],
  },
  {
    version: "1.11.20",
    date: "12/11/2026",
    entries: [
      {
        type: "feature",
        text: "Dashboard de Parcerias: o hunter vê a carteira de empresas indicadas (vendas, valor, última venda, empresas paradas, prazo de indicação, comissões Pendente (a pagar) e Pago, e as vendas da carteira); a empresa vê as vendas por vendedor, as unidades indicadas e as comissões; o vendedor do parceiro vê só as próprias vendas.",
      },
      {
        type: "feature",
        text: "Visão da H&S com filtros por período, hunter e empresa, ranking de empresas e de hunters, empresas paradas e totais de comissão (com filtro, são as comissões recebidas pelos parceiros filtrados). Os filtros funcionam para o Financeiro. Admin e gerente em Dashboard → Parcerias; os demais em Parcerias → Dashboard.",
      },
      {
        type: "improvement",
        text: "Valor vendido considera produtos menos desconto, sem frete, e só vendas com ganho confirmado; locação não conta. Empresa parada leva em conta também a atividade nas oportunidades.",
      },
    ],
  },
  {
    version: "1.11.19",
    date: "11/11/2026",
    entries: [
      {
        type: "feature",
        text: "Comissões do Programa de Parceiros: geradas quando o Financeiro confirma o ganho — venda própria, indicação (por prazo), bônus na 1ª venda e calibração lançada pelo Financeiro.",
      },
      {
        type: "feature",
        text: "Nova tela Comissões: Minhas comissões, A pagar (com PIX, marcar como pago e exportar CSV) e todos os lançamentos, além da configuração dos percentuais.",
      },
      {
        type: "improvement",
        text: "Vendas confirmadas antes desta versão não contam como 1ª venda; o prazo e o bônus só começam a contar depois que a H&S preencher os percentuais.",
      },
      {
        type: "improvement",
        text: "Com o ganho confirmado, produtos, desconto e modalidade ficam travados; desfaça o ganho para alterar. Parceiro bloqueado não tem ganho confirmado nem calibração lançada.",
      },
    ],
  },
  {
    version: "1.11.18",
    date: "11/11/2026",
    entries: [
      {
        type: "feature",
        text: "Parcerias: novo perfil de Hunter (pessoa ou empresa), cadastrado pela H&S, e indicação de empresas por hunters e por empresas parceiras.",
      },
      {
        type: "feature",
        text: "Termos do Programa de Parceiros: o aceite ativa a empresa na hora, e a gestão publica novas versões na tela Termos.",
      },
      {
        type: "feature",
        text: "Parcerias: bloquear e desbloquear parceiro, com chave PIX, CPF e \"Indicado por\" no cadastro. Quem indicou acompanha a empresa indicada só para leitura.",
      },
      {
        type: "improvement",
        text: "Aquisição de Parceiros agora tem 4 situações (Potencial, Convidado, Ativado, Bloqueado), sem arrastar cards.",
      },
      {
        type: "improvement",
        text: "Parceiros trabalham só com venda: a locação não aparece mais para eles.",
      },
      {
        type: "improvement",
        text: "Segurança: PIX e CPF só aparecem para quem precisa, e o IP do aceite e do login é registrado com mais confiança.",
      },
    ],
  },
  {
    version: "1.11.17",
    date: "09/11/2026",
    entries: [
      {
        type: "feature",
        text: "Parcerias: novo perfil de vendedor do parceiro, que vê só as próprias oportunidades, e o dono do parceiro cadastra os logins da equipe.",
      },
      {
        type: "feature",
        text: "Novos logins por convite por e-mail (com link para copiar) ou com senha inicial, que deve ser trocada no primeiro acesso.",
      },
      {
        type: "feature",
        text: "Login: \"Esqueci minha senha\" envia um e-mail com o link para definir uma nova senha.",
      },
      {
        type: "fix",
        text: "Configurações: trocar a senha funciona para todos os perfis, e parceiros e Financeiro conseguem salvar o perfil.",
      },
      {
        type: "fix",
        text: "Login: o e-mail não diferencia maiúsculas de minúsculas e os erros do login Microsoft aparecem na tela.",
      },
      {
        type: "improvement",
        text: "Segurança: trocar ou redefinir a senha encerra as sessões antigas.",
      },
      {
        type: "improvement",
        text: "Segurança: a redefinição de senha pelo admin obriga a troca no próximo acesso, a senha mínima passa a 8 caracteres e login de parceiro não aceita e-mail da Health & Safety.",
      },
      {
        type: "improvement",
        text: "Acessos: o convite pendente mostra a data em que expira.",
      },
      {
        type: "fix",
        text: "Login com nome de 1 ou 2 letras não quebra mais a tela.",
      },
    ],
  },
  {
    version: "1.11.16",
    date: "09/11/2026",
    entries: [
      {
        type: "improvement",
        text: "Parcerias: na Consulta de CNPJ, a consulta e o histórico ficam juntos, com 10 consultas por página e a paginação sempre à mostra.",
      },
    ],
  },
  {
    version: "1.11.15",
    date: "05/11/2026",
    entries: [
      {
        type: "feature",
        text: "Clientes, Pessoas, Produtos (Vendas e equipamentos de Serviço) e Serviços: botão \"Ver\" (olhinho) para consultar o cadastro sem precisar abrir a edição.",
      },
      {
        type: "fix",
        text: "Parcerias: a razão social do parceiro vai para o campo \"Empresa\" do Cliente ligado (antes ia para Nome Fantasia).",
      },
      {
        type: "fix",
        text: "Clientes: a busca acha pelo CPF/CNPJ com ou sem pontuação, e o documento já abre com máscara ao editar.",
      },
    ],
  },
  {
    version: "1.11.14",
    date: "05/11/2026",
    entries: [
      {
        type: "improvement",
        text: "CNPJ com letras (novo formato da Receita) aceito em todo o CRM: cadastro de Clientes, consulta na Receita, cards, buscas, importação e PDF da proposta.",
      },
      {
        type: "fix",
        text: "Parcerias: os e-mails seguem a mesma regra do cadastro de Pessoas; um e-mail de domínio reservado não trava mais a Pessoa ligada à oportunidade.",
      },
    ],
  },
  {
    version: "1.11.13",
    date: "05/11/2026",
    entries: [
      {
        type: "feature",
        text: "Pipeline de Parceiros: a empresa e o contato da oportunidade viram o mesmo Cliente e a mesma Pessoa de Vendas (achados pelo CNPJ ou criados), atualizados pela equipe do parceiro.",
      },
      {
        type: "feature",
        text: "Clientes e Pessoas: histórico de alterações no cadastro, com quem mudou, quando e o que era antes (inclusive o que veio pela Parceria).",
      },
    ],
  },
  {
    version: "1.11.12",
    date: "04/11/2026",
    entries: [
      {
        type: "fix",
        text: "Aquisição de Parceiros: o Salvar da Qualificação não trava mais por causa de um dado antigo de outro campo (ex.: telefone curto).",
      },
      {
        type: "improvement",
        text: "Pipeline de Parceiros: a seção Elegibilidade já abre quando há elegibilidade em análise ou ganho a confirmar.",
      },
    ],
  },
  {
    version: "1.11.11",
    date: "04/11/2026",
    entries: [
      {
        type: "feature",
        text: "Aquisição de Parceiros: aba \"Contrato\" com a data e o contrato assinado, exigidos para passar de Formalização para Onboarding.",
      },
      {
        type: "feature",
        text: "Pipeline de Parceiros: o Ganho marcado pelo parceiro fica a confirmar até admin, gerente ou Financeiro confirmar; negado, volta para Aguardando Pedido.",
      },
      {
        type: "improvement",
        text: "Pipeline de Parceiros: a elegibilidade não trava mais o Novo Lead e pode ser validada em qualquer etapa, até depois do Ganho.",
      },
    ],
  },
  {
    version: "1.11.10",
    date: "04/11/2026",
    entries: [
      {
        type: "fix",
        text: "Notificações: só o admin cria aviso na mão.",
      },
      {
        type: "fix",
        text: "Parcerias: o parceiro não lê a justificativa da gestão no histórico; voltar de Ativado para Ativação funciona; reordenar em Perdido mantém o motivo; valores gigantes dão mensagem clara.",
      },
      {
        type: "fix",
        text: "Produtos: a opção \"Liberado para parceiros\" aparecia duas vezes.",
      },
      {
        type: "improvement",
        text: "Pipeline de Parceiros: oportunidade encerrada tem produtos e valores travados para quem não é da gestão; parceiro em Perdido não registra oportunidade; o parceiro não altera atividade lançada pela H&S.",
      },
      {
        type: "improvement",
        text: "CNPJ com letras (formato novo da Receita) aceito em Parcerias; em Vendas, o bloqueio pelo parceiro vale só enquanto ele está negociando.",
      },
    ],
  },
  {
    version: "1.11.9",
    date: "03/11/2026",
    entries: [
      {
        type: "feature",
        text: "Pipeline de Parceiros: seção Produtos na oportunidade, como a de Serviços — preço, desconto por linha em R$ ou %, desconto geral, frete e valor do negócio.",
      },
      {
        type: "feature",
        text: "Produtos: opção \"Liberado para parceiros\". Só os produtos marcados (hoje, o Phoebus) entram nas oportunidades dos parceiros.",
      },
    ],
  },
  {
    version: "1.11.8",
    date: "03/11/2026",
    entries: [
      {
        type: "improvement",
        text: "Aquisição de Parceiros: o card do parceiro conta só as oportunidades abertas (fora Ganho e Perdido).",
      },
    ],
  },
  {
    version: "1.11.7",
    date: "03/11/2026",
    entries: [
      {
        type: "improvement",
        text: "Boards de Parcerias: cards no padrão de Vendas e Serviço, com a situação das atividades (atrasada, para hoje, futura), mais informações e a mesma altura para todos.",
      },
      {
        type: "improvement",
        text: "Detalhe do parceiro e da oportunidade: as seções abrem fechadas.",
      },
    ],
  },
  {
    version: "1.11.6",
    date: "03/11/2026",
    entries: [
      {
        type: "improvement",
        text: "Consulta de CNPJ: cards de KPI no topo (consultas de hoje, últimos 30 dias, livres e bloqueadas), paginação padrão no histórico e filtros do mesmo tamanho.",
      },
    ],
  },
  {
    version: "1.11.5",
    date: "03/11/2026",
    entries: [
      {
        type: "feature",
        text: "Parcerias: Consulta de CNPJ em semáforo. Antes de registrar uma oportunidade, o parceiro vê se a empresa está livre, com outra unidade em negociação ou bloqueada (em negociação, compra recente ou perdida há pouco). A página Consulta de CNPJ fica no menu para parceiros, vendedores e SDRs, com histórico para admin e gerente.",
      },
      {
        type: "improvement",
        text: "Vendas: o card cujo CNPJ está com um parceiro mostra uma faixa amarela, e vendedor e SDR não conseguem criar ou vincular um card com esse CNPJ sem o gerente.",
      },
      {
        type: "improvement",
        text: "Parcerias: o vendedor escolhido como Responsável H&S (quem treina e faz o onboarding) passa a ver no board os parceiros dele e as oportunidades desses parceiros. O Responsável H&S é opcional: com \"Nenhum\", o parceiro fica só com a gestão.",
      },
    ],
  },
  {
    version: "1.11.4",
    date: "30/10/2026",
    entries: [
      {
        type: "improvement",
        text: "Parcerias: o detalhe do parceiro e o da oportunidade ganham as mesmas abas do card de Serviço: Atividade (adicionar, Foco e Histórico), Anotações (com imagem colada) e Arquivos.",
      },
      {
        type: "fix",
        text: "Parcerias: os formulários conferem o que é digitado. CNPJ e telefone ganham máscara e só aceitam números, o e-mail precisa ser válido e todos os campos têm limite de caracteres.",
      },
    ],
  },
  {
    version: "1.11.3",
    date: "30/10/2026",
    entries: [
      {
        type: "improvement",
        text: "Parcerias sem roxo: botões, abas e colunas em azul, e os botões de adicionar (Novo Parceiro, Nova Oportunidade e Adicionar card) em verde.",
      },
    ],
  },
  {
    version: "1.11.2",
    date: "30/10/2026",
    entries: [
      {
        type: "improvement",
        text: "Parcerias com a mesma cara dos boards de Vendas e de Serviços: menu \"Boards (Parcerias)\", página de boards, colunas e cards do kanban, e o detalhe com a trilha de etapas, as seções à esquerda e as abas à direita.",
      },
      {
        type: "improvement",
        text: "No detalhe do parceiro, o botão Perdido aparece só para admin e gerente, e a etapa Ativado não se escolhe na mão (o parceiro vai para Ativado sozinho).",
      },
    ],
  },
  {
    version: "1.11.1",
    date: "30/10/2026",
    entries: [
      {
        type: "fix",
        text: "Só o admin muda o perfil ou o status (ativo/inativo) de um usuário. Antes, qualquer usuário conseguia trocar o próprio perfil por fora da tela.",
      },
    ],
  },
  {
    version: "1.11.0",
    date: "30/10/2026",
    entries: [
      {
        type: "feature",
        text: "Nova seção Parcerias, com dois boards: Aquisição de Parceiros (do primeiro contato até a ativação do parceiro, com a equipe dele) e Pipeline de Parceiros (as oportunidades que os parceiros indicam).",
      },
      {
        type: "feature",
        text: "O parceiro passa para Ativado sozinho quando a primeira oportunidade dele é validada, vira proposta ou é ganha.",
      },
      {
        type: "feature",
        text: "Novos perfis Parceiro e Financeiro: o parceiro vê só as próprias oportunidades; o Financeiro acompanha Parcerias e valida a elegibilidade de cada oportunidade.",
      },
    ],
  },
  {
    version: "1.10.23",
    date: "29/10/2026",
    entries: [
      {
        type: "fix",
        text: "Cancelar ou remarcar uma reunião criada por outra pessoa agora funciona: o convite é alterado na agenda de quem convidou. Antes dava \"The specified object was not found in the store\".",
      },
      {
        type: "feature",
        text: "Reunião cancelada ou excluída avisa os convidados por e-mail e sai da agenda deles. Excluir também cancela o convite e apaga a sala, como o cancelar.",
      },
      {
        type: "fix",
        text: "E-mails de reunião assinam \"Health & Safety\" (sem o \"Tech\").",
      },
    ],
  },
  {
    version: "1.10.22",
    date: "28/10/2026",
    entries: [
      {
        type: "feature",
        text: "Reunião marcada pelo site: a landing do MarketingHS consulta a agenda dos vendedores e agenda a apresentação sozinha — o convite sai da agenda do vendedor, com ele como organizador.",
      },
    ],
  },
  {
    version: "1.10.21",
    date: "27/10/2026",
    entries: [
      {
        type: "fix",
        text: "Anotação de lead do site não mostra mais \"\\n\" no meio do texto: chega com quebras de linha de verdade e links como texto.",
      },
      {
        type: "fix",
        text: "Segurança: anotações e histórico do card passam a limpar o HTML antes de mostrar, para nenhum código vindo do formulário do site rodar no CRM.",
      },
    ],
  },
  {
    version: "1.10.20",
    date: "26/10/2026",
    entries: [
      {
        type: "feature",
        text: "Vendas — lembrete de reunião por e-mail: os convidados recebem um lembrete às 8h do dia da reunião e outro 1 hora antes, saindo do seu Outlook. Vale para Daily e Teams; remarcou, os lembretes seguem o novo horário. Cada envio aparece no histórico do card.",
      },
    ],
  },
  {
    version: "1.10.19",
    date: "23/10/2026",
    entries: [
      {
        type: "improvement",
        text: "Reunião no CRM — se a conexão de alguém cair e não voltar em 15 segundos, a reunião reconecta sozinha, sem precisar sair e entrar de novo. Uma faixa avisa o que está acontecendo.",
      },
    ],
  },
  {
    version: "1.10.18",
    date: "21/10/2026",
    entries: [
      {
        type: "feature",
        text: "Card — novo campo \"Gclid Google\" no Rastreamento de Origem (o código do clique do anúncio do Google). Chega pela integração de leads, junto com os UTMs, e vai no webhook de Reunião Agendada.",
      },
      {
        type: "fix",
        text: "Automações — uma automação só se desliga sozinha depois de 5 falhas seguidas. Antes, falhas espalhadas ao longo de meses somavam e desligavam a automação sem aviso.",
      },
    ],
  },
  {
    version: "1.10.17",
    date: "20/10/2026",
    entries: [
      {
        type: "improvement",
        text: "Dashboard — clique em \"Parados +3 dias\" ou \"Negócios Parados (7d)\" para ver quais são os cards, com board, lista e há quantos dias estão parados. O número agora segue a mesma regra do filtro do board: card com atividade agendada para hoje ou depois não conta como parado, então ele pode diminuir.",
      },
      {
        type: "improvement",
        text: "Reuniões — o estado de cada reunião ficou mais claro: \"gravada\" só quando tem vídeo, e entram \"cliente não entrou\", \"conversa curta\" e \"transcrita\". Passe o mouse para ver o motivo.",
      },
      {
        type: "fix",
        text: "Login — senha errada mostra \"Email ou senha incorretos\" em vez de uma mensagem técnica.",
      },
    ],
  },
  {
    version: "1.10.16",
    date: "15/10/2026",
    entries: [
      {
        type: "fix",
        text: "Reunião no CRM — gravações grandes (30 minutos ou mais) não se perdem mais quando a conexão cai no meio da cópia: o sistema tenta de novo continuando de onde parou.",
      },
    ],
  },
  {
    version: "1.10.15",
    date: "15/10/2026",
    entries: [
      {
        type: "feature",
        text: "Notificações — o lead que chega pelo site agora aparece em destaque no sino (\"Novo lead do site\"), e chegam dois lembretes novos: o resumo do dia às 8h e o aviso 15 minutos antes de cada reunião.",
      },
      {
        type: "feature",
        text: "Serviço recebe aviso de card novo nos boards que acompanha (agrupado quando chegam vários), e a tela Configurações > Notificações passou a funcionar de verdade: cada botão salva ao clicar.",
      },
      {
        type: "fix",
        text: "Você não recebe mais aviso do que você mesmo fez (como criar um card para si), e o sino não mostra mais notificações falsas quando o servidor não responde. As notificações antigas foram marcadas como lidas.",
      },
    ],
  },
  {
    version: "1.10.14",
    date: "13/10/2026",
    entries: [
      {
        type: "fix",
        text: "Reunião no CRM — a \"Apresentação Phoebus\" agora é avaliada pelo roteiro mesmo sem gravar o vídeo. Antes, sem clicar em gravar, a reunião ficava sem nota.",
      },
      {
        type: "fix",
        text: "Análise da reunião (resumo, objeções, próximos passos) agora lê a conversa inteira. Antes ela via só o começo — numa reunião de 40 minutos, mais ou menos o primeiro terço.",
      },
      {
        type: "improvement",
        text: "Avaliação só de conversa de verdade: é preciso ter pelo menos 500 palavras na transcrição e duas pessoas falando. Reunião em que só o vendedor falou, ou com transcrição vazia, não recebe nota — e o botão \"Avaliar\" explica o motivo.",
      },
    ],
  },
  {
    version: "1.10.13",
    date: "01/10/2026",
    entries: [
      {
        type: "feature",
        text: "Boards — bolinha \"concluído\" pessoal, como no Trello: passe o mouse no card e clique na bolinha ao lado do título. Só você vê a sua marcação. Ela continua quando o card muda de lista no mesmo board e desmarca sozinha quando o card vai para outro board ou é dado como ganho/perdido. Também dá para marcar no detalhe do card, na bolinha antes do botão \"Clonar\".",
      },
      {
        type: "feature",
        text: "Filtro \"Concluídos por mim\" no funil dos boards: esconda o que já fez ou veja só os concluídos.",
      },
      {
        type: "feature",
        text: "Nos 3 pontinhos da lista: \"Desmarcar meus concluídos\" limpa de uma vez as suas bolinhas daquela lista. Editar e excluir lista continuam só para admin e gerente.",
      },
      {
        type: "fix",
        text: "Segurança: editar e excluir lista agora são bloqueados também no servidor para quem não é admin ou gerente.",
      },
    ],
  },
  {
    version: "1.10.12",
    date: "01/10/2026",
    entries: [
      {
        type: "feature",
        text: "Clientes — a busca por CNPJ agora tem fontes reserva: se a BrasilAPI estiver fora do ar, o CRM tenta a OpenCNPJ e a ReceitaWS e preenche o cadastro do mesmo jeito. A mensagem de sucesso mostra de onde vieram os dados.",
      },
    ],
  },
  {
    version: "1.10.11",
    date: "01/10/2026",
    entries: [
      {
        type: "feature",
        text: "Serviço/Cobrança — o histórico do card agora mostra 10 itens por vez, com 'Mostrar mais' e 'Mostrar todos', igual ao card de Vendas.",
      },
      {
        type: "fix",
        text: "Vendas — o botão de filtro (funil) agora fica destacado sempre que há filtro ativo, igual ao board de Serviço. Os filtros já continuavam aplicados ao sair e voltar, mas o funil voltava cinza e parecia que tinham sumido.",
      },
      {
        type: "fix",
        text: "Segurança — correções no cadastro de usuários e na recuperação de senha. As contas continuam sendo criadas pelo admin na tela de Usuários.",
      },
      {
        type: "fix",
        text: "Correções internas em relatórios e na gamificação, que podiam dar erro em situações específicas.",
      },
    ],
  },
  {
    version: "1.10.10",
    date: "29/09/2026",
    entries: [
      {
        type: "feature",
        text: "Serviço/Cobrança — nova seção 'Outros cards do mesmo CNPJ' no card: lista os cards em aberto do mesmo cliente e board e permite puxar aparelhos (selecionados ou a linha inteira) para o card atual, sem recadastrar. O movimento fica no histórico dos dois cards; serviços e valor não mudam.",
      },
      {
        type: "feature",
        text: "Em 'Outros cards do mesmo CNPJ', ao expandir um card há uma lupa para achar aparelhos por nº de série, modelo ou módulo, e o botão 'Marcar encontrados' seleciona de uma vez o que a busca achou.",
      },
      {
        type: "feature",
        text: "Se o card de origem ficar sem aparelhos, ele é fechado automaticamente como Perdido — 'Unificado em outro card' (com aviso antes). Esse motivo aparece no filtro de motivo de perda e não conta nas métricas de perda da dashboard de Serviço.",
      },
      {
        type: "feature",
        text: "Serviço/Cobrança — a busca do board (lupa) agora também encontra pelo CNPJ/CPF do cliente, com ou sem pontuação.",
      },
      {
        type: "feature",
        text: "Vendas — a busca do board (lupa) agora também encontra pelo nome do cliente vinculado e pelo CNPJ/CPF, com ou sem pontuação.",
      },
      {
        type: "feature",
        text: "Busca geral (Ctrl+K) — agora traz cards de Vendas e de Serviço/Cobrança, separados, buscando por título, cliente, CNPJ/CPF e contato (e, no Serviço, nº de série/módulo). Cada resultado mostra por onde bateu. Os cards de Serviço só aparecem para quem acessa o módulo.",
      },
      {
        type: "fix",
        text: "Serviço/Cobrança — a busca por nº de série/módulo passou a olhar os aparelhos reais do card (Produtos): aparelho movido para outro card é encontrado no card novo, e cards criados à mão também são achados por série.",
      },
    ],
  },
  {
    version: "1.10.9",
    date: "24/09/2026",
    entries: [
      {
        type: "fix",
        text: "Reunião no modo claro — os modais de Nova Reunião e Editar Reunião, o bloco da avaliação e as sugestões da IA apareciam escuros no tema claro. Agora acompanham o tema.",
      },
      {
        type: "fix",
        text: "Página de Reuniões — os filtros de Vendedor, SDR e Canal de aquisição só apareciam para gestor. Agora o time também tem os filtros, montados a partir das reuniões que cada um já enxerga.",
      },
      {
        type: "improvement",
        text: "Nova Reunião já abre em \"No CRM\" (a reunião por vídeo que grava, transcreve e é avaliada pelo roteiro); o Teams continua a um clique. Os seletores de tipo e duração ficaram no padrão do sistema e o modal, mais largo.",
      },
    ],
  },
  {
    version: "1.10.8",
    date: "24/09/2026",
    entries: [
      {
        type: "improvement",
        text: "Board de Vendas — negócios de cross-sell (venda para cliente da base) agora aparecem com a etiqueta '🔁 Cross-sell' na cara do card, e o filtro de etiqueta ganhou a opção 'Cross-sell' para ver só esses negócios.",
      },
    ],
  },
  {
    version: "1.10.7",
    date: "24/09/2026",
    entries: [
      {
        type: "improvement",
        text: "Dashboard de Serviço — as receitas foram unificadas num card 'Receita Total' (Receita ganha + Cobrança Phoebus), com a composição abaixo: Serviço e Phoebus com peso em R$ e %, e a fatia originada de Cobrança (já incluída na Receita ganha). Ficou mais claro o que soma no faturamento e o peso da Cobrança.",
      },
    ],
  },
  {
    version: "1.10.6",
    date: "24/09/2026",
    entries: [
      {
        type: "improvement",
        text: "Cobrança — os cards criados pela integração (GestorHS) já chegam com 'Recalibração e/ou Manutenção' marcado como Recalibração, junto do Tipo de cobrança e do Canal de aquisição. Dá para trocar para Manutenção/Ambos depois. Não afeta o board de Serviços.",
      },
    ],
  },
  {
    version: "1.10.5",
    date: "24/09/2026",
    entries: [
      {
        type: "improvement",
        text: "Boards de Vendas e Serviço — o selo 'Parado 3d+/7d+' agora considera atividades agendadas: cards com atividade/tarefa para hoje ou futura não são mais marcados como parados (já têm próximo passo). O selo só aparece quando não há atividade à frente (só atrasada ou nenhuma) e o card está sem movimentação há +3d/+7d.",
      },
    ],
  },
  {
    version: "1.10.4",
    date: "22/09/2026",
    entries: [
      {
        type: "fix",
        text: "Assinatura de e-mail — ao trocar ou remover a imagem, a alteração agora é salva na hora (como a foto de perfil), sem depender do botão 'Salvar Alterações'. Resolve o caso em que a imagem voltava após atualizar a página.",
      },
    ],
  },
  {
    version: "1.10.3",
    date: "21/09/2026",
    entries: [
      {
        type: "feature",
        text: "Produtos de Serviço — agora dá para cadastrar, editar e excluir equipamentos direto pela aba (botão 'Novo Produto de Serviço' e ações por linha), igual à aba de Produtos. Excluir um equipamento vindo do GestorHS pode fazê-lo reaparecer se a integração voltar a ver aquele modelo.",
      },
    ],
  },
  {
    version: "1.10.2",
    date: "21/09/2026",
    entries: [
      {
        type: "feature",
        text: "Boards de Serviço e Cobrança — cada lista agora mostra no rodapé o 'Valor total' e o 'Valor ponderado' (soma dos negócios com data esperada de fechamento no mês atual), igual aos boards de Vendas.",
      },
    ],
  },
  {
    version: "1.10.1",
    date: "21/09/2026",
    entries: [
      {
        type: "feature",
        text: "Serviço — ao dar Ganho, pergunta se o negócio foi originado de uma Cobrança (Sim/Não), caso ainda não tenha sido respondido no Resumo. A resposta fica salva no Resumo, no campo 'Origem: Cobrança?', e pode ser editada por lá.",
      },
      {
        type: "feature",
        text: "Dashboard de Serviço — nova KPI 'Receita de Cobrança (concluída)', ao lado da 'Receita Cobrança (Phoebus)': soma o valor dos negócios ganhos no período que vieram de uma Cobrança.",
      },
    ],
  },
  {
    version: "1.10.0",
    date: "18/09/2026",
    entries: [
      {
        type: "feature",
        text: "Reunião por vídeo dentro do CRM: crie a sala pelo card e envie ao cliente um link que abre no navegador, sem ele precisar instalar nada nem ter conta. A sala tem sala de espera — o cliente só entra quando você libera.",
      },
      {
        type: "feature",
        text: "Gravação e transcrição automáticas: ao encerrar, a gravação vai para o card em poucos minutos, junto da transcrição em português e da análise da IA. Só o anfitrião da reunião pode iniciar ou parar a gravação; o cliente e os colegas que entram para acompanhar não têm esse botão.",
      },
      {
        type: "feature",
        text: "Ajuda da IA durante a reunião: o botão 'Me ajuda aqui', no painel lateral da sala, lê a conversa até aquele momento e sugere o que dizer em seguida, com uma pergunta para avançar e alertas do que ainda não ficou claro. Só o time vê o painel — o cliente não.",
      },
      {
        type: "feature",
        text: "Avaliação da reunião pelo roteiro da consultoria: o botão 'Avaliar pelo roteiro' classifica os 26 critérios da matriz (Abertura, Diagnóstico, Demonstração e Fechamento) e mostra nota por bloco, ponto forte, o que desenvolver e a próxima ação. Cada critério vem com o trecho literal da conversa que justifica a nota, então dá para conferir de onde veio cada ponto. Vale também para reuniões feitas pelo Teams.",
      },
      {
        type: "feature",
        text: "Nova página 'Reuniões' na barra lateral: todas as reuniões do período num lugar só, com score médio, percentual de avaliadas, média por bloco e quantas fecharam com próximo passo combinado. Gerentes e administradores veem ainda o quadro por vendedor. Cada reunião leva ao card, onde ficam gravação, transcrição e avaliação.",
      },
      {
        type: "improvement",
        text: "Cancelar uma reunião do CRM agora apaga a sala e invalida o link do cliente — antes o link continuava funcionando depois do cancelamento.",
      },
      {
        type: "improvement",
        text: "Este aviso de novidades passa a aparecer a cada login, e fecha pelo X.",
      },
    ],
  },
  {
    version: "1.9.4",
    date: "16/09/2026",
    entries: [
      {
        type: "feature",
        text: "Serviço — novo motivo de perda 'Sem Conserto': disponível no modal de perda e no filtro de motivo dos boards de Serviço e de Cobrança.",
      },
    ],
  },
  {
    version: "1.9.3",
    date: "02/09/2026",
    entries: [
      {
        type: "fix",
        text: "Cliente — 'Documento já cadastrado' indevido: a validação de CNPJ/CPF agora compara só os dígitos, então formatos diferentes (com ou sem pontuação) são o mesmo documento. Corrige o erro ao editar cliente e evita duplicados criados por diferença de formatação.",
      },
    ],
  },
  {
    version: "1.9.2",
    date: "01/09/2026",
    entries: [
      {
        type: "feature",
        text: "Visibilidade por vínculo: vendedores e SDRs passam a enxergar e editar os negócios em que estão vinculados como vendedor OU como SDR. Antes o cargo decidia sozinho, então quem mudava de função perdia o acesso à carteira anterior — agora é possível trocar de cargo sem que os negócios desapareçam.",
      },
      {
        type: "improvement",
        text: "Filtros de SDR passam a listar também quem já atuou como SDR em algum negócio, mesmo que hoje tenha outro cargo. E no Dashboard de Admin/Gerente, ao selecionar um usuário, os números seguem a visão escolhida (SDR ou Vendedor) em vez do cargo atual da pessoa — o histórico de quem mudou de função continua acessível.",
      },
    ],
  },
  {
    version: "1.9.1",
    date: "24/08/2026",
    entries: [
      {
        type: "feature",
        text: "Dashboard de Serviço — KPI 'Receita Cobrança (Phoebus)': novo indicador ao lado de 'Receita ganha' mostrando a receita apenas dos serviços Phoebus (anuidade da plataforma + calibração do módulo) nos negócios ganhos do board de Cobrança, no período (não o total da Cobrança). Conta quando o card é Ganho e aparece só na dashboard de Serviço.",
      },
    ],
  },
  {
    version: "1.9.0",
    date: "24/08/2026",
    entries: [
      {
        type: "feature",
        text: "🎉 Marco de versão — grande atualização consolidando as melhorias desde a 1.8.5. Destaques: tempo real nos boards; dashboards de Serviço/Cobrança turbinados (filtros, funil Atual/Fluxo, Receita ganha, Perda/Ganho); SDR 'Resgatar Negócio'; contagem em dias úteis; cards no topo; clone completo do card de serviço; Agent Growth com perguntas de Serviço e Gerente/Admin; e tooltips (ℹ️) explicando cada KPI.",
      },
    ],
  },
  {
    version: "1.8.20",
    date: "24/08/2026",
    entries: [
      {
        type: "feature",
        text: "Dashboards — explicação (ℹ️) em cada KPI: todos os indicadores dos dashboards de SDR, Vendedor e Serviço ganharam um ícone de info. Ao passar o mouse, aparece como aquele número é calculado. O Ranking SDR também explica por que pode diferir do KPI 'Reuniões Agendadas'.",
      },
      {
        type: "fix",
        text: "SDR — textos de KPI corrigidos: 'Cards no estágio Agendado' e similares confundiam. Como uma automação esvazia a etapa Agendado, o número conta quantas reuniões passaram pela etapa no período (não quantas estão nela agora).",
      },
    ],
  },
  {
    version: "1.8.19",
    date: "19/08/2026",
    entries: [
      {
        type: "improvement",
        text: "Serviço — clonar card copia o pacote completo: o botão Clonar agora traz Resumo (tipo de serviço, forma de fechamento, nº da proposta/pedido, aparelhos), Empresa, Contato, Produtos e Serviços já preenchidos (antes só título/descrição/cliente/contato). Não copia o histórico nem a origem externa.",
      },
      {
        type: "improvement",
        text: "Cobrança — filtros de vencimento com múltipla seleção: 'Vence no mês' e 'Ano' agora permitem escolher vários meses e/ou vários anos (checkbox, igual ao filtro de produtos).",
      },
    ],
  },
  {
    version: "1.8.18",
    date: "17/08/2026",
    entries: [
      {
        type: "feature",
        text: "Agent Growth — perguntas de gestão para Gerente/Admin: visão de time separada por módulo (Vendas × Serviço), no mês atual. Perguntas: Resumo do mês, Ganhos do mês (por pessoa e tipo), Perdidos do mês (com motivos), Cards parados do time e Atividades atrasadas do time. Os chips se ajustam ao board (Vendas, Serviço ou dashboard).",
      },
    ],
  },
  {
    version: "1.8.17",
    date: "17/08/2026",
    entries: [
      {
        type: "feature",
        text: "Agent Growth — perguntas próprias para o time de Serviço: o assistente reconhece o papel de Serviço e traz perguntas que leem os dados certos do módulo (antes puxava dados de Vendas). Novas: Minhas atividades de serviço hoje, Meus cards parados (com link), Recalibrações vencendo, Como foi meu dia (serviço), Resumir card de serviço e Cobranças a vencer/atrasadas.",
      },
      {
        type: "feature",
        text: "Agent Growth — links clicáveis: quando o assistente lista cards (parados, atividades), cada um vira um link que abre o card direto, sem recarregar a página.",
      },
    ],
  },
  {
    version: "1.8.16",
    date: "11/08/2026",
    entries: [
      {
        type: "fix",
        text: "Serviço e Cobrança — 'Parado 3d+/7d+' some dos ganhos/perdidos: os cards nas listas Negócio Ganho e Negócio Perdido não mostram mais as etiquetas 'Parado 3d+' e 'Parado 7d+' (negócio fechado não deve contar tempo parado).",
      },
    ],
  },
  {
    version: "1.8.15",
    date: "11/08/2026",
    entries: [
      {
        type: "feature",
        text: "Serviço e Cobrança — filtro 'Motivo de perda': ao filtrar por 'Apenas Perdidos' aparece um filtro para escolher o motivo da perda (igual ao dos boards de Vendas). Funciona também para os cards já perdidos — o motivo é lido do histórico de cada card.",
      },
      {
        type: "feature",
        text: "Serviço — novo motivo de perda 'Cliente em standby': disponível no modal de perda dos boards de Serviço e de Cobrança e no novo filtro.",
      },
    ],
  },
  {
    version: "1.8.14",
    date: "11/08/2026",
    entries: [
      {
        type: "feature",
        text: "Dashboard de Serviço e Cobrança — KPI 'Receita ganha': novo card com o valor total ganho no período (antes só aparecia como legenda no card de 'Ganhos'). O card de 'Ganhos no período' segue mostrando a quantidade.",
      },
      {
        type: "feature",
        text: "Dashboard de Serviço e Cobrança — alternador Perda/Ganho no gráfico: o gráfico de 'Motivos de perda' ganhou um botão Perda/Ganho. Em Ganho, mostra os ganhos por tipo de serviço (Recalibração/Manutenção/Ambos) com % e quantidade.",
      },
      {
        type: "improvement",
        text: "Serviço (funil oficial) — número passa a valer mais que o anexo: para sair da Proposta basta o Número da proposta, e para dar Ganho vindo de 'Aguardando Pedido' o Número do pedido (campo novo, texto livre). Os anexos (Proposta e OC) viraram opcionais — não travam mais o avanço. O board de Cobrança não muda.",
      },
    ],
  },
  {
    version: "1.8.13",
    date: "03/08/2026",
    entries: [
      {
        type: "improvement",
        text: "Modais não fecham mais ao clicar fora: todas as janelas de formulário (criar/editar card de Vendas e Serviço, Cliente, Pessoa, Proposta, Enviar E-mail, etc.) agora só fecham no botão X ou no Cancelar. Antes, um clique acidental fora da janela fechava a modal e podia perder o que estava sendo preenchido.",
      },
    ],
  },
  {
    version: "1.8.12",
    date: "03/08/2026",
    entries: [
      {
        type: "feature",
        text: "Vendas — filtros 'Sem vendedor' e 'Sem SDR': os filtros de vendedor e SDR dos boards de Vendas ganharam a opção 'Sem vendedor' / 'Sem SDR', para achar negócios sem responsável (ex.: perdidos sem SDR, para resgate). A lista de vendedores passa a mostrar só vendedores e a de SDRs só SDRs.",
      },
      {
        type: "feature",
        text: "Atividades — filtro de Responsável no Serviço: a aba Serviço da tela de Atividades ganhou o filtro de Responsável (antes só Vendedor e SDR tinham), visível para admin, gerente e o time de serviço. Nas abas Vendedor e SDR, o filtro passou a listar apenas usuários do papel correspondente.",
      },
      {
        type: "feature",
        text: "Vendas — filtro 'Motivo de perda': ao filtrar por 'Apenas Perdidos' nos boards de Vendas (Prospecção, Aquisição e Expansão), aparece um novo filtro para escolher o motivo da perda. Facilita achar os perdidos que interessam num board com muitos cards.",
      },
      {
        type: "feature",
        text: "Aquisição — SDR 'Resgatar Negócio': o SDR agora vê no board de Aquisição os negócios perdidos que estão sem SDR vinculado e ganha o botão 'Resgatar Negócio'. Ao resgatar, o negócio é clonado para a Prospecção (Lead Novo) já com o vendedor original e o SDR que resgatou vinculados; o card perdido original continua como está. Perdidos que já têm SDR seguem visíveis apenas para o próprio SDR.",
      },
      {
        type: "fix",
        text: "Serviço — card novo não aparecia ao criar: ao criar um card manualmente no board (ex.: Cobrança), ele nascia no fim da lista de entrada (com centenas de cards) e ficava invisível, e o aviso 'Card criado!' demorava. Agora o card nasce no topo, o aviso aparece na hora e o card surge imediatamente.",
      },
      {
        type: "improvement",
        text: "Cards entram no topo da lista (Serviço e Vendas): ao criar um card ou avançar de etapa, ele passa a entrar no topo da lista de destino (antes ia para o fim). Vale para Serviços, Cobrança, Prospecção, Aquisição e Expansão. Facilita achar o card recém-mexido em listas grandes.",
      },
      {
        type: "improvement",
        text: "Cards parados — contagem em dias úteis: as etiquetas 'Parado 3d+' e 'Parado 7d+' agora ignoram sábado e domingo. Antes, um card parado desde sexta já aparecia como 'Parado 3d+' na segunda (contava o fim de semana); agora só vira 'Parado 3d+' na quarta (seg/ter/qua = 3 dias úteis). Vale para os boards de Vendas e de Serviços e para os KPIs de 'parados' do dashboard de Vendas. Como é calculado na hora, vale para todos os cards assim que a tela recarrega.",
      },
    ],
  },
  {
    version: "1.8.11",
    date: "29/07/2026",
    entries: [
      {
        type: "fix",
        text: "Aquisição — voltar etapa: no board de Aquisição, o vendedor não conseguia mover um negócio de volta para a etapa anterior. Corrigido — agora dá para voltar 1 etapa por vez (sem exigir nenhum campo), igual já funcionava na Prospecção. Pular mais de uma etapa continua bloqueado, e Ganho/Perdido seguem pelos botões.",
      },
      {
        type: "feature",
        text: "Dashboard de Serviço — Funil 'Atual / Fluxo': novo botão no card do Funil de serviços para escolher entre ver o que está em cada etapa hoje (Atual) ou quantos cards entraram em cada etapa no período filtrado (Fluxo). O modo Fluxo mostra a conversão do funil no período.",
      },
      {
        type: "improvement",
        text: "Dashboard de Serviço — filtros no topo: o filtro de usuário passou para a mesma linha dos demais filtros (board, período, atualizar, exportar). No Serviço - Cobrança há também um novo filtro de Tipo de cobrança (Todos / Aparelhos a vencer / Aparelhos atrasados) que filtra toda a dashboard.",
      },
      {
        type: "feature",
        text: "Serviço — motivo de perda administrativo: novo motivo 'Descarte administrativo — erro de cadastro', visível apenas para o Admin, para dar Perdido em cards criados incorretamente sem apagar. Como a perda fica atribuída ao Admin, não interfere nas métricas de ganhos/perdidos do time.",
      },
    ],
  },
  {
    version: "1.8.10",
    date: "28/07/2026",
    entries: [
      {
        type: "fix",
        text: "Serviços no card — valores em reais: ao editar um serviço, valores no formato brasileiro (ex.: 2.226,00 ou 2.500) eram interpretados errado e viravam centavos (2,23 / 2,50). Corrigido — agora o ponto é separador de milhar e a vírgula é o decimal, no preço, desconto, desconto global e frete.",
      },
    ],
  },
  {
    version: "1.8.9",
    date: "28/07/2026",
    entries: [
      {
        type: "feature",
        text: "Dashboard de Serviço — filtro por usuário: agora dá para filtrar a dashboard de Serviço e de Cobrança por um usuário específico, vendo os negócios que ele está trabalhando, ganhos/perdidos que ele marcou, atividades e evolução. Admin e Gerente escolhem qualquer usuário; o colaborador vê apenas a própria dashboard (nome fixo). O 'Ranking de colaboradores' continua mostrando todos.",
      },
      {
        type: "fix",
        text: "Tempo real — dashboard não carregava com várias abas abertas: quando havia muitas abas de board abertas ao mesmo tempo, as conexões de tempo real esgotavam o limite do navegador e o dashboard dava timeout. Agora as abas em segundo plano liberam a conexão e a reabrem (re-sincronizando) quando voltam a ser usadas.",
      },
    ],
  },
  {
    version: "1.8.8",
    date: "27/07/2026",
    entries: [
      {
        type: "feature",
        text: "Cobrança — Canal de aquisição: novo campo no Resumo (Informações de Negócio) do board de Cobrança, com as opções 'Importação (GestorHs)' e 'Solicitação do Cliente (Inbound)'. Passa a ser obrigatório para avançar um card de 'Oportunidade Existente' para 'Tentativa de Contato'.",
      },
      {
        type: "improvement",
        text: "Cobrança — Forma de fechamento removida: o campo 'Forma de fechamento' saiu do board de Cobrança (continua no board de Serviço, onde é usado nas regras da etapa Proposta).",
      },
    ],
  },
  {
    version: "1.8.7",
    date: "27/07/2026",
    entries: [
      {
        type: "feature",
        text: "Movimentação em tempo real: quando alguém move um card de uma lista para outra, todos os usuários que estão com o mesmo board aberto veem a mudança na hora, sem precisar atualizar a página. Vale nos boards de Vendas e de Serviço.",
      },
      {
        type: "improvement",
        text: "Serviço/Cobrança — Admin e Gerente movem livre: usuários Administrador e Gerente agora podem arrastar os cards entre as etapas sem passar pelas travas de avanço (campos obrigatórios, proposta, etc.), igual já funciona no board de Vendas. Os demais usuários continuam seguindo as regras do funil.",
      },
    ],
  },
  {
    version: "1.8.6",
    date: "24/07/2026",
    entries: [
      {
        type: "feature",
        text: "Abrir card em nova guia: agora dá para abrir qualquer card em uma nova aba do navegador usando o clique do meio do mouse (a rolagem/bolinha) ou Ctrl+clique (Cmd+clique no Mac). Vale nos boards de Vendas e de Serviço. O clique normal e o arrastar continuam funcionando como antes.",
      },
    ],
  },
  {
    version: "1.8.5",
    date: "24/07/2026",
    entries: [
      {
        type: "feature",
        text: "Propostas agora no GestorHS: as propostas comerciais passam a ser criadas e gerenciadas pelo GestorHS. No CRM, a página 'Propostas' foi removida e, no card de Serviço, a proposta agora é anexada como documento na seção Documentos do Resumo — com opções de anexar, trocar e excluir (igual à OC).",
      },
      {
        type: "improvement",
        text: "Valor do negócio pelos Serviços: o Valor do negócio do card de Serviço voltou a ser calculado pelos Serviços do card (quantidade × preço − desconto). Agora com Desconto global (em R$ ou %) e Frete aplicados sobre o total.",
      },
      {
        type: "improvement",
        text: "Regra de avanço: nas etapas de Proposta (boards de Serviço e Cobrança), a exigência passou a ser a Proposta anexada (documento) no lugar da proposta vinculada — assim o funil acompanha as propostas feitas no GestorHS.",
      },
    ],
  },
  {
    version: "1.8.4",
    date: "23/07/2026",
    entries: [
      {
        type: "fix",
        text: "Exportar Cards — Motivo de perda: a coluna 'Motivo de perda' da planilha exportada vinha vazia. Agora o motivo é preenchido corretamente ao exportar os cards (inclusive os perdidos).",
      },
      {
        type: "fix",
        text: "Kanban — etiqueta 'Parado': as etiquetas 'Parado 3d+' e 'Parado 7d+' deixaram de aparecer em cards de Negócio Ganho e Negócio Perdido — como são etapas finais, o card sempre ficaria 'parado' e a etiqueta não fazia sentido ali.",
      },
    ],
  },
  {
    version: "1.8.3",
    date: "23/07/2026",
    entries: [
      {
        type: "feature",
        text: "Proposta — modelo de texto em 'Outros itens': novo seletor para escolher o modelo do texto padrão entre 'Demais aparelhos' (padrão) e 'Aparelho Phoebus', cada um com seu conteúdo próprio (títulos, valores e códigos).",
      },
      {
        type: "feature",
        text: "Proposta — Aparelho Phoebus automático: ao criar a proposta por um card que tem um aparelho Phoebus, o modelo de texto já abre como 'Aparelho Phoebus', com o Serial do Aparelho (nº de série) e o Número do Módulo (campo 'Módulo de álcool' do aparelho) já preenchidos a partir do card.",
      },
      {
        type: "improvement",
        text: "Proposta — itens buscam Serviços: na tabela 'Itens de produto ou serviço', ao digitar na descrição o sistema passa a sugerir os Serviços do catálogo (antes sugeria produtos). Ao escolher, preenche descrição, código e preço do serviço.",
      },
      {
        type: "fix",
        text: "Proposta — PDF em produção: concluída a correção que impedia a geração/visualização e o download do PDF da proposta no ambiente de produção.",
      },
    ],
  },
  {
    version: "1.8.2",
    date: "22/07/2026",
    entries: [
      {
        type: "feature",
        text: "Cobrança — Confirmação de envio: novo campo no Resumo (Informações de Negócio) do board de Cobrança. Para marcar o negócio como Ganho na etapa Operações, é obrigatório que a Confirmação de envio esteja como 'Sim'.",
      },
      {
        type: "feature",
        text: "Proposta — editar dados do cliente: botões de edição ao lado de 'Empresa / Cliente' e 'Aos cuidados de' permitem ajustar, apenas naquela proposta, os dados exibidos (nome, CNPJ, endereço, cidade/UF, e-mail, telefone e nome/e-mail da pessoa). Os dados valem no display e no PDF; o cadastro do Cliente não é alterado. Há um botão para restaurar os dados do cadastro.",
      },
      {
        type: "improvement",
        text: "Serviço — filtro de produto: o filtro de produto no board de Serviço/Cobrança agora permite selecionar vários produtos (múltipla seleção com caixas de seleção), mostrando os cards de qualquer um dos produtos marcados.",
      },
      {
        type: "improvement",
        text: "Serviço — OS não é mais exigida: avançar de 'Liberados do Laboratório' para 'Dados Preenchidos' deixou de exigir a OS anexada, e o campo de anexar OS foi removido do Resumo (a OC continua disponível).",
      },
      {
        type: "fix",
        text: "Histórico do card — contagem de Atividades: o número na aba 'Atividades' agora reflete as tarefas exibidas na lista (antes contava cada evento — criada, concluída, editada — dando a impressão de que faltavam itens). O total de eventos aparece no detalhe.",
      },
      {
        type: "fix",
        text: "Proposta — PDF em produção: corrigida a geração/visualização e download do PDF da proposta que retornava erro no ambiente de produção.",
      },
    ],
  },
  {
    version: "1.8.1",
    date: "14/07/2026",
    entries: [
      {
        type: "fix",
        text: "Mensagem ao marcar Ganho/Perdido: ao tentar marcar um negócio como Ganho (ou Perdido, ou ao reabrir), o sistema mostrava apenas um erro genérico. Agora exibe o motivo real — por exemplo, \"Preencha o campo 'É venda ou locação' no Resumo antes de marcar o negócio como Ganho\" — deixando claro o que falta preencher.",
      },
      {
        type: "fix",
        text: "Histórico do card: o histórico trazia apenas os eventos mais recentes e não havia como acessar os antigos. Agora o card carrega um histórico bem maior e a lista ganhou um botão 'Mostrar mais' (e 'Mostrar todos'), exibindo 10 eventos por vez com o total à vista.",
      },
    ],
  },
  {
    version: "1.8.0",
    date: "09/07/2026",
    entries: [
      {
        type: "feature",
        text: "Módulo de Serviços em produção: o módulo completo — boards, propostas comerciais e catálogo de serviços — foi liberado para o time de Serviço (administrador, gerente e perfil 'serviço').",
      },
      {
        type: "feature",
        text: "Boards de Serviço: dois boards com funil e regras próprias — 'Serviço' (funil oficial, 7 etapas) e 'Cobrança' (Serviços - Atrasados, 6 etapas). Cada etapa tem obrigatoriedades para avançar, e Ganho/Perdido só pelos botões (com motivo da perda).",
      },
      {
        type: "feature",
        text: "Dashboard de Serviço: indicadores próprios (pipeline, ganhos, perdidos, ticket médio, taxa de ganho, atividades), recalibrações vencidas e a vencer (30/50/90 dias), funil, ranking de colaboradores e motivos de perda. É possível alternar entre as visões 'Serviço' e 'Cobrança'.",
      },
      {
        type: "feature",
        text: "Propostas Comerciais: novo módulo com a página 'Propostas' na barra lateral e uma seção 'Propostas' dentro do card. Permite criar, editar, visualizar e excluir propostas, com numeração automática própria.",
      },
      {
        type: "feature",
        text: "PDF da proposta: gerado com a identidade da H&S e anexado automaticamente ao card sempre que a proposta é criada, editada ou vinculada. Pode ser visualizado e baixado pela seção do card e pela página de Propostas.",
      },
      {
        type: "feature",
        text: "Proposta a partir do card: ao criar pelo card, a proposta já vem com Cliente, Pessoa e os itens preenchidos, além do texto padrão de calibração com Modelo e Aparelhos.",
      },
      {
        type: "feature",
        text: "Endereço de entrega: é possível informar um endereço de entrega diferente do de cobrança, com busca automática pelo CEP. No PDF, os dois endereços aparecem lado a lado.",
      },
      {
        type: "feature",
        text: "Proposta compartilhada entre cards: a mesma proposta pode ser vinculada a vários cards e boards (ex.: criada na Cobrança e reaproveitada no Serviço). A listagem mostra todos os cards vinculados.",
      },
      {
        type: "feature",
        text: "Marcador da proposta: classificação automática em 'aprovada', 'não aprovada' ou 'em aberto', derivada da situação dos cards vinculados.",
      },
      {
        type: "feature",
        text: "Histórico de versões da proposta: a cada edição salva, a versão anterior é arquivada. Um novo ícone de histórico mostra a data, quem alterou e permite visualizar e baixar o PDF de cada versão anterior.",
      },
      {
        type: "feature",
        text: "Botão 'Atualizar dados' na proposta: ao editar, repuxa do card as informações atuais de Cliente, Pessoa e itens (serviços), perguntando se deve reconstruir também o texto de Modelo/Aparelhos. As mudanças só valem após salvar — e ficam registradas no histórico.",
      },
      {
        type: "feature",
        text: "Catálogo de Serviços: nova aba 'Serviço' na barra lateral, para cadastrar os tipos de serviço (ex.: calibração) com nome, código, preço e categoria. No card, os serviços são vinculados com quantidade, preço e desconto.",
      },
      {
        type: "improvement",
        text: "Valor do negócio: passa a ser a soma dos totais das propostas vinculadas ao card, refletido no Resumo, no card do board e na dashboard.",
      },
      {
        type: "improvement",
        text: "Produtos no card de Serviço: deixam de trabalhar com valores. Agora registram apenas a quantidade de produtos e de aparelhos (com os dados do laboratório por aparelho). Preço, desconto e condições de pagamento saíram da seção — o valor fica nas propostas.",
      },
      {
        type: "improvement",
        text: "Catálogo de Produtos: removido o campo 'Valor da Calibração', que agora é atribuição do catálogo de Serviços.",
      },
      {
        type: "improvement",
        text: "Regras de avanço: as etapas que exigiam produto passam a exigir produto e serviço vinculados. As etapas de Proposta passam a exigir uma proposta vinculada ao card, em vez de um documento anexado no Resumo.",
      },
      {
        type: "improvement",
        text: "Vendedor da proposta: preenchido automaticamente com quem criou a proposta e não muda quando outra pessoa edita.",
      },
      {
        type: "improvement",
        text: "Campos da proposta: máscaras de CEP, CPF/CNPJ e telefone; Desconto e Frete aceitam vírgula (padrão brasileiro); limites de tamanho nos demais campos.",
      },
    ],
  },
  {
    version: "1.7.36",
    date: "26/06/2026",
    entries: [
      {
        type: "feature",
        text: "Etiqueta 'Parado 7d+': cards parados há 7 dias ou mais ganham uma etiqueta e destaque em vermelho mais escuro, separando-os dos 'Parado 3d+'. Há também um novo filtro de etiqueta 'Parado 7d+' nos boards de Vendas e Serviço.",
      },
      {
        type: "fix",
        text: "Prospecção — Reunião: a exigência de agendar uma reunião para avançar de 'Conectado' para 'Agendado' passou a valer apenas quando o aparelho Phoebus está vinculado. Acessórios (bocais, impressoras, suportes, etc.) não disparam mais essa regra.",
      },
      {
        type: "improvement",
        text: "Prospecção — Empresa: a obrigatoriedade de vincular a empresa (nome, tipo de relacionamento e segmento) passou da etapa 'Lead Novo → Prospecção' para 'Prospecção → Conectado'.",
      },
    ],
  },
  {
    version: "1.7.35",
    date: "18/06/2026",
    entries: [
      {
        type: "feature",
        text: "Negócio Ganho — Reverter (admin): novo botão permite ao administrador desfazer um negócio marcado como Ganho, devolvendo o card para a última etapa ativa. A ação fica registrada no histórico e o negócio deixa de ser contabilizado como ganho.",
      },
      {
        type: "feature",
        text: "Atividades — Visão por equipe: administradores e gerentes podem alternar a página de Atividades entre Vendedor, SDR e Serviço, vendo as atividades de cada grupo.",
      },
      {
        type: "feature",
        text: "É venda ou locação: novo campo no Resumo do card. O negócio só pode ser marcado como Ganho depois de informar se é venda ou locação.",
      },
      {
        type: "fix",
        text: "Automações agendadas: corrigido um problema no agendador que impedia as automações do tipo 'agendada' de dispararem. Agora voltam a rodar normalmente.",
      },
      {
        type: "fix",
        text: "Datas — Fuso horário: corrigida a exibição de alguns horários que apareciam adiantados (em UTC em vez do horário de Brasília).",
      },
      {
        type: "improvement",
        text: "Cards — Visual: padronização do cabeçalho, abas, botões e da área de clique do título, deixando o card mais consistente e organizado.",
      },
    ],
  },
  {
    version: "1.7.34",
    date: "29/05/2026",
    entries: [
      {
        type: "fix",
        text: "Kanban — Data de fechamento: a data esperada de fechamento nos cards do kanban não avança mais um dia por conta de conversão de fuso horário incorreta.",
      },
      {
        type: "fix",
        text: "Reuniões — Editar: o horário exibido no modal de edição estava 3 horas adiantado (UTC em vez de horário de Brasília). Agora mostra corretamente o horário local.",
      },
      {
        type: "improvement",
        text: "Dashboard SDR — Reuniões Qualificadas: passa a contar cards que entraram na etapa 'Qualificação' do board Aquisição no período, sem depender do vendedor marcar a reunião manualmente. Como Qualificação só é acessível vindo de Reunião Agendada, a métrica reflete fielmente as reuniões que avançaram no funil.",
      },
    ],
  },
  {
    version: "1.7.33",
    date: "22/05/2026",
    entries: [
      {
        type: "fix",
        text: "Reuniões — Responsável: ao criar uma reunião, o sistema agora atribui corretamente ao vendedor do card em vez de quem está criando. Corrige casos em que reuniões feitas pelo SDR ficavam no nome dele e não apareciam no dashboard do vendedor.",
      },
      {
        type: "improvement",
        text: "Reuniões — Validação: não é mais possível agendar uma reunião em cards sem vendedor vinculado. O botão 'Nova Reunião' fica desabilitado com aviso explicativo até que um vendedor seja atribuído ao card.",
      },
    ],
  },
  {
    version: "1.7.32",
    date: "20/05/2026",
    entries: [
      {
        type: "feature",
        text: "Reuniões — Editar: novo botão em reuniões pendentes abre modal pré-preenchido para corrigir título, data, hora, duração, contato e descrição.",
      },
      {
        type: "fix",
        text: "Reuniões — Editar: ao alterar data/hora de uma reunião, o Microsoft Teams/Outlook agora envia automaticamente o e-mail de atualização para todos os participantes.",
      },
      {
        type: "feature",
        text: "Reuniões — Cancelar Reunião: novo botão cancela o evento no Teams/Outlook e move a reunião para a seção 'Reuniões canceladas' no card.",
      },
      {
        type: "feature",
        text: "Reuniões — Seção de canceladas: reuniões canceladas ficam em seção colapsável separada ao final da aba, igual ao histórico de concluídas.",
      },
      {
        type: "improvement",
        text: "Reuniões — Confirmações: botões 'Concluir' e 'Excluir' agora pedem confirmação antes de agir, evitando cliques acidentais.",
      },
      {
        type: "improvement",
        text: "Reuniões — Excluir: botão só aparece em reuniões pendentes. Reuniões concluídas ou canceladas não podem ser excluídas.",
      },
    ],
  },
  {
    version: "1.7.31",
    date: "19/05/2026",
    entries: [
      {
        type: "fix",
        text: "Boards — Movimentação retroativa: ao voltar um card para uma etapa anterior no board de Prospecção, a validação de campos obrigatórios não é mais exibida. As regras continuam sendo aplicadas normalmente ao avançar.",
      },
    ],
  },
  {
    version: "1.7.30",
    date: "15/05/2026",
    entries: [
      {
        type: "feature",
        text: "Dashboard SDR — Reuniões Reagendadas: novo KPI no funil exibindo quantas reuniões tiveram no-show no período, posicionado entre Reuniões Agendadas e Reuniões Qualificadas.",
      },
      {
        type: "feature",
        text: "Dashboard SDR — Funil completo: sequência reorganizada para Novos Leads → Em Prospecção → Conectados → Reuniões Agendadas → Reagendadas → Reuniões Qualificadas.",
      },
      {
        type: "improvement",
        text: "Dashboard SDR — Taxa de Conexão e Taxa de Agendamento: passam a usar 'Em Prospecção' como base do cálculo (Prospecção → Conectado e Prospecção → Agendado).",
      },
      {
        type: "improvement",
        text: "Dashboard SDR — Seção Conversão: ampliada de 4 para 6 cards incluindo Lead → Prospecção, Prospecção → Conectado, Conectado → Agendado, Lead → Agendado, Prospecção → Agendado e Agendado → Ganho.",
      },
    ],
  },
  {
    version: "1.7.29",
    date: "14/05/2026",
    entries: [
      {
        type: "feature",
        text: "Produtos — Desconto global: novo campo de desconto aplicado sobre o total geral, com toggle R$ ou %, painel colapsável e preview em tempo real antes de salvar.",
      },
      {
        type: "feature",
        text: "Produtos — Desconto por produto: campo de desconto no modo de edição de cada produto agora suporta R$ ou %, com toggle visual.",
      },
      {
        type: "feature",
        text: "Produtos — Linha de desconto total: nova linha consolidando a soma dos descontos por produto e o desconto global.",
      },
      {
        type: "feature",
        text: "Motivo de perda: opção 'Terceirizam o serviço' adicionada nos três boards (Prospecção, Aquisição e Expansão).",
      },
      {
        type: "feature",
        text: "Histórico — Agrupamento por tarefa: eventos da mesma tarefa (criação, edição, conclusão, reabertura, exclusão) agrupados em um único card colapsável. Registros anteriores ficam ocultos e podem ser expandidos ao clicar.",
      },
      {
        type: "improvement",
        text: "Produtos: campos de valor e desconto agora aceitam vírgula como separador decimal (centavos).",
      },
    ],
  },
  {
    version: "1.7.28",
    date: "06/05/2026",
    entries: [
      {
        type: "feature",
        text: "Boards — Importação em lote: novo botão 'Importar' abre um assistente de 3 etapas para criar múltiplos cards de uma vez via planilha .xlsx. Baixe o modelo, preencha os dados e faça upload — clientes, contatos e cards são criados automaticamente no Lead Novo do board Prospecção.",
      },
    ],
  },
  {
    version: "1.7.27",
    date: "05/05/2026",
    entries: [
      {
        type: "feature",
        text: "Reunião Teams: ao reagendar uma tarefa do tipo Reunião, o evento no calendário do Outlook é atualizado automaticamente.",
      },
      {
        type: "feature",
        text: "Clientes — Busca por CNPJ: ao preencher o CNPJ, os dados da empresa são buscados automaticamente na Receita Federal e preenchidos nos campos: Razão Social, Nome Fantasia, Email, Telefone, CNAE, Logradouro, Cidade, Estado e País.",
      },
      {
        type: "improvement",
        text: "Tarefas: o SDR responsável pelo card agora pode editar, reagendar e concluir qualquer tarefa dele, mesmo que outro usuário tenha criado.",
      },
      {
        type: "improvement",
        text: "Clientes — formulário: CPF/CNPJ reposicionado no topo dos Dados Principais, ocupando largura total. Cidade, Estado e País agora ficam lado a lado.",
      },
    ],
  },
  {
    version: "1.7.26",
    date: "04/05/2026",
    entries: [
      {
        type: "feature",
        text: "Dashboard: novo filtro 'Mês Passado' no seletor de período das dashboards SDR e Vendedor.",
      },
      {
        type: "feature",
        text: "Dashboard SDR — Reuniões Qualificadas: novo KPI mostrando reuniões que o vendedor compareceu e marcou como concluídas (sem no-show).",
      },
      {
        type: "improvement",
        text: "Dashboard SDR — Reuniões Agendadas: agora conta todas as reuniões agendadas no período, incluindo no-shows. A diferença entre Agendadas e Qualificadas mostra os no-shows.",
      },
      {
        type: "improvement",
        text: "Dashboard SDR — layout dos KPIs: reorganizado em 5 cards na primeira linha e 4 na segunda, igual ao layout do Vendedor.",
      },
    ],
  },
  {
    version: "1.7.25",
    date: "30/04/2026",
    entries: [
      {
        type: "feature",
        text: "Histórico do card: descrição e anotações da tarefa agora aparecem no histórico com os rótulos 'Descrição:' e 'Notas:'.",
      },
      {
        type: "fix",
        text: "Histórico do card: ao criar ou editar uma tarefa, a descrição agora é salva no histórico e exibida corretamente.",
      },
    ],
  },
  {
    version: "1.7.24",
    date: "29/04/2026",
    entries: [
      {
        type: "feature",
        text: "Dashboard Vendedor — Pipeline por Etapa: toggle para alternar entre Aquisição e Prospecção no gráfico de pipeline por etapa.",
      },
      {
        type: "feature",
        text: "Dashboard Vendedor — card Ganhos: novo KPI exibindo total de deals ganhos no período com contagem do dia.",
      },
      {
        type: "improvement",
        text: "Dashboard Vendedor — layout dos KPIs: na tela de tablet, os 2 cards da segunda fila ocupam a largura total sem deixar espaço em branco.",
      },
    ],
  },
  {
    version: "1.7.23",
    date: "27/04/2026",
    entries: [
      {
        type: "feature",
        text: "Exportar Cards — Período de fechamento: novo filtro de data de fechamento (ganho/perdido) no modal de exportação. Cards sem data de fechamento são excluídos quando o filtro está ativo.",
      },
      {
        type: "feature",
        text: "Exportar Cards — novas colunas: planilha passa a incluir CNPJ da empresa, nome/telefone/e-mail do contato e produto(s) vinculado(s) ao card.",
      },
      {
        type: "feature",
        text: "Kanban — filtro 'Criado em': novo filtro de período pela data de criação do lead, alinhado ao filtro 'Período de criação' da exportação.",
      },
      {
        type: "improvement",
        text: "Kanban — filtros de data: 'Entrou na etapa' e 'Criado em' coexistem na barra de filtros e podem ser usados juntos.",
      },
      {
        type: "fix",
        text: "Exportar Cards: empresa, contato e produtos agora são carregados corretamente no modo lista do backend, preenchendo as novas colunas.",
      },
    ],
  },
  {
    version: "1.7.22",
    date: "27/04/2026",
    entries: [
      {
        type: "improvement",
        text: "Cliente — CNAE: campo agora aceita texto livre (ex: 11.22-4-01), sem máscara ou restrição de caracteres.",
      },
      {
        type: "fix",
        text: "Vincular cliente: busca por CNPJ formatado (ex: 08.857) agora funciona corretamente — antes só encontrava sem pontos e barras.",
      },
    ],
  },
  {
    version: "1.7.21",
    date: "27/04/2026",
    entries: [
      {
        type: "improvement",
        text: "Foco: clicar em qualquer lugar da linha da atividade expande ou recolhe os detalhes — não é mais necessário clicar exatamente na setinha.",
      },
    ],
  },
  {
    version: "1.7.20",
    date: "24/04/2026",
    entries: [
      {
        type: "feature",
        text: "Pessoa: 3 novos campos de telefone — Alternativo, Extra 1 e Extra 2 — totalizando 6 números por contato.",
      },
      {
        type: "improvement",
        text: "Ligação: todos os 6 telefones da pessoa aparecem no seletor de número ao ligar (botão rápido e atividades da seção Foco).",
      },
      {
        type: "improvement",
        text: "Dashboard Vendedor: KPI 'Reuniões Agendadas' renomeado para 'Reuniões Realizadas'.",
      },
      {
        type: "fix",
        text: "Card — Clonar: o clone agora sempre vai para 'Lead Novo' (Prospecção), evitando que seja criado em Negócio Ganho ou outra etapa indevida.",
      },
      {
        type: "fix",
        text: "Card — Clonar: título do clone prefixado com [CLONE] para identificação imediata.",
      },
      {
        type: "fix",
        text: "Card — Clonar: botão ocultado quando o card está em Negócio Perdido.",
      },
      {
        type: "fix",
        text: "Card — Clonar: SDR e Vendedor podiam receber erro de permissão (403) ao clonar cards fora da lista 'Lead Novo'. Corrigido — qualquer role pode clonar em qualquer etapa.",
      },
      {
        type: "fix",
        text: "Dashboard Vendedor — Atividades no Período: admin/gerente em 'Todos os Vendedores' exibia atividades de SDRs misturadas. Corrigido para mostrar apenas atividades de vendedores.",
      },
    ],
  },
  {
    version: "1.7.19",
    date: "23/04/2026",
    entries: [
      {
        type: "feature",
        text: "Aquisição: nova etapa 'Aguardando Pedido' entre Negociação e Negócio Ganho — para leads que já decidiram comprar e aguardam a formalização do pedido.",
      },
      {
        type: "improvement",
        text: "Aquisição: para avançar de Diagnóstico e Proposta para Negociação, agora é obrigatório preencher a Data esperada de fechamento, além da proposta em PDF e follow-up pendente.",
      },
      {
        type: "feature",
        text: "Dashboard Vendedor: dois novos gráficos — 'Atividades no Período' (ligação, WhatsApp, e-mail, tarefa, etc.) e 'Cards por Canal' (Inbound, Outbound, Indicação, Parcerias, Eventos, Base) — filtrados pelo período selecionado.",
      },
      {
        type: "feature",
        text: "Dashboard Vendedor: novo card KPI 'Reuniões Agendadas' mostrando reuniões concluídas pelo vendedor no período.",
      },
      {
        type: "feature",
        text: "Card: novo botão 'Clonar' no header do card. Cria uma cópia na mesma lista com resumo, cliente, contato, produto e datas de tracking de boards. Não copia atividades, anotações nem arquivos. Registra nota automática em ambos os cards.",
      },
      {
        type: "fix",
        text: "Dashboard SDR — Reuniões Recebidas: No-Show marcado pelo vendedor (após o card sair do board de Prospecção) agora é corretamente excluído da contagem. Antes, apenas No-Shows marcados ainda na lista 'Agendado' eram descartados.",
      },
    ],
  },
  {
    version: "1.7.18",
    date: "23/04/2026",
    entries: [
      {
        type: "improvement",
        text: "E-mail: ao enviar para várias pessoas, cada destinatário recebe seu próprio e-mail individual — ninguém vê os outros endereços no campo 'Para:'. Funciona como mala direta.",
      },
      {
        type: "feature",
        text: "Foco: novo botão 'Sem e-mail' em atividades de e-mail pendentes. Permite concluir a task registrando que o contato não possui e-mail, sem perder o histórico do trabalho realizado.",
      },
    ],
  },
  {
    version: "1.7.17",
    date: "22/04/2026",
    entries: [
      {
        type: "feature",
        text: "Kanban: novo filtro de período para identificar quando os cards entraram na lista atual (hoje, ontem, esta semana, este mês, trimestre, ano ou datas personalizadas). Útil para ver quais oportunidades chegaram em uma etapa do funil em um intervalo específico.",
      },
      {
        type: "improvement",
        text: "Kanban — barra de filtros: filtro 'Todas as listas' removido; 'Qualquer entrada' aparece antes de 'Qualquer fechamento'; botão 'Fechar' removido — a barra permanece aberta enquanto há filtros ativos.",
      },
    ],
  },
  {
    version: "1.7.16",
    date: "22/04/2026",
    entries: [
      {
        type: "improvement",
        text: "Kanban: cards carregados de 100 em 100 com progresso visível no header (antes carregava tudo de uma vez). Boards grandes como Prospecção (~960 cards) aparecem imediatamente com os primeiros 100 e o restante chega em segundo plano.",
      },
      {
        type: "improvement",
        text: "Backend: SDRs e Vendedores recebem automaticamente apenas os próprios cards — SDR filtra por sdr_id, Vendedor por assigned_to_id. Elimina o tráfego desnecessário de dados que não seriam exibidos.",
      },
      {
        type: "feature",
        text: "Anotações: botão 'Ver mais' aparece quando o card tem mais de 30 anotações, carregando o histórico completo sob demanda sem afetar a performance inicial.",
      },
    ],
  },
  {
    version: "1.7.15",
    date: "22/04/2026",
    entries: [
      {
        type: "improvement",
        text: "Calendário: atividades carregadas apenas para o mês visível (antes buscava todo o histórico). Navegar entre meses recarrega somente o período exibido — muito mais rápido, especialmente para admins que visualizam todos os usuários.",
      },
      {
        type: "improvement",
        text: "Kanban: criar ou editar um card agora recarrega apenas os cards, não o board inteiro. Mover cards via NoShow também usa a rota mais leve. Reduz o número de requisições por ação em até 3×.",
      },
      {
        type: "improvement",
        text: "CardDetails: atividades do histórico limitadas a 30 mais recentes (antes eram 50); notas limitadas a 30 mais recentes com contagem total disponível. Cards com centenas de anotações carregam significativamente mais rápido.",
      },
      {
        type: "improvement",
        text: "Backend — Kanban: listas dos cards pré-carregadas em uma única query antes do loop de montagem da resposta (elimina N+1 de até 1 query por card).",
      },
    ],
  },
  {
    version: "1.7.14",
    date: "17/04/2026",
    entries: [
      {
        type: "feature",
        text: "Atividade E-mail: novo botão 'Já enviado' permite concluir a atividade quando o e-mail foi enviado por fora do sistema, sem precisar usar o compositor.",
      },
      {
        type: "improvement",
        text: "Regras de avanço no board de Prospecção ajustadas: Lead Novo → Prospecção não exige mais nome, e-mail, cargo e área do contato — apenas o contato vinculado. Esses dados passam a ser obrigatórios em Conectado → Agendado.",
      },
      {
        type: "improvement",
        text: "Prospecção → Conectado agora aceita qualquer atividade de contato concluída (ligação, WhatsApp ou e-mail), não apenas ligação.",
      },
      {
        type: "improvement",
        text: "Conectado → Agendado: validação de reunião obrigatória agora considera produto 'bafômetro' (antes era 'Phoebus').",
      },
      {
        type: "fix",
        text: "Criação de atividade: nenhum tipo vem pré-selecionado — o usuário é obrigado a escolher (Ligação, Tarefa, WhatsApp, etc.) antes de salvar, evitando registros incorretos.",
      },
      {
        type: "fix",
        text: "Filtro de SDR no Kanban: ao clicar em 'Limpar filtros', o SDR volta automaticamente para o próprio filtro (não perde a seleção). O filtro permanece travado no próprio ID para SDRs, impedindo visualizar leads de outros SDRs.",
      },
    ],
  },
  {
    version: "1.7.13",
    date: "16/04/2026",
    entries: [
      {
        type: "fix",
        text: "Kanban: filtro de status 'Ganhos', 'Perdidos' e 'Todos' agora funcionam corretamente — os cards correspondentes são buscados ao selecionar cada opção.",
      },
    ],
  },
  {
    version: "1.7.12",
    date: "16/04/2026",
    entries: [
      {
        type: "fix",
        text: "NoShow: após confirmar, o card se move para 'Reagendamento' no Kanban em tempo real — sem precisar pressionar F5. A barra de etapas dentro do próprio card também atualiza na hora.",
      },
      {
        type: "fix",
        text: "NoShow: removida chamada de automação hardcoded (ID 12) que era redundante e sem efeito real no sistema.",
      },
      {
        type: "fix",
        text: "Dashboard: reuniões marcadas como No-Show não entram mais na contagem de 'Reuniões Agendadas' do SDR — a métrica reflete apenas reuniões que de fato aconteceram ou estão previstas.",
      },
    ],
  },
  {
    version: "1.7.11",
    date: "16/04/2026",
    entries: [
      {
        type: "feature",
        text: "Edição de tipo de atividade: no Foco, agora é possível alterar o tipo da atividade (Ligação, WhatsApp, E-mail, Tarefa, Follow Up, etc.) diretamente no modo de edição, sem precisar deletar e recriar.",
      },
      {
        type: "improvement",
        text: "Kanban: board carrega apenas cards ativos, excluindo ganhos e perdidos — redução de ~96% nos dados carregados, tornando a navegação muito mais rápida.",
      },
    ],
  },
  {
    version: "1.7.10",
    date: "15/04/2026",
    entries: [
      {
        type: "fix",
        text: "NoShow corrigido: o card agora é movido corretamente para a lista 'Reagendamento' do board atual. Antes a movimentação falhava silenciosamente por depender de uma automação hardcoded (ID 12) que não existia.",
      },
      {
        type: "improvement",
        text: "Após marcar NoShow, a página recarrega automaticamente para refletir a nova posição do card no pipeline.",
      },
    ],
  },
  {
    version: "1.7.9",
    date: "15/04/2026",
    entries: [
      {
        type: "feature",
        text: "Horário por etapa na cadência: ao configurar um template, cada etapa agora tem um campo de horário. A task criada automaticamente será agendada para o horário definido (ex: 09:00 para manhã, 14:00 para tarde).",
      },
    ],
  },
  {
    version: "1.7.8",
    date: "15/04/2026",
    entries: [
      {
        type: "feature",
        text: "Integração e-mail + cadência: atividades do tipo E-mail criadas pela cadência aparecem no Foco com botão 'Enviar E-mail'. Ao clicar, o compositor abre diretamente (sem trocar de aba) e o envio conclui a tarefa automaticamente avançando a cadência.",
      },
      {
        type: "feature",
        text: "Novo tipo de atividade E-mail disponível no formulário de criação rápida de atividades.",
      },
      {
        type: "improvement",
        text: "Compositor de e-mail abre instantaneamente: o modal aparece de imediato enquanto os e-mails do contato são buscados em background, com indicador de carregamento e bloqueio do envio até completar.",
      },
      {
        type: "improvement",
        text: "No-Show em reuniões agora move o card automaticamente para a etapa 'Reagendamento' no board de Prospecção.",
      },
      {
        type: "fix",
        text: "Botão 'Excluir' na aba de Reuniões agora é visível apenas para Admin e Gerente. Vendedores e SDRs não podem mais excluir reuniões.",
      },
    ],
  },
  {
    version: "1.7.7",
    date: "15/04/2026",
    entries: [
      {
        type: "fix",
        text: "Indicador 'Parado 3d+' corrigido: agora qualquer movimentação no histórico conta — mudança de etapa, tarefa criada/concluída ou anotação. Antes, apenas tarefas e notas eram consideradas, ignorando mudanças de etapa recentes.",
      },
      {
        type: "improvement",
        text: "Cards recém-adicionados ao board nunca entram na contagem de parados, pois a entrada na etapa já conta como movimentação.",
      },
    ],
  },
  {
    version: "1.7.6",
    date: "14/04/2026",
    entries: [
      {
        type: "feature",
        text: "Novo tipo de atividade 'LinkedIn' disponível ao criar atividades — com ícone e cor azul-céu.",
      },
      {
        type: "feature",
        text: "Conclusão de atividades agora tem dois modos: 'Válido' (atividade realizada com sucesso) e 'Não Válido' (tentativa sem resultado, ex: ligação não atendida). Ambos concluem e avançam a cadência. Badge diferenciado exibe o resultado.",
      },
    ],
  },
  {
    version: "1.7.5",
    date: "14/04/2026",
    entries: [
      {
        type: "fix",
        text: "Seção Foco: horário da atividade agora aparece junto à data — ex: '14/04/2026 09:00' em vez de apenas '14 abr.'",
      },
      {
        type: "fix",
        text: "Dashboard — Atividades no Período: contagem corrigida para mostrar apenas atividades concluídas, usando a data de conclusão real. Antes contava todas as atividades criadas no período, incluindo pendentes.",
      },
    ],
  },
  {
    version: "1.7.4",
    date: "14/04/2026",
    entries: [
      {
        type: "feature",
        text: "Sistema de Cadência Individual por Lead: admin/gerente configura templates de cadência em Configurações → Cadências; SDR/Vendedor inicia a cadência no card e as atividades são criadas automaticamente conforme cada etapa é concluída.",
      },
      {
        type: "feature",
        text: "Cadência suporta pausar, retomar e cancelar — pausar suspende a criação automática das próximas tarefas; retomar cria a próxima atividade imediatamente; cancelar mantém as tarefas já criadas sem gerar novas.",
      },
      {
        type: "improvement",
        text: "Módulo 'Cadências' (disparo em lote) renomeado para 'Disparo em Lote' para diferenciar do novo sistema de cadência individual por lead.",
      },
    ],
  },
  {
    version: "1.7.3",
    date: "14/04/2026",
    entries: [
      {
        type: "feature",
        text: "Novo tipo de atividade 'WhatsApp' disponível ao criar atividades — com ícone e cor verde esmeralda em todo o sistema.",
      },
      {
        type: "improvement",
        text: "Calendário (aba Outlook): botão '+ Agendar' agora mostra '+ Agendar Reunião' em roxo e redireciona direto para a aba Reuniões, criando o evento no Teams automaticamente.",
      },
    ],
  },
  {
    version: "1.7.2",
    date: "14/04/2026",
    entries: [
      {
        type: "fix",
        text: "Etiqueta 'Parado 3d+' não aparece mais em cards sem histórico (recém criados ou importados). Agora só marca como parado cards que já tiveram pelo menos uma atividade ou anotação registrada.",
      },
    ],
  },
  {
    version: "1.7.1",
    date: "13/04/2026",
    entries: [
      {
        type: "improvement",
        text: "Parado 3d+ e Parado 7d+ recalculados: agora considera atividades registradas e anotações criadas no período, não mais o tempo que o card ficou na mesma etapa — reflete movimentação real no negócio.",
      },
      {
        type: "improvement",
        text: "Histórico do card: horário exibido ao lado da data em todos os eventos — 'Ontem, 14:30', '3 dias atrás, 10:00', '27 jan. 2026, 09:15'.",
      },
      {
        type: "improvement",
        text: "Abas do card (Atividade, Anotações, Calendário…): scroll horizontal habilitado no desktop quando a janela não tem largura suficiente para exibir todas as abas.",
      },
      {
        type: "fix",
        text: "Seletor de tipo de atividade exibia coluna vazia após remoção de um tipo — grid ajustado para 4 colunas.",
      },
    ],
  },
  {
    version: "1.7.0",
    date: "13/04/2026",
    entries: [
      {
        type: "feature",
        text: "Integração completa com Microsoft Teams: ao criar uma reunião no CRM, o evento é agendado automaticamente no calendário do Outlook e o link Teams é gerado — sem passos extras.",
      },
      {
        type: "feature",
        text: "Seção dedicada 'Reuniões' nas oportunidades: separada das demais atividades, com lista de pendentes, histórico de concluídas e No-Shows.",
      },
      {
        type: "feature",
        text: "Convites automáticos: ao criar uma reunião, o Vendedor responsável e o contato do cliente recebem convite direto no Microsoft Teams/Outlook.",
      },
      {
        type: "feature",
        text: "Análise de reunião com IA: após a reunião, analisa a transcrição do Teams e exibe resumo, sentimento, nível de interesse do cliente, objeções, próximos passos e pontos de atenção.",
      },
      {
        type: "feature",
        text: "Calendário Outlook integrado: nova aba 'Outlook' no calendário do card exibe os eventos reais do usuário no Outlook, com visão mensal e semanal (8h–17h).",
      },
      {
        type: "feature",
        text: "Disponibilidade do Vendedor no calendário: o SDR vê os horários ocupados do Vendedor responsável pelo card diretamente na visão semanal, facilitando o agendamento sem conflitos.",
      },
      {
        type: "improvement",
        text: "Botão para copiar o link Teams da reunião diretamente pelo CRM, sem precisar abrir o Teams.",
      },
    ],
  },
  {
    version: "1.6.26",
    date: "13/04/2026",
    entries: [
      {
        type: "improvement",
        text: "Modal de envio de e-mail padronizado com os componentes do sistema (BaseModal, Button, FormField, Input, Textarea, Alert) — visual consistente com o restante do CRM.",
      },
      {
        type: "fix",
        text: "Assinatura de e-mail não estourava mais o container ao exibir imagens ou tabelas grandes no HTML da assinatura.",
      },
      {
        type: "feature",
        text: "Kanban: rodapé em cada coluna exibe Valor Total dos cards e Valor Ponderado (cards com fechamento previsto no mês atual), com percentual ponderado.",
      },
      {
        type: "feature",
        text: "Kanban: novo filtro 'Etiqueta' para filtrar cards por status de atividade (Atrasada, Para Hoje, Futura, Sem Atividade), parados há mais de 3 dias ou em nutrição por e-mail.",
      },
      {
        type: "feature",
        text: "Kanban: etiquetas visuais nos cards indicando status da próxima atividade (Atrasada, Para Hoje, Futura, Sem Atividade), além das etiquetas já existentes de Parado 3d+ e Em Nutrição.",
      },
      {
        type: "improvement",
        text: "Kanban: cards parados há mais de 3 dias ficam com borda e fundo vermelhos — cálculo usa o histórico de etapas (igual ao dashboard), não a data de última edição.",
      },
    ],
  },
  {
    version: "1.6.25",
    date: "13/04/2026",
    entries: [
      {
        type: "feature",
        text: "Envio de e-mail diretamente pelo CRM via Microsoft 365: compose com destinatários, assunto, corpo e anexos (PDFs, documentos — até 24 MB por arquivo).",
      },
      {
        type: "feature",
        text: "Templates de e-mail: administradores e gerentes podem criar modelos reutilizáveis com variáveis dinâmicas ({{nome_contato}}, {{empresa}}, {{nome_vendedor}}, {{titulo_card}}, {{valor_card}}). Disponíveis para todos os usuários ao compor um e-mail.",
      },
      {
        type: "feature",
        text: "Assinatura de e-mail: cada usuário pode configurar sua assinatura no perfil com texto e imagem (upload), anexada automaticamente a todos os e-mails enviados pelo CRM.",
      },
      {
        type: "improvement",
        text: "Histórico de e-mails no card: exibe destinatários (Para:), corpo completo com 'Ver mais / Ver menos' e chips com os nomes dos arquivos anexados.",
      },
      {
        type: "improvement",
        text: "Aba E-mail no card exibe contador com o total de e-mails enviados, igual às outras seções.",
      },
      {
        type: "fix",
        text: "E-mails enviados não apareciam na aba E-mail do card — enum de tipo de atividade estava incompleto no backend.",
      },
    ],
  },
  {
    version: "1.6.24",
    date: "10/04/2026",
    entries: [
      {
        type: "improvement",
        text: "Dashboard: badge de total no gráfico 'Atividades no Período' (SDR) padronizado — exibe 'X atividades' no canto do cabeçalho.",
      },
      {
        type: "improvement",
        text: "Dashboard Vendedor: gráfico 'Pipeline por Etapa' agora exibe badge com o total de cards no cabeçalho.",
      },
      {
        type: "improvement",
        text: "Exportar PDF do Dashboard agora gera e baixa um arquivo PDF real com todos os KPIs da visão atual (SDR ou Vendedor), em vez de abrir o diálogo de impressão do navegador.",
      },
      {
        type: "improvement",
        text: "Exportar Excel do Dashboard corrigido: exporta os indicadores corretos conforme a visão selecionada (SDR ou Vendedor).",
      },
      {
        type: "improvement",
        text: "Dashboard mobile: filtros empilhados verticalmente, selects ocupando toda a largura, botões Atualizar e Exportar lado a lado com tamanhos iguais.",
      },
      {
        type: "fix",
        text: "Barra de busca de cards não sobrepõe mais a sidebar no mobile.",
      },
      {
        type: "improvement",
        text: "Dashboard SDR: seção 'Cards por Etapa' substituída por 'Atividades no Período' com gráfico de barras por tipo de atividade.",
      },
      {
        type: "improvement",
        text: "Páginas de Atividades e Ligações: filtros reorganizados em painel retrátil, seguindo o padrão das páginas de Clientes e Pessoas.",
      },
      {
        type: "improvement",
        text: "SDR em boards diferentes de Prospecção (board 6): visualização somente leitura — campos bloqueados, botões de edição ocultos e banner de aviso exibido.",
      },
      {
        type: "improvement",
        text: "Board Kanban: botão de três pontos (opções do board) restrito a administradores. Opção 'Exportar Cards' removida.",
      },
    ],
  },
  {
    version: "1.6.23",
    date: "06/04/2026",
    entries: [
      {
        type: "feature",
        text: "Sistema de Cadências: crie conjuntos de metas de atividades (ex: 20 Ligações + 10 E-mails) e dispare a criação automática nas oportunidades mais antigas que ainda não têm aquela atividade pendente.",
      },
      {
        type: "improvement",
        text: "Botão 'Cadências' na página de Atividades para SDRs e Vendedores gerenciarem e dispararem suas cadências.",
      },
    ],
  },
  {
    version: "1.6.22",
    date: "06/04/2026",
    entries: [
      {
        type: "feature",
        text: "Filtro de período no Dashboard: nova opção 'Ontem' para visualizar os KPIs do dia anterior.",
      },
    ],
  },
  {
    version: "1.6.21",
    date: "02/04/2026",
    entries: [
      {
        type: "improvement",
        text: "Dashboard Vendedor totalmente revisado: todos os KPIs agora mostram dados reais filtrados pelo período e pelo vendedor vinculado.",
      },
      {
        type: "improvement",
        text: "Tempo Médio p/ Fechar agora reflete o período selecionado — veja quanto tempo os deals demoram em um mês específico.",
      },
      {
        type: "feature",
        text: "Reuniões Recebidas (SDR): quantas reuniões o time de SDR agendou e enviou para o vendedor no período.",
      },
      {
        type: "feature",
        text: "Propostas Geradas: cards que chegaram à etapa Diagnóstico e Proposta no período.",
      },
      {
        type: "feature",
        text: "Funil de Conversão com 4 taxas reais: Reunião→Qualificação, Qualificação→Proposta, Proposta→Ganho e Taxa Geral do Funil.",
      },
      {
        type: "feature",
        text: "Riscos: Negócios Parados há mais de 7 dias e Propostas em Aberto agora com dados reais.",
      },
      {
        type: "improvement",
        text: "Configurações API4COM: SDRs agora aparecem na lista de ramais, e usuários já vinculados não aparecem mais no formulário.",
      },
    ],
  },
  {
    version: "1.6.20",
    date: "02/04/2026",
    entries: [
      {
        type: "improvement",
        text: "Dashboard SDR totalmente revisado: todos os KPIs agora mostram dados reais filtrados por SDR vinculado ao card.",
      },
      {
        type: "improvement",
        text: "Cards por Etapa: contagem baseada em quando o card entrou na etapa no período selecionado (não o total acumulado), na ordem correta do pipeline.",
      },
      {
        type: "improvement",
        text: "Evolução de Leads: gráfico agora exibe Novos Leads e Reuniões Agendadas por mês — métricas relevantes para o SDR.",
      },
      {
        type: "feature",
        text: "Ranking SDR por reuniões agendadas: mostra quem mais agendou reuniões no período selecionado.",
      },
      {
        type: "feature",
        text: "4 taxas de conversão do funil SDR: Lead→Conectado, Conectado→Agendado, Lead→Agendado e Agendado→Ganho.",
      },
      {
        type: "feature",
        text: "Riscos operacionais: novos indicadores de Leads sem Contato (nenhuma atividade registrada) e Cards Parados há mais de 3 dias sem movimentação.",
      },
    ],
  },
  {
    version: "1.6.19",
    date: "30/03/2026",
    entries: [
      {
        type: "feature",
        text: "Página Ligações: médias por bloco de avaliação (Abertura, Diagnóstico, Fechamento...) exibidas em cards individuais com cor e barra de progresso — calculadas sobre todos os registros filtrados, não só a página atual.",
      },
      {
        type: "improvement",
        text: "Filtro de período na página Ligações substituído pelo seletor padrão do Dashboard: Hoje, Esta Semana, Este Mês, Este Trimestre, Este Ano e Personalizado.",
      },
    ],
  },
  {
    version: "1.6.18",
    date: "30/03/2026",
    entries: [
      {
        type: "feature",
        text: "Automação de nutrição por e-mail: ative o switch na seção 'Automações' do card para iniciar o envio de e-mails diários ao cliente via sistema externo. Quando o cliente responder com interesse, a automação é desligada automaticamente e você recebe uma notificação.",
      },
      {
        type: "improvement",
        text: "Cards em nutrição aparecem ao final de cada lista no Kanban com badge laranja 'Em Nutrição' para identificação rápida.",
      },
      {
        type: "improvement",
        text: "SDR e Vendedor não conseguem avançar o card no pipeline enquanto a nutrição estiver ativa — o sistema exibe um aviso orientando a desativar antes de mover.",
      },
    ],
  },
  {
    version: "1.6.17",
    date: "30/03/2026",
    entries: [
      {
        type: "feature",
        text: "Nova página 'Ligações': visualize e filtre todas as avaliações de ligações geradas pelo agente de IA. Gerentes e admins veem toda a equipe; vendedores veem apenas as próprias ligações.",
      },
      {
        type: "improvement",
        text: "Filtro de vendedor na página de Ligações como dropdown — populado automaticamente com quem já tem avaliações registradas, sem precisar digitar.",
      },
    ],
  },
  {
    version: "1.6.16",
    date: "27/03/2026",
    entries: [
      {
        type: "feature",
        text: "Avaliações de ligações: o agente de IA agora salva diretamente no sistema a transcrição, resumo, próximos passos e avaliação por blocos de cada ligação — com nota final e classificação. Os dados ficam vinculados ao card correspondente.",
      },
    ],
  },
  {
    version: "1.6.15",
    date: "27/03/2026",
    entries: [
      {
        type: "improvement",
        text: "Pipeline: todos os cards agora são criados diretamente em 'Lead Novo' — SDRs, vendedores e cards reabertos entram no funil pelo ponto correto.",
      },
      {
        type: "feature",
        text: "Automações: nova condição 'Criado pelo usuário' no gatilho Card Criado — permite que a automação de atribuição de vendedor dispare apenas para leads que chegam via integração (site), sem afetar cards criados manualmente por SDRs e vendedores.",
      },
    ],
  },
  {
    version: "1.6.14",
    date: "23/03/2026",
    entries: [
      {
        type: "feature",
        text: "Dashboard personalizado por usuário: vendedores e SDRs veem automaticamente apenas seus próprios dados; administradores e gerentes podem usar o novo filtro de usuário no header para visualizar o dashboard de qualquer pessoa da equipe.",
      },
      {
        type: "fix",
        text: "Dashboard: o filtro de período (Hoje, Esta Semana, Este Mês…) agora realmente filtra os dados — antes o valor era enviado mas ignorado pelo servidor.",
      },
      {
        type: "fix",
        text: "Dashboard: 'Abertos no Período' e 'Valor em Pipeline' agora mostram apenas cards criados dentro do período selecionado, não mais o total histórico.",
      },
      {
        type: "improvement",
        text: "Dashboard: Top Performers agora é ordenado pelo valor total faturado (em vez de quantidade de deals), e sempre exibe o ranking completo da equipe mesmo para vendedores e SDRs.",
      },
    ],
  },
  {
    version: "1.6.13",
    date: "20/03/2026",
    entries: [
      {
        type: "fix",
        text: "Relatórios: o filtro 'Filtrar valores do Eixo X' não resetava mais ao abrir o painel de edição de um gráfico já configurado.",
      },
      {
        type: "fix",
        text: "Relatórios: ao filtrar o Eixo X por usuários sem registros no período atual, o gráfico agora exibe as barras com valor 0 em vez de 'Sem dados para exibir'.",
      },
    ],
  },
  {
    version: "1.6.12",
    date: "19/03/2026",
    entries: [
      {
        type: "fix",
        text: "Relatórios: gráfico não ficava mais em branco ao filtrar 'Dividir por' deixando apenas uma série selecionada.",
      },
      {
        type: "feature",
        text: "Relatórios: nova seção 'Filtros Globais' no painel de configuração — permite filtrar os dados por Vendedor, SDR, Etapa ou qualquer outro campo, mesmo quando esses campos já estão ocupados nos eixos X/Y ou no 'Dividir por'. Ideal para ver o desempenho de um vendedor específico sem alterar a estrutura do gráfico.",
      },
    ],
  },
  {
    version: "1.6.11",
    date: "18/03/2026",
    entries: [
      {
        type: "feature",
        text: "Filtros de Canal de Aquisição no board Kanban: dois novos filtros permitem segmentar os cards por canal (ex: Outbound, Inbound) e, ao selecionar um canal, aparece automaticamente o filtro de detalhe correspondente (ex: Cold Call, LinkedIn).",
      },
      {
        type: "improvement",
        text: "Filtros do Kanban agora são salvos automaticamente por board — ao entrar em um card e voltar, os filtros permanecem exatamente como estavam.",
      },
      {
        type: "feature",
        text: "Cards reabertos a partir de negócios perdidos agora exibem um badge 'Reabertura' no kanban e um botão 'Ver card original' nos detalhes do card, facilitando rastrear o histórico do negócio.",
      },
      {
        type: "improvement",
        text: "Correção de dados: cards marcados como perdidos ou ganhos que estavam em listas erradas do pipeline foram movidos automaticamente para as listas corretas (Negócio Perdido / Negócio Ganho) nos boards Prospecção e Aquisição.",
      },
    ],
  },
  {
    version: "1.6.10",
    date: "18/03/2026",
    entries: [
      {
        type: "fix",
        text: "Botões 'Ganho' e 'Perdido' no card agora movem o negócio automaticamente para a lista correta do board (ex: 'Negócio Ganho' no board de Aquisição) — antes apenas marcavam um flag sem mover.",
      },
      {
        type: "improvement",
        text: "Botão 'Ganho' é ocultado automaticamente em boards que não possuem lista de ganho (ex: board de Prospecção), evitando ação inválida.",
      },
      {
        type: "fix",
        text: "Movimentos de card disparados por automações agora aparecem no histórico do card e nos relatórios de Histórico de Etapas — antes ficavam invisíveis.",
      },
    ],
  },
  {
    version: "1.6.9",
    date: "18/03/2026",
    entries: [
      {
        type: "improvement",
        text: "Relatórios: campos Vendedor e SDR adicionados à fonte Histórico de Etapas — agora é possível usar como eixo X ou Dividir por para ver entradas de etapa por responsável.",
      },
      {
        type: "improvement",
        text: "Relatórios: novo filtro de valores do Eixo X — permite selecionar quais categorias exibir no gráfico (ex: mostrar apenas algumas etapas num funil).",
      },
      {
        type: "improvement",
        text: "Relatórios: nova agregação Soma Cumulativa — acumula o valor monetário ao longo do tempo, útil para ver receita acumulada de negócios ganhos.",
      },
      {
        type: "fix",
        text: "Relatórios: corrigido bug na Contagem Cumulativa onde o primeiro ponto já começava com valor incorreto — era contando todos os cards em vez de aplicar os filtros do campo (ex: Negócios Ganhos deveria contar só os ganhos).",
      },
    ],
  },
  {
    version: "1.6.8",
    date: "18/03/2026",
    entries: [
      {
        type: "fix",
        text: "Corrigido bug crítico onde SDRs conseguiam criar cards com responsável vinculado diretamente — o valor era ignorado na criação via Pydantic mas passava em edições. Corrigido no backend (model_copy) e no frontend (remoção explícita do campo no payload de edição).",
      },
      {
        type: "improvement",
        text: "Painel de detalhes dos logs de auditoria em Configurações completamente reformulado: atualizações mostram tabela de comparação antes/depois (somente campos alterados), criações e exclusões mostram o snapshot completo incluindo campos vazios.",
      },
    ],
  },
  {
    version: "1.6.7",
    date: "18/03/2026",
    entries: [
      {
        type: "improvement",
        text: "Logs de Auditoria agora registram o estado completo antes e depois de cada alteração. Em atualizações de cards, boards e usuários é possível ver exatamente o que mudou — valor anterior e valor novo. Em exclusões, o snapshot completo do registro fica salvo para consulta futura.",
      },
      {
        type: "improvement",
        text: "Clientes e Pessoas agora também geram logs de auditoria nas ações de criar, editar e excluir — antes essas ações não eram registradas.",
      },
      {
        type: "improvement",
        text: "Movimentação de card entre listas agora registra a lista de origem e a lista de destino no log. Transferência de responsável registra o responsável anterior e o novo.",
      },
    ],
  },
  {
    version: "1.6.6",
    date: "17/03/2026",
    entries: [
      {
        type: "improvement",
        text: "Logs de Auditoria reformulados: pesquisa manual com botão 'Pesquisar', atalhos de período (Hoje, Ontem, Últimos 7 dias, Este mês), novo filtro por usuário e limite aumentado para 500 registros. Cada log de criação de card agora registra responsável, SDR, lista e valor.",
      },
      {
        type: "fix",
        text: "Correção de segurança: SDR não podia atribuir vendedor pela interface, mas a restrição não era validada no servidor — uma chamada direta à API conseguia burlar isso. Agora o backend força as regras de atribuição independente de como a requisição for feita.",
      },
    ],
  },
  {
    version: "1.6.5",
    date: "17/03/2026",
    entries: [
      {
        type: "feature",
        text: "Filtro de séries no 'Dividir por': ao configurar a divisão de um gráfico (ex: Etapa do Pipeline), agora aparecem checkboxes para escolher exatamente quais séries exibir — muito útil para focar em etapas específicas sem poluir o gráfico com todas as etapas.",
      },
    ],
  },
  {
    version: "1.6.4",
    date: "17/03/2026",
    entries: [
      {
        type: "feature",
        text: "Novo tipo de gráfico: Barras Horizontais. Ideal para funis e rankings com nomes de etapas longos — os rótulos ficam no eixo Y com espaço para leitura confortável.",
      },
      {
        type: "feature",
        text: "Novos campos na fonte 'Histórico de Etapas': Data de Entrada na Etapa (por dia/semana/mês), Data Entrada Prospecção, Aquisição e Expansão. Agora é possível criar gráficos de contagem cumulativa por dia usando 'Dividir por Etapa' para ver o ritmo de entrada de cada etapa ao longo do tempo.",
      },
      {
        type: "improvement",
        text: "Seletor de tipo de gráfico redesenhado: agora exibe 5 ícones por linha sem rótulo de texto, ficando mais compacto. O nome do tipo aparece ao passar o mouse.",
      },
    ],
  },
  {
    version: "1.6.3",
    date: "17/03/2026",
    entries: [
      {
        type: "feature",
        text: "Nova fonte de dados nos relatórios: 'Histórico de Etapas'. Permite criar gráficos de funil mostrando quantos negócios entraram em cada etapa do pipeline dentro de um período — basta selecionar Eixo X = Etapa do Pipeline e Eixo Y = Negócios que Entraram.",
      },
    ],
  },
  {
    version: "1.6.2",
    date: "17/03/2026",
    entries: [
      {
        type: "improvement",
        text: "Agora é possível voltar um card para a etapa anterior do pipeline — mas somente uma etapa por vez. A regra de não pular etapas continua valendo tanto ao avançar quanto ao voltar.",
      },
      {
        type: "improvement",
        text: "Vendedores e SDRs agora visualizam todos os cards do pipeline, independentemente de estarem atribuídos. A restrição de edição continua: cada um só pode editar os cards vinculados a ele.",
      },
    ],
  },
  {
    version: "1.6.1",
    date: "16/03/2026",
    entries: [
      {
        type: "fix",
        text: "Corrigido erro ao clicar em 'Reabrir Negócio' — o sistema tentava criar o card na lista errada e bloqueava a ação. Agora o card reaberto vai direto para a lista Prospecção, como esperado.",
      },
    ],
  },
  {
    version: "1.6.0",
    date: "16/03/2026",
    entries: [
      {
        type: "feature",
        text: "Gamificação agora separa pontos e rankings por board: Prospecção e Aquisição têm rankings independentes, com pontuações distintas para cada tipo de ação realizada em cada board.",
      },
      {
        type: "feature",
        text: "Sistema de comissão para SDR: ao fechar um negócio, o SDR vinculado ao card recebe automaticamente 1/4 dos pontos. Em reuniões realizadas no board Aquisição, o SDR que agendou recebe 1/3 dos pontos.",
      },
      {
        type: "feature",
        text: "Pontos agora são concedidos em mais momentos: criar card, mover card, perder negócio, agendar reunião, realizar ligação, fazer follow-up, concluir tarefa e enviar proposta — cada ação vale pontos de acordo com o board.",
      },
      {
        type: "improvement",
        text: "Rankings calculados automaticamente a cada hora pelo sistema, em vez de recalcular a cada consulta — mais rápido e consistente.",
      },
      {
        type: "improvement",
        text: "Página de Gamificação atualizada: novo seletor de board (Prospecção / Aquisição) nos rankings, cards de perfil com pontos separados por board e posições no ranking exibidas por board.",
      },
      {
        type: "improvement",
        text: "Badges com critério automático agora suportam três tipos de regra: pontos totais, contagem de ações específicas e posição no ranking — todos podendo ser filtrados por board.",
      },
      {
        type: "fix",
        text: "Deletar um badge agora preserva o histórico de conquistas dos usuários que já o tinham — o badge some da lista mas não apaga o registro de quem conquistou.",
      },
    ],
  },
  {
    version: "1.5.3",
    date: "17/03/2026",
    entries: [
      {
        type: "fix",
        text: "Corrigido bug no botão 'Reabrir Negócio': o card era criado mas ficava sem empresa e contato vinculados. Agora empresa e contato do card original são copiados corretamente para o novo card.",
      },
      {
        type: "fix",
        text: "Corrigido erro 403 ao criar card como vendedor ou SDR — o sistema agora permite criar corretamente na lista Prospecção.",
      },
      {
        type: "improvement",
        text: "Na modal de criação de card, o campo 'Lista' agora fica travado para vendedores e SDRs, que só podem criar na lista Prospecção. Admin e Gerente continuam podendo escolher livremente.",
      },
    ],
  },
  {
    version: "1.5.2",
    date: "13/03/2026",
    entries: [
      {
        type: "feature",
        text: "Cinco novos tipos de gráfico nos Relatórios: Área (igual ao de linha, mas com preenchimento abaixo da curva), Dispersão (pontos por categoria), Radar (gráfico aranha, ideal para comparar vendedores em múltiplas métricas), Funil (etapas ordenadas do maior para o menor) e KPI (número grande em destaque com indicador de tendência).",
      },
      {
        type: "feature",
        text: "Novas métricas disponíveis nos Relatórios — fonte Tarefas: Ligações (total), Ligações Concluídas e NoShow (Reuniões). Agora é possível criar gráficos mostrando quantas ligações concluídas e quantos NoShow cada vendedor acumulou por semana.",
      },
      {
        type: "feature",
        text: "Rastreamento de NoShow: reuniões marcadas como NoShow agora ficam registradas no banco de dados com um campo próprio (is_noshow), separando-as de reuniões concluídas normalmente.",
      },
    ],
  },
  {
    version: "1.5.1",
    date: "12/03/2026",
    entries: [
      {
        type: "feature",
        text: "Campos Calculados nos Relatórios: crie métricas derivadas combinando campos existentes com fórmulas aritméticas (ex: [won_count] / [count] * 100 para Taxa de Conversão). Arraste o campo calculado para o eixo Y de qualquer gráfico.",
      },
      {
        type: "feature",
        text: "Autocomplete de campos ao digitar [ na fórmula — selecione o campo da lista sem precisar decorar os nomes.",
      },
      {
        type: "feature",
        text: "Validação da fórmula em tempo real: erros de sintaxe, campos inexistentes e parênteses desbalanceados são detectados antes de salvar.",
      },
    ],
  },
  {
    version: "1.5.0",
    date: "12/03/2026",
    entries: [
      {
        type: "feature",
        text: "Nova página de Atividades: visualize todas as suas atividades pendentes em um único lugar, com filtros por período (hoje, atrasadas, amanhã, semana, todas), tipo, prioridade e responsável. Acessível pelo menu lateral.",
      },
      {
        type: "feature",
        text: "Modo Foco (Iniciar Atividades): disponível para Vendedores e SDRs, permite trabalhar nas atividades em sequência sem sair da página. Cada atividade mostra os dados completos do negócio ao lado — cliente, pessoa de contato, telefones, email, valor, etapa, anotações e mais.",
      },
      {
        type: "feature",
        text: "Dentro do Modo Foco é possível Concluir, Reagendar, marcar NoShow (reuniões), Ligar (ligações), Editar os dados da atividade e Pular para a próxima — tudo sem sair da tela.",
      },
      {
        type: "improvement",
        text: "Atividades processadas (concluídas, reagendadas ou NoShow) são removidas da fila do Modo Foco automaticamente. Atividades puladas permanecem na fila para serem revisitadas.",
      },
      {
        type: "improvement",
        text: "Atividades na página agora exibem no máximo 10 por página, com paginação em todos os filtros incluindo Atrasadas.",
      },
    ],
  },
  {
    version: "1.4.0",
    date: "11/03/2026",
    entries: [
      {
        type: "feature",
        text: "Agent Growth: novo assistente de IA disponível em todas as páginas (botão azul no canto inferior direito). Clique para abrir e escolha uma das opções disponíveis — o assistente responde com base no que você está fazendo no momento. As sugestões mudam dependendo se você está dentro de um card, em um board ou em outra página.",
      },
      {
        type: "feature",
        text: "As ações disponíveis variam de acordo com o seu perfil: Vendedores têm acesso a resumo do negócio, sugestão de próximos passos, geração de e-mails e análise de pipeline. SDRs têm foco em prospecção, cold call e rotina do dia.",
      },
      {
        type: "feature",
        text: "Ações disponíveis para todos: 'O que tenho para fazer hoje' lista suas atividades pendentes e atrasadas; 'Como foi meu dia hoje' analisa suas movimentações, cards avançados e atividades concluídas no dia.",
      },
    ],
  },
  {
    version: "1.3.19",
    date: "11/03/2026",
    entries: [
      {
        type: "feature",
        text: "Notificações nativas do browser: quando um card é atribuído a você, aparece uma notificação no canto da tela — igual às do Gmail e Slack — mesmo com o sistema em outra aba. Ao clicar, vai direto para o card.",
      },
      {
        type: "feature",
        text: "Na primeira vez que entrar no sistema, um aviso aparece pedindo para ativar as notificações do browser. Basta clicar em 'clique aqui para ativar' e aceitar.",
      },
      {
        type: "fix",
        text: "Ao clicar em uma notificação dentro do sistema, agora navega corretamente até o card correspondente.",
      },
    ],
  },
  {
    version: "1.3.18",
    date: "11/03/2026",
    entries: [
      {
        type: "fix",
        text: "O botão 'Ligar' rápido (no canto da barra de abas do card) agora abre uma tela de seleção quando a pessoa tem mais de um número cadastrado — igual ao botão de ligar dentro das atividades. Se tiver apenas um número, continua ligando diretamente.",
      },
    ],
  },
  {
    version: "1.3.17",
    date: "10/03/2026",
    entries: [
      {
        type: "feature",
        text: "Novo botão 'Ligar' na barra de abas do card (ao lado de Atividade, Anotações, Calendário e Arquivos). Com um clique, o sistema cria a atividade de ligação automaticamente e já inicia a chamada — sem precisar preencher formulário. Se já houver uma atividade de ligação em aberto, o botão fica bloqueado e indica que você deve ir até ela para ligar.",
      },
      {
        type: "improvement",
        text: "Ao criar um novo card, agora é obrigatório informar o Tipo de Negócio, o Canal de Aquisição, vincular uma empresa e um contato. O card já nasce com tudo preenchido — sem precisar voltar depois para completar.",
      },
      {
        type: "improvement",
        text: "É possível buscar empresas e contatos existentes diretamente na modal de criação de card, ou cadastrar novos na hora sem perder o que já preencheu.",
      },
    ],
  },
  {
    version: "1.3.16",
    date: "09/03/2026",
    entries: [
      {
        type: "fix",
        text: "Corrigido problema onde o Webhook de automação não disparava quando o card era movido automaticamente por outra automação — apenas disparava em movimentos manuais. Agora o encadeamento de automações funciona corretamente.",
      },
    ],
  },
  {
    version: "1.3.15",
    date: "09/03/2026",
    entries: [
      {
        type: "feature",
        text: "Nova ação no editor de automações: Enviar Webhook. Configure uma URL e o sistema enviará os dados completos do card automaticamente quando a automação disparar. Suporta assinatura de segurança (HMAC) para o receptor validar a autenticidade.",
      },
    ],
  },
  {
    version: "1.3.14",
    date: "09/03/2026",
    entries: [
      {
        type: "feature",
        text: "Quatro novos campos adicionados no Resumo do card: Origem (editável), UTM Campaign, UTM Source e UTM Term. Os três campos UTM são preenchidos automaticamente via integração com sistemas externos.",
      },
    ],
  },
  {
    version: "1.3.13",
    date: "09/03/2026",
    entries: [
      {
        type: "feature",
        text: "Ao clicar em Ligar em uma atividade, se a pessoa tiver mais de um número cadastrado (Principal, WhatsApp ou Comercial), um menu aparece para você escolher qual número quer usar antes de iniciar a chamada.",
      },
    ],
  },
  {
    version: "1.3.12",
    date: "09/03/2026",
    entries: [
      {
        type: "fix",
        text: "Ao editar um cliente, limpar campos opcionais como Nome Fantasia, Email ou Telefone agora salva corretamente — antes, o valor antigo ficava mantido mesmo após apagar.",
      },
    ],
  },
  {
    version: "1.3.11",
    date: "05/03/2026",
    entries: [
      {
        type: "feature",
        text: "Administradores e gerentes agora podem ver quais usuários estão online em tempo real, na página de Configurações.",
      },
      {
        type: "feature",
        text: "Cada usuário agora tem configurações individuais de notificação.",
      },
      {
        type: "improvement",
        text: "Ao sair do sistema, o login é invalidado imediatamente — aumentando a segurança da conta.",
      },
      {
        type: "fix",
        text: "Atualização do sistema de autenticação para maior estabilidade e compatibilidade.",
      },
    ],
  },
  {
    version: "1.3.10",
    date: "04/03/2026",
    entries: [
      {
        type: "improvement",
        text: "Campos do card agora salvam automaticamente enquanto você digita — não é mais necessário clicar em salvar.",
      },
      {
        type: "fix",
        text: "Corrigidas permissões de edição em cards para garantir que apenas os responsáveis possam alterar.",
      },
    ],
  },
  {
    version: "1.3.9",
    date: "03/03/2026",
    entries: [
      {
        type: "feature",
        text: "Novo perfil de acesso: Visualizador. Usuários com esse perfil podem navegar pelo sistema sem poder criar, editar ou excluir nada.",
      },
    ],
  },
  {
    version: "1.3.8",
    date: "02/03/2026",
    entries: [
      {
        type: "improvement",
        text: "Nos relatórios, agora é possível clicar nos gráficos para ver os detalhes dos dados daquele ponto.",
      },
    ],
  },
  {
    version: "1.3.7",
    date: "28/02/2026",
    entries: [
      {
        type: "feature",
        text: "Gerentes e administradores agora podem ver o histórico de pontos de todos os usuários em uma única tela.",
      },
      {
        type: "improvement",
        text: "Histórico de pontos agora mostra a coluna 'Usuário' quando visualizado pela equipe.",
      },
    ],
  },
  {
    version: "1.3.6",
    date: "27/02/2026",
    entries: [
      {
        type: "feature",
        text: "Cada vendedor agora pode consultar seu próprio histórico de pontos de gamificação.",
      },
    ],
  },
  {
    version: "1.3.5",
    date: "25/02/2026",
    entries: [
      {
        type: "improvement",
        text: "Mensagens de erro agora aparecem de forma consistente em todo o sistema.",
      },
      {
        type: "improvement",
        text: "Novas ações disponíveis nas automações: atualizar campo de cliente e atribuir rodízio de SDR.",
      },
    ],
  },
  {
    version: "1.3.4",
    date: "24/02/2026",
    entries: [
      {
        type: "feature",
        text: "Calendário global: visualize todas as atividades do sistema em formato de calendário, com filtros por tipo e responsável.",
      },
    ],
  },
];

// Configuração visual por tipo de entrada
const ENTRY_CONFIG: Record<EntryType, { label: string; icon: React.ElementType; color: string }> = {
  feature: {
    label: "Novidade",
    icon: Sparkles,
    color: "text-blue-500 bg-blue-500/10 border-blue-500/20",
  },
  fix: {
    label: "Corrigido",
    icon: Wrench,
    color: "text-orange-500 bg-orange-500/10 border-orange-500/20",
  },
  improvement: {
    label: "Melhoria",
    icon: Zap,
    color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
  },
};

interface ChangelogModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Modal de changelog acessível, com linguagem simples para todos os usuários.
 *
 * Abre sozinho depois do login e ao clicar na versão do sistema na sidebar.
 *
 * Fecha só pelo X, de propósito: abrindo a cada login, um clique fora
 * dispensaria o aviso sem ninguém ter lido — e é justamente quem fecha sem ler
 * que depois não sabe que a funcionalidade existe.
 */
const ChangelogModal: React.FC<ChangelogModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[3000] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        {/* Cabeçalho */}
        <div className="flex flex-shrink-0 items-center justify-between border-b border-gray-200 px-6 py-5 dark:border-slate-700">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              O que há de novo?
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Atualizações recentes do HSGrowth CRM
            </p>
          </div>
          <button
            onClick={onClose}
            title="Fechar"
            aria-label="Fechar"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-gray-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        {/* Lista de versões */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <div className="space-y-8">
            {CHANGELOG.map((versionItem, versionIndex) => (
              <div key={versionItem.version}>
                {/* Cabeçalho da versão */}
                <div className="mb-3 flex items-center gap-3">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      versionIndex === 0
                        ? "bg-emerald-500 text-white"
                        : "bg-gray-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    v{versionItem.version}
                  </span>
                  <span className="text-xs text-slate-400 dark:text-slate-500">
                    {versionItem.date}
                  </span>
                  {versionIndex === 0 && (
                    <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                      Versão atual
                    </span>
                  )}
                </div>

                {/* Entradas da versão */}
                <div className="space-y-2">
                  {versionItem.entries.map((entry, entryIndex) => {
                    const config = ENTRY_CONFIG[entry.type];
                    const Icon = config.icon;

                    return (
                      <div
                        key={entryIndex}
                        className="flex items-start gap-3 rounded-xl border border-gray-100 bg-gray-50 p-3 dark:border-slate-800 dark:bg-slate-800/50"
                      >
                        {/* Badge de tipo */}
                        <span
                          className={`mt-0.5 flex flex-shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${config.color}`}
                        >
                          <Icon size={10} />
                          {config.label}
                        </span>
                        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                          {entry.text}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Rodapé */}
        <div className="flex-shrink-0 border-t border-gray-200 px-6 py-4 dark:border-slate-700">
          <p className="text-center text-xs text-slate-400 dark:text-slate-500">
            HSGrowth CRM &mdash; desenvolvido internamente pela equipe
          </p>
        </div>
      </div>
    </div>
  );
};

export default ChangelogModal;
