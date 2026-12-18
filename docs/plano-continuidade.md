# Plano de continuidade — HSGrowth CRM

**Atualizado em:** 18/12/2026
**Para quem:** o Claude (ou quem for) que retomar este projeto em outra máquina, sem o
histórico das conversas nem a memória local do Claude.

> **Repositório público.** Este arquivo não tem senha, chave, variável de ambiente nem dado de
> cliente — e nada disso deve ser acrescentado aqui. Segredos ficam só nos arquivos `.env*`
> (fora do git).

Leia também o [`CLAUDE.md`](../CLAUDE.md) da raiz (comandos, arquitetura, armadilhas). Este
documento complementa o `CLAUDE.md` com o **estado do trabalho** e o **jeito de trabalhar**.

---

## 1. Onde paramos

- **Produção e homologação:** **v1.11.47** (17/12/2026). A `main` está igual à produção.
- **Banco de produção:** migration **`6e7f8a9b0c1d`** (head), aplicada em 17/12/2026.
- **Entregues recentemente:**
  - **1.11.42** — vários contatos (pessoas) por card em Vendas.
  - **1.11.43–1.11.47** — ajustes da consultoria Klose no Programa de Parceiros:
    - **A (1.11.43):** listas no lugar de texto livre (Setor → Segmento, UF, Tipo, Origem,
      Região), CNPJ obrigatório, busca da empresa pelo CNPJ.
    - **1.11.44:** listas flutuantes nos formulários de Parcerias.
    - **B (1.11.45):** card do parceiro reorganizado; Aquisição passa a ser
      Potencial → Convidado → **Ativo** (aceitou os termos) → **Ativado** (primeiro uso,
      automático) · Bloqueado · **Perdido**; alerta de 30 dias em Ativo sem oportunidade.
    - **C (1.11.46):** card de Vendas parado há mais de 10 dias **volta a travar o CNPJ**
      ("Parado") e só sai por **pedido de liberação**; parceiro também pode pedir liberação.
    - **1.11.47:** histórico da oportunidade liberada não mostra ao parceiro com quem o CNPJ
      estava.
- **Pendência dessa subida:** avisar o time de Vendas de que card parado voltou a travar o
  CNPJ (uma vendedora concentra quase todos os cards parados).

## 2. O que vem agora (ordem combinada)

Nada abaixo foi começado. **Esperar o usuário mandar começar** cada frente.

### 2.1 Playbook no CRM (Vendas) — próximo

- **Branch:** `feat/playbook-vendas` (spec + 4 planos, revisados em 16/12/2026).
- **Spec:** `docs/superpowers/specs/2026-12-14-playbook-vendas-design.md`
- **Planos** (`docs/superpowers/plans/`), nesta ordem, cada um com release própria:

| Pacote | Plano | Versão | Migration |
|---|---|---|---|
| 1. Painel da etapa (texto) | `2026-12-14-playbook-pacote-1-painel-texto.md` | **1.12.0** | `7f8a9b0c1d2e` (down `6e7f8a9b0c1d`) |
| 2. Checagem ✅/❌ + dias × prazo | `2026-12-14-playbook-pacote-2-checagem.md` | 1.12.1 | — |
| 3. Tour guiado + links do Docs.hs | `2026-12-14-playbook-pacote-3-tour.md` | 1.12.2 | `8a9b0c1d2e3f` (down `7f8a9b0c1d2e`) — subida em 2 etapas |
| 4. Cadência no painel | `2026-12-14-playbook-pacote-4-cadencia.md` | 1.12.3 | — (começa com medição read-only e PARADA) |

- A linha **1.12** é o marco do Playbook (como a 1.11.0 marcou Parcerias).
- Executar com a skill `superpowers:executing-plans` (ou subagent-driven), tarefa por tarefa.

### 2.2 Cadência Serviço – Cobrança — pronta, mas desatualizada

- **Spec:** `docs/superpowers/specs/2026-10-23-cadencia-servico-cobranca-design.md`
- **Plano:** `docs/superpowers/plans/2026-10-23-cadencia-servico-cobranca.md` (11 tarefas)
- **Antes de executar, revisar o plano:** migration aponta para `f0a1b2c3d4e5` (antiga; a head
  hoje é `6e7f8a9b0c1d` ou a do Playbook), versões são da época 1.10, cita uma "reconexão da
  reunião sem commit" que já foi resolvida, e **mexe nos modelos de cadência que o Pacote 4 do
  Playbook lê** — fazer antes do Pacote 4.

### 2.3 Ordem sugerida

1. Playbook, Pacotes 1 → 2 → 3.
2. Cadência de Serviço (depois de revisar o plano).
3. Playbook, Pacote 4.
4. Backlog de ajustes (seção 5), numa rodada só.

## 3. Decisões já tomadas

### Playbook (14/12/2026)
- A **Central de Conhecimento** (63 artigos, PDFs por seção + vídeos) **não entra no CRM**:
  fica no Docs.hs, mantido pela Qualidade. O CRM só leva até lá:
  `https://docshs.healthsafetytech.com/playbook` (build arg `VITE_DOCS_URL` do front no
  Easypanel).
- No CRM: painel por etapa (textos editáveis por admin/gerente, semeados do documento da
  Klose) + tour guiado para usuários novos marcados no cadastro (SDR × vendedor, 9 telas,
  "insistir sem bloquear").
- Ordem: Vendas (boards 6 Prospecção e 7 Aquisição) → Serviços → Parcerias.
- **A etapa Qualificação continua no CRM** (o documento da Klose diz que sai — não vale). O
  dashboard conta a entrada em Qualificação como "reunião qualificada".
- Critério de ICP (porte) pendente com a diretoria → textos saem sem número.
- Tela de Usuários continua só do admin; perfis de Parcerias ficam fora do tour.

### Cadência de Serviço (23/10/2026)
- Só board 2 (Cobrança); começa pelo botão no card; próximo toque N dias úteis depois da
  conclusão do anterior.
- Sequência: D1 WhatsApp, D1 Ligação condicional, D3 E-mail, D6 WhatsApp, D8 Ligação,
  D10 E-mail, D13 WhatsApp, D15 Ligação.
- Mover para Proposta/Operações/Ganho encerra; Perdido agenda "Ligação de reabertura" em 90
  dias corridos. Modelos editáveis em Configurações › Cadências com escopo
  (`vendas` | `servico_cobranca`).

### Gerais
- Boards 6 e 7 têm regras de avanço **por posição da lista**: **não reordenar as listas**.
- Tela nova copia o visual dos boards de Vendas/Serviços (em Parcerias: destaques azuis,
  botões de adicionar verdes, nada de roxo).
- Trava de CNPJ × lead inbound: decidido deixar como está (gerente/admin libera).

## 4. Perguntas em aberto

1. **Qualificação:** a consultora da Klose foi perguntada (16/12) se a etapa sai ou fica. A
   spec assume que fica; se mudar, muda só o texto padrão do Pacote 1.
2. **ICP:** número de porte a definir pela diretoria.
3. **Pacote 4:** a conta de "dia útil" da cadência depende da medição do `day_offset` (tarefa
   1 do plano, com parada para decidir).
4. Link "Cliente/Pessoa no CRM" em Parcerias abre o modal de **edição**; foi sugerido abrir
   em modo leitura — sem resposta.

## 5. Backlog de ajustes (guardado em 26/11/2026)

1. Limite diário de Consulta de CNPJ também para a H&S (vendedor/SDR; números a confirmar).
2. Histórico de consultas para não-admin (cada um vê as próprias).
3. Modal de editar card ainda mostra "Fale com o gerente" na trava de CNPJ, em vez do pedido
   de liberação.
4. 3 testes que às vezes batem no banco real (`test_proposals` ×2, `test_services` ×1):
   corrigir e depois pôr pytest do backend no CI.
5. Proteger a `main` no GitHub (checks obrigatórios) e "apagar branch após merge";
   combinar com o outro dev que produção só sobe depois do homo testado.

Lacuna conhecida: "Esqueci minha senha" não envia e-mail (o admin redefine na tela de
Usuários).

## 6. Como o usuário trabalha (regras para o Claude seguir)

### Comunicação
- **Sempre em português do Brasil.** Código, comentários, UI e mensagens de erro também.
- O usuário está aprendendo React + TypeScript + Tailwind e FastAPI. **Antes** de mexer:
  plano curto (o quê, quais arquivos, por quê, se tem migration). **Depois:** o que mudou,
  com 1 a 3 trechos de código reais explicados. Sempre dizer **o que foi testado e o que não
  foi**.
- Texto feito para outra pessoa (consultora, time) começa com uma linha "Escrito para: …".

### Git
- **Uma branch por tarefa** (`feat/...`, `fix/...`), criada da `main` atualizada.
- **Nunca commitar sem perguntar "posso commitar?"** (salvo liberação explícita para aquela
  execução). Um commit por etapa do plano; a release (`chore(release): vX.Y.Z`) é o último
  commit, separado.
- Commits: conventional commits com escopo, em português **sem acentos**, terminando com a
  linha `Co-Authored-By:` do Claude. Usar `git commit -F - <<'EOF'`.
- **Push, PR e merge são do usuário** (GitHub Desktop; o `gh` não está instalado). Depois do
  push, passar o link `https://github.com/ErickSantos2002/hsgrowth-sistema/pull/new/<branch>`
  com título e descrição prontos para colar (a descrição termina com
  `🤖 Generated with [Claude Code](https://claude.com/claude-code)`).
- Versão em **3 lugares**: `CHANGELOG.md`, `frontend/src/components/common/ChangelogModal.tsx`
  e o rodapé de `frontend/src/layouts/MainLayout.tsx`.
- Feature maior: plano escrito em `docs/superpowers/plans/` (skill `superpowers:writing-plans`)
  e executado etapa por etapa.

### Ambientes
- **Produção:** front `https://hsgrowth.healthsafetytech.com`, API
  `https://growthhsapi.healthsafetytech.com`.
- **Homologação:** front `https://homo-hsgrowth.healthsafetytech.com`, API
  `https://homo-growthhsapi.healthsafetytech.com`. O banco do homo é **cópia da produção
  (dados reais)**. Dados de teste lá são permitidos, marcados com "(Claude)".
- Homo e produção no **Easypanel** puxam a `main`. Fluxo: merge → deploy homo → teste →
  deploy produção.
- ⚠️ **O container local `hsgrowth-api-local` (`backend/docker-compose.local.yml`) aponta
  para o BANCO DE PRODUÇÃO.** Só SELECT; escrita só com autorização. Parar os containers
  depois de usar. **Nunca** rodar `alembic upgrade` no container local.
- `backend/.env.local`: **nunca ler**; se precisar de variável nova, só acrescentar linha.
  No `.env.local` atual o `SMTP_PORT` está estragado, por isso os testes passam
  `-e SMTP_PORT=587`.

### Testes
```bash
export MSYS_NO_PATHCONV=1
docker exec -e SMTP_PORT=587 -e PYTHONPATH=/app -w /app hsgrowth-api-local \
  python -m pytest tests/unit/<arquivo>.py -q -p no:cacheprovider
```
- Os testes usam SQLite em memória; SQL específico de Postgres testar com mock.
- Frontend: `npm run type-check` e `npm run build` em `frontend/`.

### Deploy de migration (o usuário faz)
- No console da API **nova** no Easypanel: `alembic upgrade head` e depois `alembic current`.
  O `alembic` do console só enxerga as migrations que estão **no container que está rodando**
  — por isso a migration vai junto do código (ou numa subida só com ela, quando o código novo
  lê a coluna em toda consulta, como no Pacote 3).
- Digitar os comandos no console à mão (colar gruda caracteres e quebra).
- O `start.sh` não roda migration sozinho de forma confiável — sempre conferir.

### Navegador
- Usar o Chrome do usuário (extensão Claude in Chrome). Fechar as abas que abrir.
- Antes de clicar em algo que abre `window.confirm`, sobrescrever o `confirm` (o diálogo
  trava a extensão).
- Senhas de usuários de teste: gerar aleatórias e nunca mostrar.

## 7. Como retomar

1. Ler este arquivo e o `CLAUDE.md`.
2. `git checkout feat/playbook-vendas` e ler a spec + o plano do Pacote 1.
3. Perguntar ao usuário se pode começar; ele decide a frente.
