# Playbook (Vendas) — Pacote 1: Painel da etapa (texto) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mostrar dentro do card de Vendas (boards 6 e 7) um painel recolhível com o texto do playbook da etapa atual, editável por admin/gerente em Configurações › Playbook.

**Architecture:** Os textos padrão (anexos A e B do documento da Klose) ficam num módulo Python; a tabela `guias_etapa` guarda só as edições (uma linha por lista). `GuiaEtapaService` resolve edição → padrão → nada, filtra os extras pelo canal do card e expõe `GET /cards/{id}/guia-etapa` + CRUD em `/guias-etapa`. No front, `PainelEtapa` (container) + `PainelEtapaView` (apresentação, reaproveitada na pré-visualização de Configurações).

**Tech Stack:** FastAPI, SQLAlchemy, Alembic, Pydantic v2, pytest (SQLite em memória); React 19 + TypeScript + Tailwind, lucide-react, axios.

**Spec:** `docs/superpowers/specs/2026-12-14-playbook-vendas-design.md` (seção "Pacote 1").

**Convenções do projeto (ler antes):**
- Branch: `feat/playbook-vendas` (já existe, com a spec). Um commit por task, mensagem conventional **sem acentos**, terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` (usar `git commit -F - <<'EOF'`). **Perguntar ao usuário antes de cada commit**, salvo liberação explícita.
- Testes rodam no container local (SQLite em memória, não toca banco):
  `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest <arquivos> -q -p no:cacheprovider`
  Nunca passar o mesmo arquivo duas vezes. Testes com a fixture `client` levam ~55 s cada.
- **Nunca** rodar `alembic upgrade` no container local (aponta para o banco de produção).
- Front: `cd frontend && npm run type-check` (usa o tsconfig raiz).

---

## Mapa de arquivos

| Arquivo | Ação | Responsabilidade |
|---|---|---|
| `backend/app/models/guia_etapa.py` | criar | Model `GuiaEtapa` (edições) |
| `backend/app/models/__init__.py` | alterar | registrar o model |
| `backend/alembic/versions/2026_12_17_1000-7f8a9b0c1d2e_guias_etapa.py` | criar | tabela `guias_etapa` |
| `backend/app/services/playbook/__init__.py` | criar | pacote |
| `backend/app/services/playbook/conteudo_padrao.py` | criar | textos padrão + `normalizar_nome_etapa` |
| `backend/app/repositories/guia_etapa_repository.py` | criar | consultas da tabela |
| `backend/app/schemas/guia_etapa.py` | criar | schemas Pydantic |
| `backend/app/services/guia_etapa_service.py` | criar | regra: edição → padrão, filtro por canal, salvar/restaurar |
| `backend/app/api/v1/endpoints/guias_etapa.py` | criar | GET lista do board, PUT, DELETE |
| `backend/app/api/v1/endpoints/cards.py` | alterar | `GET /cards/{id}/guia-etapa` |
| `backend/app/api/v1/__init__.py` | alterar | registrar router |
| `backend/tests/unit/test_guia_etapa.py` | criar | testes de conteúdo, service e endpoints |
| `frontend/src/services/guiaEtapaService.ts` | criar | cliente da API |
| `frontend/src/components/cardDetails/PainelEtapa.tsx` | criar | `PainelEtapaView` + `PainelEtapa` |
| `frontend/src/pages/CardDetails.tsx` | alterar | montar o painel acima das abas |
| `frontend/src/components/settings/PlaybookConfig.tsx` | criar | tela de edição |
| `frontend/src/pages/Settings.tsx` | alterar | aba "Playbook" |
| `CHANGELOG.md`, `frontend/src/components/common/ChangelogModal.tsx`, `frontend/src/layouts/MainLayout.tsx` | alterar | release |

---

### Task 1: Model `GuiaEtapa` + migration

**Files:**
- Create: `backend/app/models/guia_etapa.py`
- Modify: `backend/app/models/__init__.py` (após a linha `from app.models.card_person import CardPerson  # noqa`)
- Create: `backend/alembic/versions/2026_12_17_1000-7f8a9b0c1d2e_guias_etapa.py`
- Test: `backend/tests/unit/test_guia_etapa.py`

- [ ] **Step 1: Escrever o teste que falha**

Criar `backend/tests/unit/test_guia_etapa.py`:

```python
"""
Playbook no CRM (Vendas) — painel da etapa: textos padrão, edições e endpoints.
"""
import pytest
from sqlalchemy.exc import IntegrityError

from app.models.guia_etapa import GuiaEtapa
from tests.unit.test_card_pessoas import listas, _card  # noqa: F401  (fixture e helper)


class TestModel:

    def test_uma_edicao_por_lista(self, db, listas):
        lista = listas["prospeccao"][0]
        db.add(GuiaEtapa(list_id=lista.id, resumo="a", extras=[]))
        db.commit()
        db.add(GuiaEtapa(list_id=lista.id, resumo="b", extras=[]))
        with pytest.raises(IntegrityError):
            db.commit()
        db.rollback()

    def test_extras_guarda_lista_de_dicts(self, db, listas):
        lista = listas["prospeccao"][1]
        extras = [{"titulo": "WhatsApp", "texto": "Oi", "copiavel": True, "canal": "Inbound"}]
        db.add(GuiaEtapa(list_id=lista.id, resumo="r", extras=extras))
        db.commit()
        assert db.query(GuiaEtapa).filter_by(list_id=lista.id).one().extras == extras
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_guia_etapa.py -q -p no:cacheprovider`
Expected: FAIL — `ModuleNotFoundError: No module named 'app.models.guia_etapa'`

- [ ] **Step 3: Criar o model**

`backend/app/models/guia_etapa.py`:

```python
"""
Texto do playbook de uma etapa (lista) de Vendas, quando admin/gerente editou.

O texto padrão (documento da Klose) fica em app/services/playbook/conteudo_padrao.py;
esta tabela guarda só as edições — uma linha por lista. Apagar a linha volta ao padrão.
"""
from datetime import datetime

from sqlalchemy import JSON, Column, DateTime, ForeignKey, Integer, String, Text, func

from app.db.base import Base


class GuiaEtapa(Base):
    __tablename__ = "guias_etapa"

    id = Column(Integer, primary_key=True, index=True)
    list_id = Column(Integer, ForeignKey("lists.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    resumo = Column(String(300), nullable=False, default="")
    objetivo = Column(Text, nullable=True)
    o_que_fazer = Column(Text, nullable=True)
    para_avancar = Column(Text, nullable=True)
    prazo_dias = Column(Integer, nullable=True)
    prazo_texto = Column(String(300), nullable=True)
    se_nao_avancar = Column(Text, nullable=True)
    extras = Column(JSON, nullable=False, default=list)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow, server_default=func.now())
    updated_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    def __repr__(self):
        return f"<GuiaEtapa(list_id={self.list_id})>"
```

Em `backend/app/models/__init__.py`, logo depois de `from app.models.card_person import CardPerson  # noqa`:

```python
# Playbook no CRM: textos do painel da etapa editados por admin/gerente
from app.models.guia_etapa import GuiaEtapa  # noqa
```

- [ ] **Step 4: Criar a migration (aditiva)**

`backend/alembic/versions/2026_12_17_1000-7f8a9b0c1d2e_guias_etapa.py`:

```python
"""Playbook no CRM: textos do painel da etapa editados (tabela guias_etapa)

Revision ID: 7f8a9b0c1d2e
Revises: 6e7f8a9b0c1d
Create Date: 2026-12-17 10:00:00

Aditiva: cria a tabela vazia. O texto padrão fica no código; aqui só entram
as edições feitas em Configurações › Playbook. Pode rodar antes do código.
"""
from alembic import op
import sqlalchemy as sa


revision = '7f8a9b0c1d2e'
down_revision = '6e7f8a9b0c1d'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'guias_etapa',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('list_id', sa.Integer(), sa.ForeignKey('lists.id', ondelete='CASCADE'), nullable=False),
        sa.Column('resumo', sa.String(300), nullable=False, server_default=''),
        sa.Column('objetivo', sa.Text(), nullable=True),
        sa.Column('o_que_fazer', sa.Text(), nullable=True),
        sa.Column('para_avancar', sa.Text(), nullable=True),
        sa.Column('prazo_dias', sa.Integer(), nullable=True),
        sa.Column('prazo_texto', sa.String(300), nullable=True),
        sa.Column('se_nao_avancar', sa.Text(), nullable=True),
        sa.Column('extras', sa.JSON(), nullable=False, server_default='[]'),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.UniqueConstraint('list_id', name='uq_guias_etapa_list_id'),
    )
    op.create_index('ix_guias_etapa_id', 'guias_etapa', ['id'])
    op.create_index('ix_guias_etapa_list_id', 'guias_etapa', ['list_id'])


def downgrade():
    op.drop_index('ix_guias_etapa_list_id', table_name='guias_etapa')
    op.drop_index('ix_guias_etapa_id', table_name='guias_etapa')
    op.drop_table('guias_etapa')
```

Antes de salvar, conferir que o head continua `6e7f8a9b0c1d`:
`grep -l "down_revision = '6e7f8a9b0c1d'" backend/alembic/versions/*.py` deve listar **só** o arquivo novo. Se listar outro, trocar `down_revision` para o head atual.

- [ ] **Step 5: Rodar e ver passar**

Run: o mesmo comando do Step 2.
Expected: `2 passed`

- [ ] **Step 6: Commit** (perguntar antes)

```bash
git add backend/app/models/guia_etapa.py backend/app/models/__init__.py backend/alembic/versions/2026_12_17_1000-7f8a9b0c1d2e_guias_etapa.py backend/tests/unit/test_guia_etapa.py
git commit -F - <<'EOF'
feat(playbook): tabela guias_etapa para as edicoes do painel da etapa

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 2: Textos padrão (anexos A e B) + normalização do nome da etapa

**Files:**
- Create: `backend/app/services/playbook/__init__.py` (vazio)
- Create: `backend/app/services/playbook/conteudo_padrao.py`
- Test: `backend/tests/unit/test_guia_etapa.py` (acrescentar)

- [ ] **Step 1: Escrever o teste que falha**

Acrescentar no fim de `backend/tests/unit/test_guia_etapa.py`:

```python
from app.services.playbook.conteudo_padrao import GUIAS_PADRAO, normalizar_nome_etapa
from tests.unit.test_card_pessoas import NOMES_AQUISICAO, NOMES_PROSPECCAO


class TestConteudoPadrao:

    def test_normaliza_acento_caixa_e_espacos(self):
        assert normalizar_nome_etapa("  Diagnóstico  e   Proposta ") == "diagnostico e proposta"
        assert normalizar_nome_etapa("Qualificação") == "qualificacao"

    def test_toda_etapa_aberta_dos_boards_6_e_7_tem_texto(self):
        abertas = [(6, n) for n in NOMES_PROSPECCAO if "Perdido" not in n] + [
            (7, n) for n in NOMES_AQUISICAO if "Perdido" not in n and "Ganho" not in n
        ]
        faltando = [(b, n) for b, n in abertas if (b, normalizar_nome_etapa(n)) not in GUIAS_PADRAO]
        assert faltando == []

    def test_chaves_ja_estao_normalizadas_e_campos_completos(self):
        for (board_id, nome), guia in GUIAS_PADRAO.items():
            assert board_id in (6, 7)
            assert nome == normalizar_nome_etapa(nome)
            assert guia["resumo"] and guia["objetivo"] and guia["o_que_fazer"] and guia["para_avancar"]
            for extra in guia["extras"]:
                assert set(extra) == {"titulo", "texto", "copiavel", "canal"}
                assert extra["canal"] in (None, "Inbound", "Outbound")

    def test_qualificacao_e_reuniao_agendada_ajustadas(self):
        assert GUIAS_PADRAO[(7, "qualificacao")]["prazo_dias"] == 5
        assert "Qualificação" in GUIAS_PADRAO[(7, "reuniao agendada")]["para_avancar"]
        assert "Comece validando o ICP" not in GUIAS_PADRAO[(7, "diagnostico e proposta")]["o_que_fazer"]
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_guia_etapa.py -q -p no:cacheprovider`
Expected: FAIL — `ModuleNotFoundError: No module named 'app.services.playbook'`

- [ ] **Step 3: Criar o módulo com os textos**

`backend/app/services/playbook/__init__.py`: arquivo vazio.

`backend/app/services/playbook/conteudo_padrao.py`:

```python
"""
Texto padrão do painel da etapa (Playbook no CRM), boards de Vendas.

Fonte: documento da Klose "Playbook no CRM: trilhas de orientação e Central de
Conhecimento [Health & Safety]", anexos A (Prospecção) e B (Aquisição), com os
ajustes da spec 2026-12-14-playbook-vendas-design.md (seção 1.7):
- Qualificação continua no CRM e ganhou texto próprio (aprovado em 14/12/2026);
- Reunião Agendada cita Qualificação (é a entrada nela que conta como reunião qualificada);
- critério de porte do ICP pendente com o CEO: texto sem número.

Chave: (board_id, nome da lista normalizado por normalizar_nome_etapa).
Admin/gerente podem sobrescrever qualquer etapa em Configurações › Playbook
(tabela guias_etapa); apagar a edição volta a este texto.
"""
import re
import unicodedata
from typing import Dict, Optional, Tuple


def normalizar_nome_etapa(nome: str) -> str:
    """Minúsculo, sem acento e com espaços simples: 'Diagnóstico  e Proposta' → 'diagnostico e proposta'."""
    sem_acento = unicodedata.normalize("NFKD", nome or "").encode("ascii", "ignore").decode("ascii")
    return re.sub(r"\s+", " ", sem_acento).strip().lower()


def _extra(titulo: str, texto: str, copiavel: bool = False, canal: Optional[str] = None) -> dict:
    return {"titulo": titulo, "texto": texto, "copiavel": copiavel, "canal": canal}


_O_QUE_O_SISTEMA_FAZ = "O que o sistema faz"

GUIAS_PADRAO: Dict[Tuple[int, str], dict] = {
    # ── Board 6 — Prospecção ──────────────────────────────────────────────
    (6, "lead novo"): {
        "resumo": "Confira o cadastro, pesquise a empresa e inicie a cadência do canal.",
        "objetivo": "Conferir o cadastro e decidir se vale iniciar o contato.",
        "o_que_fazer": (
            "Confira empresa, contato, segmento e cargo.\n"
            "Pesquise a empresa antes do primeiro contato: setor, tipo de operação, porte aproximado, "
            "unidades e turnos.\n"
            "Complete o cadastro (CNPJ, site, LinkedIn, telefone, e-mail).\n"
            "Inicie a cadência do canal."
        ),
        "para_avancar": (
            "Lead válido e dentro do ICP mínimo (o critério de porte está em definição). "
            "Campos: empresa vinculada (nome e segmento), contato vinculado, Tipo de Negócio, "
            "Canal de Aquisição e Canal de Aquisição - Detalhamento."
        ),
        "prazo_dias": 1,
        "prazo_texto": "1 dia.",
        "se_nao_avancar": (
            "Lead fora do ICP. Lead inválido / duplicado / teste. Revenda. "
            "Já cliente / em atendimento interno. Demanda Calibração. Demanda Suporte."
        ),
        "extras": [
            _extra("Inbound", "Tente o primeiro contato em até 5 minutos.", canal="Inbound"),
            _extra("Outbound", "Mapeie de 3 a 5 pessoas da empresa antes de começar.", canal="Outbound"),
        ],
    },
    (6, "prospeccao"): {
        "resumo": "Execute a cadência e registre cada tentativa até o lead responder.",
        "objetivo": "Conseguir o primeiro contato efetivo e gerar interesse.",
        "o_que_fazer": (
            "Execute a cadência e registre cada tentativa como atividade.\n"
            "Se o lead respondeu por um canal, continue nele.\n"
            "Em toda abordagem, peça permissão e diga o motivo do contato.\n"
            "Se a pessoa não é a responsável pelo tema, use o script de gatekeeper para chegar em "
            "Segurança do Trabalho.\n"
            "A cadência para quando o lead responde, agenda, é perdido ou pede para não ser contatado."
        ),
        "para_avancar": (
            "Contato efetivo: o lead respondeu por telefone, WhatsApp, e-mail ou LinkedIn. "
            "A atividade de contato precisa estar registrada. "
            "A empresa vinculada precisa ter nome, tipo de relacionamento e segmento."
        ),
        "prazo_dias": 7,
        "prazo_texto": (
            "7 dias na etapa. Limite total de prospecção: 7 dias para Inbound e de 15 a 20 dias "
            "para Outbound."
        ),
        "se_nao_avancar": (
            "Sem contato / dados inválidos. Não chegamos no responsável pelo tema. "
            "Sem interesse ou sem timing."
        ),
        "extras": [
            _extra(
                "WhatsApp de abertura (Outbound)",
                "Oi, [Nome], tudo bem? Aqui é [Seu Nome] da Health & Safety. Tentei falar contigo há "
                "pouco. Vi que vocês têm operação de [contexto real] aí na [Empresa]. Hoje vocês já "
                "fazem algum tipo de controle ou testagem de álcool antes da jornada?",
                copiavel=True, canal="Outbound",
            ),
            _extra(
                "WhatsApp de abertura (Inbound)",
                "Oi, [Nome], tudo bem? Aqui é [Seu Nome] da Health & Safety. Vi que você demonstrou "
                "interesse em [origem] sobre controle de alcoolemia. Queria te fazer uma pergunta "
                "rápida: hoje vocês já fazem algum tipo de controle ou testagem de álcool na operação?",
                copiavel=True, canal="Inbound",
            ),
            _extra(
                "Gatekeeper",
                "Oi, [Nome], tudo bem? Me ajuda com uma coisa rápida? Não sei se você é a melhor "
                "pessoa, mas estou tentando falar com alguém de segurança do trabalho aí na "
                "[Empresa]. Quem cuida disso hoje?",
                copiavel=True,
            ),
            _extra(
                "Cadência Inbound",
                "Dia 1: warm mail, warm call logo após o e-mail, conexão no LinkedIn, WhatsApp de abertura.\n"
                "Dia 2: warm call, WhatsApp de follow-up.\n"
                "Dia 3: warm mail, warm call, mensagem no LinkedIn se a conexão foi aceita.\n"
                "Dia 4: WhatsApp de insistência leve, warm mail com insight.\n"
                "Dia 5: warm call, e-mail de encerramento, WhatsApp e LinkedIn de encerramento.",
                canal="Inbound",
            ),
            _extra(
                "Cadência Outbound",
                "Dia 1: cold mail de abertura, conexão no LinkedIn.\n"
                "Dia 3: cold call, WhatsApp de abertura, LinkedIn pós-conexão.\n"
                "Dia 5: cold mail de follow-up, WhatsApp de follow-up.\n"
                "Dia 7: cold call, follow-up no LinkedIn.\n"
                "Dia 9: cold mail com insight, cold call, WhatsApp de insistência leve.\n"
                "Dia 11: cold call, encerramento no LinkedIn.\n"
                "Dia 13: cold call, WhatsApp de encerramento, cold mail de encerramento.",
                canal="Outbound",
            ),
        ],
    },
    (6, "conectado"): {
        "resumo": "Faça um mini-diagnóstico curto e proponha a reunião com duas opções de horário.",
        "objetivo": "Confirmar dor, contexto mínimo e persona, e propor a reunião.",
        "o_que_fazer": (
            "Faça um mini-diagnóstico curto.\n"
            "Confirme se você fala com Segurança do Trabalho, Operações, RH ou Diretoria e quem mais "
            "participa da decisão.\n"
            "Proponha a reunião com duas opções de dia e horário."
        ),
        "para_avancar": (
            "O lead confirma um problema ligado à segurança ou ao processo e aceita conversar. "
            "Campos: Tem Implementação?, Tem Pessoas para Manusear?, responsável com nome, e-mail, "
            "cargo e área, Número de Colaboradores e Status do Cliente da empresa, ao menos 1 produto "
            "de interesse, vendedor responsável e uma nota de ao menos 20 caracteres com o problema "
            "identificado. Com o aparelho Phoebus no negócio, crie também a tarefa de reunião."
        ),
        "prazo_dias": 5,
        "prazo_texto": "5 dias.",
        "se_nao_avancar": (
            "Sem interesse ou sem timing. Não chegamos no responsável pelo tema. Lead fora do ICP. "
            "Revenda. Demanda Calibração. Demanda Suporte."
        ),
        "extras": [
            _extra(
                "Perguntas do mini-diagnóstico",
                "Vocês já têm política ou rotina de testes de alcoolemia?\n"
                "Se sim: como acontece, quem faz as medições, quantas pessoas passam por teste, qual é "
                "o maior desafio.\n"
                "Se não: essa necessidade existe na operação? O que faz o tema entrar na pauta "
                "(auditoria, exigência de cliente, crescimento, algum evento)?\n"
                "Quantas pessoas vocês têm em operação direta? Mais de uma unidade?\n"
                "Além de você, quem costuma participar desse tipo de decisão?",
            ),
            _extra(
                "Vale agendar quando",
                "O cenário está mapeado, a dor se conecta a uma solução da Health & Safety e o contato "
                "é influenciador ou decisor.",
            ),
        ],
    },
    (6, "reagendamento"): {
        "resumo": "Fale com o lead em até 24 horas e ofereça duas opções de horário.",
        "objetivo": "Recuperar a reunião desmarcada ou sem comparecimento e garantir nova data.",
        "o_que_fazer": (
            "Fale com o lead em até 24 horas.\n"
            "Retome o motivo da reunião e o que ele ganha com ela.\n"
            "Ofereça duas opções de horário.\n"
            "Trate como continuidade da conversa, não como cobrança."
        ),
        "para_avancar": (
            "Nova reunião com data e horário confirmados: crie a nova tarefa de reunião no card."
        ),
        "prazo_dias": 5,
        "prazo_texto": "5 dias.",
        "se_nao_avancar": "Sem interesse ou sem timing, depois de mais de uma tentativa de remarcar.",
        "extras": [
            _extra(_O_QUE_O_SISTEMA_FAZ, "Quando o vendedor marca no-show na Aquisição, o card volta para esta etapa."),
        ],
    },
    (6, "agendado"): {
        "resumo": "Envie o convite, mande o material de preparação e confirme a presença.",
        "objetivo": "Reunião marcada com decisor ou influenciador, com presença confirmada.",
        "o_que_fazer": (
            "Envie o convite de agenda.\n"
            "Mande um material curto de preparação, de um parágrafo, com o objetivo da reunião e o que "
            "levar.\n"
            "Confirme a presença 24 horas e 1 hora antes.\n"
            "Deixe no card o resumo do contexto para o vendedor: dor, operação e pessoas envolvidas."
        ),
        "para_avancar": "Reunião com data, horário, participante confirmado e dor mapeada.",
        "prazo_dias": 3,
        "prazo_texto": "3 dias.",
        "se_nao_avancar": None,
        "extras": [
            _extra(
                _O_QUE_O_SISTEMA_FAZ,
                "Ao entrar em Agendado, o card é movido para o board Aquisição, etapa Reunião Agendada. "
                "Por isso a coluna Agendado fica vazia. O Tipo de Relacionamento da empresa passa a Prospect.",
            ),
        ],
    },
    # ── Board 7 — Aquisição ───────────────────────────────────────────────
    (7, "reuniao agendada"): {
        "resumo": "Leia o histórico, confirme a presença e abra o roteiro da reunião.",
        "objetivo": "Garantir a presença do cliente e chegar preparado.",
        "o_que_fazer": (
            "Leia o histórico da prospecção.\n"
            "Confira se a dor está resumida no card e se Tem Pessoas para Manusear? foi preenchido.\n"
            "Confirme a presença.\n"
            "Abra o roteiro da reunião."
        ),
        "para_avancar": (
            "O lead entrou na reunião. Só mova o card para Qualificação depois que a reunião "
            "aconteceu: o dashboard conta cada entrada em Qualificação como reunião qualificada. "
            "A reunião precisa estar concluída no card."
        ),
        "prazo_dias": 5,
        "prazo_texto": "5 dias.",
        "se_nao_avancar": None,
        "extras": [
            _extra(
                "Roteiro da reunião",
                "Abertura, 5 min: apresentação, pitch de autoridade, agenda e papel de cada participante.\n"
                "Diagnóstico, 10 a 15 min: situação, dor e impacto.\n"
                "Demonstração, 15 a 20 min: cases, benefícios no cenário do cliente, dimensionamento e preço.\n"
                "Fechamento, 10 min: evento crítico, preço e condições, processo decisório e próximo passo "
                "com data.\n"
                "Referência de ritmo: o cliente fala 80% do tempo.",
            ),
            _extra(
                _O_QUE_O_SISTEMA_FAZ,
                "Se o cliente não comparecer e o no-show for marcado, o card volta para o board "
                "Prospecção, etapa Reagendamento.",
            ),
        ],
    },
    (7, "qualificacao"): {
        "resumo": "Registre o que saiu da reunião e confirme ICP, decisor e dor.",
        "objetivo": (
            "Confirmar, com o que saiu da reunião, que o negócio vale seguir: empresa dentro do ICP, "
            "decisor ou influenciador identificado e dor ligada a uma solução da Health & Safety."
        ),
        "o_que_fazer": (
            "Registre em Anotações o resumo da reunião: se o cliente já testa ou não, a dor principal, "
            "o impacto, o número de equipamentos e unidades, o evento crítico e quem decide.\n"
            "Confirme o papel de cada participante: quem decide, quem influencia e quem valida "
            "tecnicamente.\n"
            "Se ficou validação de TI, integração ou segurança da informação em aberto, combine a "
            "reunião técnica.\n"
            "Crie a atividade do próximo passo."
        ),
        "para_avancar": (
            "Empresa dentro do ICP, decisor ou influenciador confirmado e dor ligada a uma solução da "
            "Health & Safety."
        ),
        "prazo_dias": 5,
        "prazo_texto": "5 dias.",
        "se_nao_avancar": "Fora do ICP. Solução não percebida como crítica. Sem budget aprovado. Prioridade mudou.",
        "extras": [],
    },
    (7, "diagnostico e proposta"): {
        "resumo": "Siga a matriz Diagnóstico + Proposta, anexe a proposta e agende o follow-up.",
        "objetivo": (
            "Mapear processo atual, dor e impacto, demonstrar a solução no cenário do cliente e "
            "apresentar a proposta."
        ),
        "o_que_fazer": (
            "Confirme que a dor se conecta a uma solução da Health & Safety.\n"
            "Siga a matriz Diagnóstico + Proposta.\n"
            "Registre no card, em Anotações: se o cliente já testa ou não, a dor principal, o impacto, "
            "o número de equipamentos e unidades, o evento crítico e quem decide.\n"
            "Adicione os produtos na seção Produto.\n"
            "Anexe a Proposta Comercial em PDF.\n"
            "Preencha a Data esperada de fechamento.\n"
            "Crie a atividade de follow-up."
        ),
        "para_avancar": (
            "Decisor ou influenciador relevante confirmado, em empresa dentro do ICP (o critério de "
            "porte está em definição; demais critérios: Brasil, frota de 50 ou mais e setor aderente). "
            "Processo mapeado, impacto validado e proposta apresentada. O CRM exige a Proposta "
            "Comercial em PDF, a Data esperada de fechamento e um follow-up pendente para passar a "
            "Negociação."
        ),
        "prazo_dias": 10,
        "prazo_texto": "10 dias.",
        "se_nao_avancar": (
            "Fora do ICP. Sem budget aprovado. Prioridade mudou. Solução não percebida como crítica. "
            "Produto não atende / restrição técnica. Proposta fora de timing."
        ),
        "extras": [
            _extra(
                "Referência de preço",
                "Phoebus: R$ 24.500 por equipamento, com o primeiro ano de plataforma e calibração. "
                "Depois de 12 meses, valem a anuidade de plataforma e a calibração do cadastro de "
                "Serviço. Locação a partir de 10 equipamentos. Integrações são orçadas à parte.",
            ),
            _extra(
                "Reunião técnica",
                "Só quando ficou validação de TI, integração ou segurança da informação em aberto. "
                "Defina quem participa e quais perguntas precisam de resposta.",
            ),
        ],
    },
    (7, "negociacao"): {
        "resumo": "Siga a cadência pós-proposta e não deixe o card sem próxima atividade.",
        "objetivo": "Alinhar as condições finais e remover objeções.",
        "o_que_fazer": (
            "Siga a cadência de acompanhamento pós-proposta.\n"
            "Entenda o que pesa na decisão: preço, prioridade ou concorrência.\n"
            "Confirme como a compra é aprovada: quem decide, quando compras e jurídico entram.\n"
            "Não deixe o card sem próxima atividade com data."
        ),
        "para_avancar": (
            "Condições alinhadas e proposta formalmente aceita pelo cliente. Com o aceite, o card "
            "segue para Aguardando Pedido."
        ),
        "prazo_dias": 10,
        "prazo_texto": "10 dias.",
        "se_nao_avancar": (
            "Preço / orçamento. Aprovação interna travada. Perda para concorrência. Lead não deu mais "
            "retorno, depois da proposta e dos follow-ups (referência: 5 tentativas)."
        ),
        "extras": [
            _extra(
                "Cadência pós-proposta",
                "Dia 1: e-mail de recapitulação da proposta e WhatsApp.\n"
                "Dia 3: e-mail e WhatsApp.\n"
                "Dia 8: WhatsApp e áudio.\n"
                "Dia 12: e-mail e WhatsApp.\n"
                "Dia 16: ligação e WhatsApp.\n"
                "Dia 21: WhatsApp e áudio.\n"
                "Dia 30: e-mail e WhatsApp.",
            ),
        ],
    },
    (7, "aguardando pedido"): {
        "resumo": "Confirme o que falta para o pedido sair e mantenha um follow-up com data.",
        "objetivo": (
            "Acompanhar o processo interno de compras do cliente, do aceite até a compra ser efetivada."
        ),
        "o_que_fazer": (
            "Confirme com o cliente o que falta para o pedido sair: pedido de compra, ordem de compra "
            "ou cadastro de fornecedor.\n"
            "Anexe em Arquivos a formalização do aceite (pedido ou print do aceite).\n"
            "Preencha É venda ou locação?.\n"
            "Mantenha um follow-up com data."
        ),
        "para_avancar": (
            "Compra efetivada: pedido de compra recebido. Use o botão Ganho (o CRM exige É venda ou "
            "locação? preenchido)."
        ),
        "prazo_dias": None,
        "prazo_texto": (
            "Sem prazo máximo: o tempo depende do processo de compras do cliente. Mantenha sempre um "
            "follow-up com data."
        ),
        "se_nao_avancar": "Aprovação interna travada. Prioridade mudou. Perda para concorrência.",
        "extras": [],
    },
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: o mesmo comando do Step 2.
Expected: `6 passed`

- [ ] **Step 5: Commit** (perguntar antes)

```bash
git add backend/app/services/playbook/__init__.py backend/app/services/playbook/conteudo_padrao.py backend/tests/unit/test_guia_etapa.py
git commit -F - <<'EOF'
feat(playbook): textos padrao do painel da etapa (Prospeccao e Aquisicao)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 3: Schemas, repository e service

**Files:**
- Create: `backend/app/schemas/guia_etapa.py`
- Create: `backend/app/repositories/guia_etapa_repository.py`
- Create: `backend/app/services/guia_etapa_service.py`
- Test: `backend/tests/unit/test_guia_etapa.py` (acrescentar)

- [ ] **Step 1: Escrever os testes que falham**

Acrescentar no fim de `backend/tests/unit/test_guia_etapa.py`:

```python
from fastapi import HTTPException

from app.models.board import Board
from app.models.list import List as Lista
from app.schemas.guia_etapa import GuiaEtapaDados, GuiaEtapaExtra
from app.services.guia_etapa_service import GuiaEtapaService, filtrar_extras


def _dados(**campos):
    base = dict(resumo="Editado", objetivo="Obj", o_que_fazer="Fazer", para_avancar="Avançar",
                prazo_dias=2, prazo_texto="2 dias.", se_nao_avancar=None, extras=[])
    base.update(campos)
    return GuiaEtapaDados(**base)


class TestFiltroPorCanal:
    EXTRAS = [
        GuiaEtapaExtra(titulo="Todos", texto="t"),
        GuiaEtapaExtra(titulo="In", texto="i", canal="Inbound"),
        GuiaEtapaExtra(titulo="Out", texto="o", canal="Outbound"),
    ]

    @pytest.mark.parametrize("canal,esperado", [
        ("Inbound", ["Todos", "In"]),
        ("outbound", ["Todos", "Out"]),
        ("Base", ["Todos", "In", "Out"]),
        (None, ["Todos", "In", "Out"]),
        ("", ["Todos", "In", "Out"]),
    ])
    def test_filtra(self, canal, esperado):
        assert [e.titulo for e in filtrar_extras(self.EXTRAS, canal)] == esperado


class TestService:

    def test_card_usa_texto_padrao_da_etapa(self, db, listas):
        card = _card(db, listas["aquisicao"][1])  # Qualificação
        guia = GuiaEtapaService(db).guia_do_card(card)
        assert guia.etapa == "Qualificação"
        assert guia.board_id == 7
        assert guia.personalizado is False
        assert guia.prazo_dias == 5

    def test_extras_do_card_seguem_o_canal(self, db, listas):
        card = _card(db, listas["prospeccao"][0])  # Lead Novo
        card.acquisition_channel = "Outbound"
        db.commit()
        guia = GuiaEtapaService(db).guia_do_card(card)
        assert [e.titulo for e in guia.extras] == ["Outbound"]

    def test_edicao_sobrepoe_e_restaurar_volta_ao_padrao(self, db, listas, test_admin_user):
        lista = listas["prospeccao"][2]  # Conectado
        svc = GuiaEtapaService(db)
        salvo = svc.salvar(lista.id, _dados(), test_admin_user)
        assert salvo.resumo == "Editado" and salvo.personalizado is True

        card = _card(db, lista)
        assert svc.guia_do_card(card).resumo == "Editado"

        voltou = svc.restaurar(lista.id)
        assert voltou.personalizado is False
        assert voltou.resumo.startswith("Faça um mini-diagnóstico")

    def test_card_fechado_ou_de_outro_board_nao_tem_guia(self, db, listas, test_board, test_lists):
        card = _card(db, listas["aquisicao"][3])
        card.is_won = 1
        db.commit()
        svc = GuiaEtapaService(db)
        assert svc.guia_do_card(card) is None
        assert svc.guia_do_card(_card(db, test_lists[0])) is None

    def test_etapa_renomeada_sem_edicao_fica_sem_guia(self, db, listas):
        lista = listas["aquisicao"][3]
        lista.name = "Negociação Final"
        db.commit()
        assert GuiaEtapaService(db).guia_do_card(_card(db, lista)) is None

    def test_listar_do_board_traz_so_etapas_abertas(self, db, listas, test_admin_user):
        svc = GuiaEtapaService(db)
        svc.salvar(listas["aquisicao"][0].id, _dados(), test_admin_user)
        itens = svc.listar_do_board(7)
        assert [i.etapa for i in itens] == [
            "Reunião Agendada", "Qualificação", "Diagnóstico e Proposta", "Negociação", "Aguardando Pedido",
        ]
        assert itens[0].personalizado is True and itens[0].tem_padrao is True
        assert itens[1].personalizado is False and itens[1].guia.prazo_dias == 5

    def test_salvar_recusa_board_fora_do_playbook_e_etapa_terminal(self, db, listas, test_lists, test_admin_user):
        svc = GuiaEtapaService(db)
        with pytest.raises(HTTPException) as erro:
            svc.salvar(test_lists[0].id, _dados(), test_admin_user)
        assert erro.value.status_code == 422
        perdido = listas["prospeccao"][5]
        with pytest.raises(HTTPException) as erro:
            svc.salvar(perdido.id, _dados(), test_admin_user)
        assert erro.value.status_code == 422
        with pytest.raises(HTTPException) as erro:
            svc.salvar(999999, _dados(), test_admin_user)
        assert erro.value.status_code == 404
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_guia_etapa.py -q -p no:cacheprovider`
Expected: FAIL — `ModuleNotFoundError: No module named 'app.schemas.guia_etapa'`

- [ ] **Step 3: Criar os schemas**

`backend/app/schemas/guia_etapa.py`:

```python
"""
Schemas do painel da etapa (Playbook no CRM, Vendas).
"""
from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, Field


class GuiaEtapaExtra(BaseModel):
    titulo: str = Field(..., max_length=120)
    texto: str
    copiavel: bool = Field(False, description="Mostra o botão Copiar")
    canal: Optional[Literal["Inbound", "Outbound"]] = Field(None, description="Vazio = vale para todos os canais")


class GuiaEtapaDados(BaseModel):
    """O que admin/gerente edita em Configurações › Playbook."""
    resumo: str = Field(..., max_length=300, description="Linha do painel recolhido")
    objetivo: Optional[str] = None
    o_que_fazer: Optional[str] = None
    para_avancar: Optional[str] = None
    prazo_dias: Optional[int] = Field(None, ge=0, le=365)
    prazo_texto: Optional[str] = Field(None, max_length=300)
    se_nao_avancar: Optional[str] = None
    extras: List[GuiaEtapaExtra] = Field(default_factory=list)


class GuiaEtapaResponse(GuiaEtapaDados):
    list_id: int
    board_id: int
    etapa: str = Field(..., description="Nome da lista")
    personalizado: bool = Field(..., description="True = texto editado; False = texto do documento")
    updated_at: Optional[datetime] = None


class GuiaEtapaItemBoard(BaseModel):
    """Uma etapa do board na tela de Configurações."""
    list_id: int
    etapa: str
    personalizado: bool
    tem_padrao: bool = Field(..., description="Existe texto do documento para esta etapa")
    guia: Optional[GuiaEtapaResponse] = None
```

- [ ] **Step 4: Criar o repository**

`backend/app/repositories/guia_etapa_repository.py`:

```python
"""
Consultas da tabela guias_etapa. Não faz commit — quem decide é o service.
"""
from typing import Optional

from sqlalchemy.orm import Session

from app.models.guia_etapa import GuiaEtapa


class GuiaEtapaRepository:

    def __init__(self, db: Session):
        self.db = db

    def buscar_por_lista(self, list_id: int) -> Optional[GuiaEtapa]:
        return self.db.query(GuiaEtapa).filter(GuiaEtapa.list_id == list_id).first()

    def gravar(self, list_id: int, campos: dict, updated_by_id: Optional[int]) -> GuiaEtapa:
        guia = self.buscar_por_lista(list_id)
        if guia is None:
            guia = GuiaEtapa(list_id=list_id)
            self.db.add(guia)
        for chave, valor in campos.items():
            setattr(guia, chave, valor)
        guia.updated_by_id = updated_by_id
        self.db.flush()
        return guia

    def remover(self, guia: GuiaEtapa) -> None:
        self.db.delete(guia)
        self.db.flush()
```

- [ ] **Step 5: Criar o service**

`backend/app/services/guia_etapa_service.py`:

```python
"""
Painel da etapa (Playbook no CRM, Vendas): resolve o texto de cada etapa.

Ordem: edição de admin/gerente (tabela guias_etapa) → texto padrão do documento
(app/services/playbook/conteudo_padrao.py) → sem guia.
"""
from typing import Iterable, List, Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.card import Card
from app.models.list import List as Lista
from app.models.user import User
from app.repositories.guia_etapa_repository import GuiaEtapaRepository
from app.schemas.guia_etapa import GuiaEtapaDados, GuiaEtapaExtra, GuiaEtapaItemBoard, GuiaEtapaResponse
from app.services.playbook.conteudo_padrao import GUIAS_PADRAO, normalizar_nome_etapa

BOARDS_PLAYBOOK = (6, 7)  # Prospecção e Aquisição


def filtrar_extras(extras: Iterable[GuiaEtapaExtra], canal: Optional[str]) -> List[GuiaEtapaExtra]:
    """Inbound/Outbound mostram os blocos sem canal + os do canal; outro canal ou vazio mostra todos."""
    canal_norm = (canal or "").strip().lower()
    if canal_norm not in ("inbound", "outbound"):
        return list(extras)
    return [e for e in extras if e.canal is None or e.canal.lower() == canal_norm]


def _etapa_terminal(lista: Lista) -> bool:
    return bool(lista.is_done_stage or lista.is_lost_stage)


class GuiaEtapaService:

    def __init__(self, db: Session):
        self.db = db
        self.repo = GuiaEtapaRepository(db)

    # ── leitura ──────────────────────────────────────────────────────────
    def _padrao(self, lista: Lista) -> Optional[GuiaEtapaDados]:
        bruto = GUIAS_PADRAO.get((lista.board_id, normalizar_nome_etapa(lista.name)))
        return GuiaEtapaDados(**bruto) if bruto else None

    def guia_da_lista(self, lista: Lista) -> Optional[GuiaEtapaResponse]:
        if lista.board_id not in BOARDS_PLAYBOOK or _etapa_terminal(lista):
            return None
        editada = self.repo.buscar_por_lista(lista.id)
        if editada is not None:
            dados = GuiaEtapaDados(
                resumo=editada.resumo,
                objetivo=editada.objetivo,
                o_que_fazer=editada.o_que_fazer,
                para_avancar=editada.para_avancar,
                prazo_dias=editada.prazo_dias,
                prazo_texto=editada.prazo_texto,
                se_nao_avancar=editada.se_nao_avancar,
                extras=[GuiaEtapaExtra(**e) for e in (editada.extras or [])],
            )
            return GuiaEtapaResponse(
                **dados.model_dump(), list_id=lista.id, board_id=lista.board_id, etapa=lista.name,
                personalizado=True, updated_at=editada.updated_at,
            )
        padrao = self._padrao(lista)
        if padrao is None:
            return None
        return GuiaEtapaResponse(
            **padrao.model_dump(), list_id=lista.id, board_id=lista.board_id, etapa=lista.name,
            personalizado=False,
        )

    def guia_do_card(self, card: Card) -> Optional[GuiaEtapaResponse]:
        if card.is_won != 0:
            return None
        lista = self.db.get(Lista, card.list_id)
        if lista is None:
            return None
        guia = self.guia_da_lista(lista)
        if guia is None:
            return None
        guia.extras = filtrar_extras(guia.extras, card.acquisition_channel)
        return guia

    def listar_do_board(self, board_id: int) -> List[GuiaEtapaItemBoard]:
        if board_id not in BOARDS_PLAYBOOK:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                                detail="O playbook existe só para os boards Prospecção e Aquisição.")
        listas = (
            self.db.query(Lista)
            .filter(Lista.board_id == board_id)
            .order_by(Lista.position.asc(), Lista.id.asc())
            .all()
        )
        itens = []
        for lista in listas:
            if _etapa_terminal(lista):
                continue
            guia = self.guia_da_lista(lista)
            itens.append(GuiaEtapaItemBoard(
                list_id=lista.id,
                etapa=lista.name,
                personalizado=bool(guia and guia.personalizado),
                tem_padrao=self._padrao(lista) is not None,
                guia=guia,
            ))
        return itens

    # ── escrita ──────────────────────────────────────────────────────────
    def _lista_editavel(self, list_id: int) -> Lista:
        lista = self.db.get(Lista, list_id)
        if lista is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Etapa não encontrada.")
        if lista.board_id not in BOARDS_PLAYBOOK or _etapa_terminal(lista):
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                                detail="O playbook só tem texto para as etapas abertas de Prospecção e Aquisição.")
        return lista

    def salvar(self, list_id: int, dados: GuiaEtapaDados, usuario: User) -> GuiaEtapaResponse:
        lista = self._lista_editavel(list_id)
        campos = dados.model_dump()
        campos["extras"] = [e.model_dump() for e in dados.extras]
        self.repo.gravar(lista.id, campos, usuario.id)
        self.db.commit()
        return self.guia_da_lista(lista)

    def restaurar(self, list_id: int) -> Optional[GuiaEtapaResponse]:
        lista = self._lista_editavel(list_id)
        editada = self.repo.buscar_por_lista(lista.id)
        if editada is not None:
            self.repo.remover(editada)
            self.db.commit()
        return self.guia_da_lista(lista)
```

- [ ] **Step 6: Rodar e ver passar**

Run: o mesmo comando do Step 2.
Expected: `18 passed` (2 model + 4 conteúdo + 5 filtro + 7 service)

- [ ] **Step 7: Commit** (perguntar antes)

```bash
git add backend/app/schemas/guia_etapa.py backend/app/repositories/guia_etapa_repository.py backend/app/services/guia_etapa_service.py backend/tests/unit/test_guia_etapa.py
git commit -F - <<'EOF'
feat(playbook): service do painel da etapa (edicao, texto padrao e canal)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 4: Endpoints

**Files:**
- Create: `backend/app/api/v1/endpoints/guias_etapa.py`
- Modify: `backend/app/api/v1/endpoints/cards.py` (imports no topo; endpoint novo logo antes de `@router.get(\n    "/search/global",`)
- Modify: `backend/app/api/v1/__init__.py` (linha 7 e após a linha 51)
- Test: `backend/tests/unit/test_guia_etapa.py` (acrescentar)

- [ ] **Step 1: Escrever os testes que falham**

Acrescentar no fim de `backend/tests/unit/test_guia_etapa.py`:

```python
from fastapi.testclient import TestClient


class TestEndpoints:

    def test_fluxo_completo(self, client: TestClient, admin_headers, salesperson_headers, db, listas):
        lista = listas["prospeccao"][1]  # Prospecção
        card = _card(db, lista)
        card.acquisition_channel = "Inbound"
        db.commit()

        r = client.get(f"/api/v1/cards/{card.id}/guia-etapa", headers=admin_headers)
        assert r.status_code == 200
        corpo = r.json()
        assert corpo["etapa"] == "Prospecção" and corpo["personalizado"] is False
        assert all(e["canal"] in (None, "Inbound") for e in corpo["extras"])

        r = client.get("/api/v1/guias-etapa", params={"board_id": 6}, headers=admin_headers)
        assert r.status_code == 200
        assert [i["etapa"] for i in r.json()] == ["Lead Novo", "Prospecção", "Conectado", "Reagendamento", "Agendado"]

        novo = {"resumo": "Novo resumo", "extras": [{"titulo": "X", "texto": "y", "copiavel": True}]}
        assert client.put(f"/api/v1/guias-etapa/{lista.id}", json=novo, headers=salesperson_headers).status_code == 403
        r = client.put(f"/api/v1/guias-etapa/{lista.id}", json=novo, headers=admin_headers)
        assert r.status_code == 200 and r.json()["personalizado"] is True

        r = client.get(f"/api/v1/cards/{card.id}/guia-etapa", headers=admin_headers)
        assert r.json()["resumo"] == "Novo resumo"

        r = client.delete(f"/api/v1/guias-etapa/{lista.id}", headers=admin_headers)
        assert r.status_code == 200 and r.json()["personalizado"] is False
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_guia_etapa.py -q -p no:cacheprovider -k TestEndpoints`
Expected: FAIL — `assert 404 == 200` no primeiro GET.

- [ ] **Step 3: Criar o router de Configurações**

`backend/app/api/v1/endpoints/guias_etapa.py`:

```python
"""
Configurações › Playbook: textos do painel da etapa (boards Prospecção e Aquisição).
Só admin e gerente.
"""
from typing import Any, List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import require_manager_or_admin
from app.db.session import get_db
from app.models.user import User
from app.schemas.guia_etapa import GuiaEtapaDados, GuiaEtapaItemBoard, GuiaEtapaResponse
from app.services.guia_etapa_service import GuiaEtapaService

router = APIRouter()


@router.get("", response_model=List[GuiaEtapaItemBoard], summary="Etapas do board com o texto do painel")
async def listar_guias_do_board(
    board_id: int = Query(..., description="6 = Prospecção, 7 = Aquisição"),
    current_user: User = Depends(require_manager_or_admin()),
    db: Session = Depends(get_db),
) -> Any:
    return GuiaEtapaService(db).listar_do_board(board_id)


@router.put("/{list_id}", response_model=GuiaEtapaResponse, summary="Editar o texto do painel de uma etapa")
async def salvar_guia(
    list_id: int,
    dados: GuiaEtapaDados,
    current_user: User = Depends(require_manager_or_admin()),
    db: Session = Depends(get_db),
) -> Any:
    return GuiaEtapaService(db).salvar(list_id, dados, current_user)


@router.delete("/{list_id}", response_model=Optional[GuiaEtapaResponse], summary="Voltar ao texto do documento")
async def restaurar_guia(
    list_id: int,
    current_user: User = Depends(require_manager_or_admin()),
    db: Session = Depends(get_db),
) -> Any:
    return GuiaEtapaService(db).restaurar(list_id)
```

- [ ] **Step 4: Registrar o router**

Em `backend/app/api/v1/__init__.py`, linha 7: acrescentar `, guias_etapa` ao fim da lista de imports de `app.api.v1.endpoints`.
Logo após `api_router.include_router(email_templates.router, prefix="/email-templates", tags=["Email Templates"])`:

```python
api_router.include_router(guias_etapa.router, prefix="/guias-etapa", tags=["Playbook"])
```

- [ ] **Step 5: Endpoint do card**

Em `backend/app/api/v1/endpoints/cards.py`, junto dos imports das pessoas (linhas 20–22):

```python
from app.schemas.guia_etapa import GuiaEtapaResponse
from app.services.guia_etapa_service import GuiaEtapaService
```

Logo antes de `@router.get(\n    "/search/global",`:

```python
@router.get(
    "/{card_id}/guia-etapa",
    response_model=Optional[GuiaEtapaResponse],
    summary="Painel da etapa (playbook)",
    description="Texto do playbook da etapa atual do card (Prospecção/Aquisição). null se não houver.",
)
async def guia_da_etapa_do_card(
    card_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    card = CardService(db).get_card_by_id(card_id, current_user)
    return GuiaEtapaService(db).guia_do_card(card)
```

- [ ] **Step 6: Rodar e ver passar**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_guia_etapa.py -q -p no:cacheprovider`
Expected: `19 passed`

- [ ] **Step 7: Rodar as suítes vizinhas (não quebrou rota do card)**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_card_pessoas.py tests/unit/test_card_pessoas_integracao.py tests/unit/test_card_pessoas_travas.py -q -p no:cacheprovider`
Expected: todos passam.

- [ ] **Step 8: Commit** (perguntar antes)

```bash
git add backend/app/api/v1/endpoints/guias_etapa.py backend/app/api/v1/endpoints/cards.py backend/app/api/v1/__init__.py backend/tests/unit/test_guia_etapa.py
git commit -F - <<'EOF'
feat(playbook): endpoints do painel da etapa e de Configuracoes > Playbook

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 5: Painel no card (frontend)

**Files:**
- Create: `frontend/src/services/guiaEtapaService.ts`
- Create: `frontend/src/components/cardDetails/PainelEtapa.tsx`
- Modify: `frontend/src/pages/CardDetails.tsx` (import; inserir entre `<div className="px-6 pb-6 pt-0 sm:min-h-full">` e `{/* Sistema de Abas */}`)

- [ ] **Step 1: Cliente da API**

`frontend/src/services/guiaEtapaService.ts`:

```ts
import api from "./api";

export type CanalGuia = "Inbound" | "Outbound";

export interface GuiaEtapaExtra {
  titulo: string;
  texto: string;
  copiavel: boolean;
  canal: CanalGuia | null;
}

export interface GuiaEtapaDados {
  resumo: string;
  objetivo: string | null;
  o_que_fazer: string | null;
  para_avancar: string | null;
  prazo_dias: number | null;
  prazo_texto: string | null;
  se_nao_avancar: string | null;
  extras: GuiaEtapaExtra[];
}

export interface GuiaEtapa extends GuiaEtapaDados {
  list_id: number;
  board_id: number;
  etapa: string;
  personalizado: boolean;
  updated_at: string | null;
}

export interface GuiaEtapaItemBoard {
  list_id: number;
  etapa: string;
  personalizado: boolean;
  tem_padrao: boolean;
  guia: GuiaEtapa | null;
}

class GuiaEtapaService {
  async doCard(cardId: number): Promise<GuiaEtapa | null> {
    const r = await api.get<GuiaEtapa | null>(`/api/v1/cards/${cardId}/guia-etapa`);
    return r.data;
  }

  async listarDoBoard(boardId: number): Promise<GuiaEtapaItemBoard[]> {
    const r = await api.get<GuiaEtapaItemBoard[]>("/api/v1/guias-etapa", { params: { board_id: boardId } });
    return r.data;
  }

  async salvar(listId: number, dados: GuiaEtapaDados): Promise<GuiaEtapa> {
    const r = await api.put<GuiaEtapa>(`/api/v1/guias-etapa/${listId}`, dados);
    return r.data;
  }

  async restaurar(listId: number): Promise<GuiaEtapa | null> {
    const r = await api.delete<GuiaEtapa | null>(`/api/v1/guias-etapa/${listId}`);
    return r.data;
  }
}

export default new GuiaEtapaService();
```

- [ ] **Step 2: Componente do painel**

`frontend/src/components/cardDetails/PainelEtapa.tsx`:

```tsx
import { useEffect, useState } from "react";
import { BookOpen, ChevronDown, ChevronUp, Copy } from "lucide-react";
import guiaEtapaService, { GuiaEtapaDados } from "../../services/guiaEtapaService";
import { showError, showSuccess } from "../../utils/toast";

/** Bloco de texto do painel: título pequeno + texto com quebras de linha. */
function Bloco({ titulo, texto }: { titulo: string; texto: string | null }) {
  if (!texto) return null;
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{titulo}</p>
      <p className="mt-1 whitespace-pre-line text-sm text-slate-700 dark:text-slate-200">{texto}</p>
    </div>
  );
}

async function copiar(texto: string) {
  try {
    await navigator.clipboard.writeText(texto);
    showSuccess("Copiado");
  } catch {
    showError("Não foi possível copiar");
  }
}

interface PainelEtapaViewProps {
  etapa: string;
  guia: GuiaEtapaDados;
  aberto: boolean;
  onAlternar: () => void;
}

/** Só apresentação: usado no card e na pré-visualização de Configurações › Playbook. */
export function PainelEtapaView({ etapa, guia, aberto, onAlternar }: PainelEtapaViewProps) {
  const prazo = guia.prazo_dias != null ? `Prazo: ${guia.prazo_dias} ${guia.prazo_dias === 1 ? "dia" : "dias"}` : null;
  return (
    <div className="rounded-lg border border-blue-200 bg-blue-50/60 dark:border-blue-900/60 dark:bg-blue-950/30">
      <button onClick={onAlternar} className="flex w-full items-start gap-3 px-4 py-3 text-left">
        <BookOpen size={18} className="mt-0.5 flex-shrink-0 text-blue-500" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {etapa}
            {prazo && <span className="font-normal text-slate-500 dark:text-slate-400"> · {prazo}</span>}
          </p>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">{guia.resumo}</p>
        </div>
        <span className="flex flex-shrink-0 items-center gap-1 text-xs text-blue-600 dark:text-blue-400">
          {aberto ? <>Ver menos <ChevronUp size={14} /></> : <>Ver mais <ChevronDown size={14} /></>}
        </span>
      </button>

      {aberto && (
        <div className="space-y-4 border-t border-blue-200 px-4 py-4 dark:border-blue-900/60">
          <Bloco titulo="Objetivo" texto={guia.objetivo} />
          <Bloco titulo="O que fazer agora" texto={guia.o_que_fazer} />
          <Bloco titulo="Para avançar" texto={guia.para_avancar} />
          <Bloco titulo="Prazo da etapa" texto={guia.prazo_texto} />
          <Bloco titulo="Se não avançar" texto={guia.se_nao_avancar} />
          {guia.extras.map((extra, i) => (
            <div key={i} className="rounded-md border border-gray-200 bg-white/70 p-3 dark:border-slate-700 dark:bg-slate-900/40">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{extra.titulo}</p>
                {extra.copiavel && (
                  <button
                    onClick={() => copiar(extra.texto)}
                    className="flex items-center gap-1 rounded border border-gray-200 px-2 py-0.5 text-xs text-slate-600 hover:bg-gray-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <Copy size={12} /> Copiar
                  </button>
                )}
              </div>
              <p className="mt-1 whitespace-pre-line text-sm text-slate-700 dark:text-slate-200">{extra.texto}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const TRINTA_DIAS_MS = 30 * 24 * 60 * 60 * 1000;

function abertoInicial(userId?: number, userCreatedAt?: string): boolean {
  const salvo = userId ? localStorage.getItem(`painelEtapa:aberto:${userId}`) : null;
  if (salvo !== null) return salvo === "1";
  if (!userCreatedAt) return false;
  return Date.now() - new Date(userCreatedAt).getTime() < TRINTA_DIAS_MS;
}

interface PainelEtapaProps {
  cardId: number;
  listId: number;
  userId?: number;
  userCreatedAt?: string;
}

/** Busca o texto da etapa atual e lembra, por usuário, se o painel fica aberto. */
export default function PainelEtapa({ cardId, listId, userId, userCreatedAt }: PainelEtapaProps) {
  const [guia, setGuia] = useState<Awaited<ReturnType<typeof guiaEtapaService.doCard>>>(null);
  const [aberto, setAberto] = useState(() => abertoInicial(userId, userCreatedAt));

  useEffect(() => {
    let ativo = true;
    guiaEtapaService
      .doCard(cardId)
      .then((g) => ativo && setGuia(g))
      .catch(() => ativo && setGuia(null)); // painel é ajuda: falha não atrapalha o card
    return () => {
      ativo = false;
    };
  }, [cardId, listId]);

  if (!guia) return null;

  const alternar = () => {
    const novo = !aberto;
    setAberto(novo);
    if (userId) localStorage.setItem(`painelEtapa:aberto:${userId}`, novo ? "1" : "0");
  };

  return (
    <div className="mb-4 mt-4" data-tour="painel-etapa">
      <PainelEtapaView etapa={guia.etapa} guia={guia} aberto={aberto} onAlternar={alternar} />
    </div>
  );
}
```

- [ ] **Step 3: Montar no card**

Em `frontend/src/pages/CardDetails.tsx`, junto dos outros imports de `../components/cardDetails/...`:

```tsx
import PainelEtapa from "../components/cardDetails/PainelEtapa";
```

Trocar:

```tsx
          <div className="px-6 pb-6 pt-0 sm:min-h-full">
            {/* Sistema de Abas */}
```

por:

```tsx
          <div className="px-6 pb-6 pt-0 sm:min-h-full">
            {/* Painel da etapa (playbook): só Prospecção/Aquisição, card aberto */}
            {(card.board_id === 6 || card.board_id === 7) && !card.is_won && !card.is_lost && (
              <PainelEtapa
                cardId={card.id}
                listId={card.list_id}
                userId={currentUser?.id}
                userCreatedAt={currentUser?.created_at}
              />
            )}
            {/* Sistema de Abas */}
```

(`Card.is_won` e `Card.is_lost` são `boolean` em `frontend/src/types/index.ts:118-119`.)

- [ ] **Step 4: Type-check**

Run: `cd frontend && npm run type-check`
Expected: sem erros.

- [ ] **Step 5: Commit** (perguntar antes)

```bash
git add frontend/src/services/guiaEtapaService.ts frontend/src/components/cardDetails/PainelEtapa.tsx frontend/src/pages/CardDetails.tsx
git commit -F - <<'EOF'
feat(playbook): painel da etapa no card de Vendas

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 6: Configurações › Playbook (frontend)

**Files:**
- Create: `frontend/src/components/settings/PlaybookConfig.tsx`
- Modify: `frontend/src/pages/Settings.tsx` (import ~linha 24; `type Tab` linha 27; `tabs.push` junto do de "cadence_templates"; render perto de `{abaVisivel === "regras_cnpj" && <RegrasCnpjConfig />}`)

- [ ] **Step 1: Componente de edição**

`frontend/src/components/settings/PlaybookConfig.tsx`:

```tsx
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import guiaEtapaService, {
  CanalGuia,
  GuiaEtapaDados,
  GuiaEtapaExtra,
  GuiaEtapaItemBoard,
} from "../../services/guiaEtapaService";
import { PainelEtapaView } from "../cardDetails/PainelEtapa";
import { showError, showSuccess } from "../../utils/toast";
import { useConfirm } from "../../contexts/ConfirmContext";

const BOARDS = [
  { id: 6, nome: "Prospecção" },
  { id: 7, nome: "Aquisição" },
];

const VAZIO: GuiaEtapaDados = {
  resumo: "", objetivo: null, o_que_fazer: null, para_avancar: null,
  prazo_dias: null, prazo_texto: null, se_nao_avancar: null, extras: [],
};

const campo = "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-white";
const rotulo = "mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500";

function TextoLongo({ label, valor, onChange }: { label: string; valor: string | null; onChange: (v: string | null) => void }) {
  return (
    <div>
      <label className={rotulo}>{label}</label>
      <textarea rows={4} className={campo} value={valor ?? ""} onChange={(e) => onChange(e.target.value || null)} />
    </div>
  );
}

export default function PlaybookConfig() {
  const { confirm } = useConfirm();
  const [boardId, setBoardId] = useState(6);
  const [itens, setItens] = useState<GuiaEtapaItemBoard[]>([]);
  const [listId, setListId] = useState<number | null>(null);
  const [form, setForm] = useState<GuiaEtapaDados>(VAZIO);
  const [salvando, setSalvando] = useState(false);

  const carregar = async (manterLista?: number | null) => {
    try {
      const lista = await guiaEtapaService.listarDoBoard(boardId);
      setItens(lista);
      const alvo = lista.find((i) => i.list_id === manterLista) ?? lista[0] ?? null;
      setListId(alvo?.list_id ?? null);
      setForm(alvo?.guia ? { ...VAZIO, ...alvo.guia } : VAZIO);
    } catch {
      showError("Erro ao carregar o playbook");
    }
  };

  useEffect(() => {
    carregar(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardId]);

  const selecionar = (item: GuiaEtapaItemBoard) => {
    setListId(item.list_id);
    setForm(item.guia ? { ...VAZIO, ...item.guia } : VAZIO);
  };

  const set = <K extends keyof GuiaEtapaDados>(chave: K, valor: GuiaEtapaDados[K]) => setForm((f) => ({ ...f, [chave]: valor }));
  const setExtra = (i: number, mudanca: Partial<GuiaEtapaExtra>) =>
    set("extras", form.extras.map((e, j) => (j === i ? { ...e, ...mudanca } : e)));
  const moverExtra = (i: number, delta: number) => {
    const novos = [...form.extras];
    const j = i + delta;
    if (j < 0 || j >= novos.length) return;
    [novos[i], novos[j]] = [novos[j], novos[i]];
    set("extras", novos);
  };

  const salvar = async () => {
    if (!listId) return;
    if (!form.resumo.trim()) {
      showError("O resumo é obrigatório");
      return;
    }
    setSalvando(true);
    try {
      await guiaEtapaService.salvar(listId, form);
      showSuccess("Texto da etapa salvo");
      await carregar(listId);
    } catch (e: any) {
      showError(e?.response?.data?.detail || "Erro ao salvar");
    } finally {
      setSalvando(false);
    }
  };

  const restaurar = async () => {
    if (!listId) return;
    const ok = await confirm({
      title: "Restaurar texto do documento",
      message: "A edição desta etapa será apagada e o painel volta ao texto original do playbook.",
      confirmText: "Restaurar",
    });
    if (!ok) return;
    try {
      await guiaEtapaService.restaurar(listId);
      showSuccess("Texto do documento restaurado");
      await carregar(listId);
    } catch (e: any) {
      showError(e?.response?.data?.detail || "Erro ao restaurar");
    }
  };

  const atual = itens.find((i) => i.list_id === listId);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Playbook</h2>
        <p className="text-sm text-slate-500">Texto do painel que aparece no card, por etapa. Vale na hora, sem nova versão.</p>
      </div>

      <div className="flex gap-2">
        {BOARDS.map((b) => (
          <button key={b.id} onClick={() => setBoardId(b.id)}
            className={`rounded-md px-3 py-1.5 text-sm ${boardId === b.id ? "bg-blue-600 text-white" : "border border-gray-300 text-slate-700 dark:border-slate-600 dark:text-slate-200"}`}>
            {b.nome}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
        <ul className="space-y-1">
          {itens.map((item) => (
            <li key={item.list_id}>
              <button onClick={() => selecionar(item)}
                className={`w-full rounded-md px-3 py-2 text-left text-sm ${item.list_id === listId ? "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300" : "text-slate-700 hover:bg-gray-100 dark:text-slate-200 dark:hover:bg-slate-800"}`}>
                {item.etapa}
                <span className="block text-xs text-slate-400">
                  {item.personalizado ? "Editado" : item.tem_padrao ? "Texto do documento" : "Sem texto"}
                </span>
              </button>
            </li>
          ))}
        </ul>

        {listId && (
          <div className="space-y-4">
            <div>
              <label className={rotulo}>Resumo (linha do painel recolhido)</label>
              <input className={campo} maxLength={300} value={form.resumo} onChange={(e) => set("resumo", e.target.value)} />
            </div>
            <TextoLongo label="Objetivo" valor={form.objetivo} onChange={(v) => set("objetivo", v)} />
            <TextoLongo label="O que fazer agora (uma ação por linha)" valor={form.o_que_fazer} onChange={(v) => set("o_que_fazer", v)} />
            <TextoLongo label="Para avançar" valor={form.para_avancar} onChange={(v) => set("para_avancar", v)} />
            <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
              <div>
                <label className={rotulo}>Prazo (dias)</label>
                <input type="number" min={0} max={365} className={campo} value={form.prazo_dias ?? ""}
                  onChange={(e) => set("prazo_dias", e.target.value === "" ? null : Number(e.target.value))} />
              </div>
              <div>
                <label className={rotulo}>Prazo (texto)</label>
                <input className={campo} maxLength={300} value={form.prazo_texto ?? ""} onChange={(e) => set("prazo_texto", e.target.value || null)} />
              </div>
            </div>
            <TextoLongo label="Se não avançar (motivos de perda)" valor={form.se_nao_avancar} onChange={(v) => set("se_nao_avancar", v)} />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className={rotulo}>Blocos extras</span>
                <button onClick={() => set("extras", [...form.extras, { titulo: "", texto: "", copiavel: false, canal: null }])}
                  className="flex items-center gap-1 text-sm text-blue-600 hover:underline">
                  <Plus size={14} /> Adicionar bloco
                </button>
              </div>
              {form.extras.map((extra, i) => (
                <div key={i} className="space-y-2 rounded-md border border-gray-200 p-3 dark:border-slate-700">
                  <div className="flex flex-wrap items-center gap-2">
                    <input className={`${campo} flex-1`} placeholder="Título" value={extra.titulo} onChange={(e) => setExtra(i, { titulo: e.target.value })} />
                    <select className={`${campo} w-auto`} value={extra.canal ?? ""}
                      onChange={(e) => setExtra(i, { canal: (e.target.value || null) as CanalGuia | null })}>
                      <option value="">Todos os canais</option>
                      <option value="Inbound">Só Inbound</option>
                      <option value="Outbound">Só Outbound</option>
                    </select>
                    <label className="flex items-center gap-1 text-sm text-slate-600 dark:text-slate-300">
                      <input type="checkbox" checked={extra.copiavel} onChange={(e) => setExtra(i, { copiavel: e.target.checked })} /> Copiável
                    </label>
                    <button onClick={() => moverExtra(i, -1)} className="p-1 text-slate-400 hover:text-slate-700" title="Subir"><ArrowUp size={14} /></button>
                    <button onClick={() => moverExtra(i, 1)} className="p-1 text-slate-400 hover:text-slate-700" title="Descer"><ArrowDown size={14} /></button>
                    <button onClick={() => set("extras", form.extras.filter((_, j) => j !== i))} className="p-1 text-red-500" title="Remover"><Trash2 size={14} /></button>
                  </div>
                  <textarea rows={3} className={campo} placeholder="Texto" value={extra.texto} onChange={(e) => setExtra(i, { texto: e.target.value })} />
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <button onClick={salvar} disabled={salvando}
                className="flex items-center gap-1 rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50">
                <Save size={14} /> Salvar
              </button>
              {atual?.personalizado && atual.tem_padrao && (
                <button onClick={restaurar}
                  className="flex items-center gap-1 rounded-md border border-gray-300 px-4 py-2 text-sm text-slate-700 dark:border-slate-600 dark:text-slate-200">
                  <RotateCcw size={14} /> Restaurar texto do documento
                </button>
              )}
            </div>

            <div>
              <span className={rotulo}>Pré-visualização</span>
              <PainelEtapaView etapa={atual?.etapa ?? ""} guia={form} aberto onAlternar={() => undefined} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Aba em Settings.tsx**

1. Import, depois de `import RegrasCnpjConfig from "../components/settings/RegrasCnpjConfig";`:
```tsx
import PlaybookConfig from "../components/settings/PlaybookConfig";
```
2. Ícone: acrescentar `BookOpen` ao import `import { ListOrdered, ScanSearch, ScrollText, Wallet } from "lucide-react";` → `import { BookOpen, ListOrdered, ScanSearch, ScrollText, Wallet } from "lucide-react";`
3. `type Tab` (linha 27): acrescentar `| "playbook"` ao fim.
4. Logo depois do bloco que faz `tabs.push({ id: "cadence_templates" as Tab, label: "Cadências", icon: ListOrdered });` (dentro do mesmo `if (isManagerOrAdmin)` ou num novo):
```tsx
  if (isManagerOrAdmin) {
    tabs.push({ id: "playbook" as Tab, label: "Playbook", icon: BookOpen });
  }
```
5. Render, logo depois de `{abaVisivel === "regras_cnpj" && <RegrasCnpjConfig />}`:
```tsx
            {abaVisivel === "playbook" && <PlaybookConfig />}
```

- [ ] **Step 3: Type-check e lint do arquivo novo**

Run: `cd frontend && npm run type-check`
Expected: sem erros.

- [ ] **Step 4: Commit** (perguntar antes)

```bash
git add frontend/src/components/settings/PlaybookConfig.tsx frontend/src/pages/Settings.tsx
git commit -F - <<'EOF'
feat(playbook): aba Configuracoes > Playbook para editar o painel da etapa

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 7: Release

**Files:** `CHANGELOG.md`, `frontend/src/components/common/ChangelogModal.tsx`, `frontend/src/layouts/MainLayout.tsx`

- [ ] **Step 1: Versão**

O Playbook abre a linha **1.12** (marco de versão, como a 1.11.0 abriu Parcerias) → **1.12.0**. Conferir o topo de `CHANGELOG.md`: em 16/12/2026 era 1.11.47; se saiu alguma 1.11.x depois, ajustar o "de" do `MainLayout.tsx`. Atualizar os 3 lugares:

`CHANGELOG.md`, acima da última versão:
```markdown
## [1.12.0] — dd/mm/aaaa

Marco de versão: chega o **Playbook no CRM** (Vendas), Pacote 1.

### Adicionado
- **Painel da etapa (Playbook) nos cards de Prospecção e Aquisição:** acima das abas, mostra o
  objetivo da etapa, o que fazer agora, o que falta para avançar, o prazo e os motivos de perda,
  com scripts de WhatsApp e roteiros com botão Copiar. Recolhido mostra uma linha; quem tem menos
  de 30 dias de cadastro vê aberto.
- **Configurações › Playbook** (admin e gerente): editar o texto de cada etapa, com
  pré-visualização e "Restaurar texto do documento".
```
`ChangelogModal.tsx`, no topo do array `CHANGELOG`:
```tsx
  {
    version: "1.12.0",
    date: "dd/mm/aaaa",
    entries: [
      { type: "feature", text: "Painel da etapa no card de Vendas: o que fazer, o que falta para avançar e o prazo de cada etapa." },
      { type: "feature", text: "Configurações › Playbook: admin e gerente editam o texto do painel de cada etapa." },
    ],
  },
```
`MainLayout.tsx`: `HSGrowth CRM v1.11.47` → `HSGrowth CRM v1.12.0`.

- [ ] **Step 2: Verificação final**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_guia_etapa.py tests/unit/test_card_pessoas.py tests/unit/test_card_pessoas_integracao.py tests/unit/test_card_pessoas_travas.py -q -p no:cacheprovider`
Expected: todos passam.
Run: `cd frontend && npm run type-check` → sem erros.

- [ ] **Step 3: Commit** (perguntar antes)

```bash
git add CHANGELOG.md frontend/src/components/common/ChangelogModal.tsx frontend/src/layouts/MainLayout.tsx
git commit -F - <<'EOF'
chore(release): v1.12.0

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

## Deploy (feito pelo usuário)

1. Push da branch + PR para a `main`; merge pelo usuário.
2. **Homo:** deploy da API → no console da API **nova**: `alembic upgrade head` → `alembic current` deve mostrar `7f8a9b0c1d2e (head)` → deploy do front (CACHEBUST).
3. Teste no homo (Claude pelo Chrome, só leitura + edição de texto numa etapa e restaurar):
   - card de Prospecção Inbound e Outbound: extras certos;
   - card de Aquisição em Qualificação: texto aprovado;
   - card ganho/perdido: sem painel;
   - Configurações › Playbook: editar, ver no card, restaurar.
4. **Produção:** mesma ordem (API → migration no container novo → front). **Pré-requisito:** a subida da Klose (1.11.44–1.11.47, com a migration `6e7f8a9b0c1d` da Entrega C) já tem de estar em produção — a migration deste pacote encadeia nela.
