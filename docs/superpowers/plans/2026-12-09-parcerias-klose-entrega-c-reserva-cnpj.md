# Parcerias (Klose) — Entrega C: reserva de CNPJ — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** registro aberto e parado passa a bloquear o CNPJ (motivo `parado`) em Parcerias **e em Vendas**, e o parceiro ganha o pedido de liberação (a oportunidade só nasce quando admin/gerente liberam), na mesma aba Liberações de Vendas.

**Architecture:** uma mudança na porta única do semáforo (`motivo_do_registro`) faz o "parado" aparecer em tudo que já usa o semáforo (consulta, cadastro de oportunidade, trava de Vendas). O pedido do parceiro é um tipo novo (`criar_oportunidade`) no `cnpj_release_requests` existente, com duas colunas novas (migration aditiva). Ao liberar, `oportunidades.criar` roda em nome de quem pediu, com a trava dispensada só para aquele pedido.

**Tech Stack:** FastAPI + SQLAlchemy + Alembic (testes SQLite), React 19 + TS.

**Spec:** `docs/superpowers/specs/2026-12-09-parcerias-ajustes-klose-design.md` (seção Entrega C).

---

## ⚠️ Antes de tudo

- **Muda Vendas em produção.** Hoje um card aberto e parado (sem atividade agendada, sem atraso de até 10 dias, sem movimento em 10 dias) **não bloqueia** outro vendedor. Depois desta entrega, bloqueia e o vendedor precisa pedir liberação. A Task 0 mede o impacto antes de qualquer código; **parar e mostrar o número ao usuário**.
- Migration aditiva (`cnpj_release_requests` + 2 colunas). Pode rodar antes do código. **Nunca** rodar `alembic upgrade` no container local (banco de produção); só `alembic heads` (lê arquivos).
- Commits: perguntar antes; sem acento; `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Mapa do que existe

- `backend/app/services/parcerias/semaforo.py`: `motivo_do_registro` (L82-95, descarta aberto desprotegido), `MOTIVOS` (L35), `ORDEM_VERMELHOS` (L34), `Registro` (L98), `_frase` (L125), `juntar` (L136), `_cards` (L159), `_oportunidades` (L219), `protecao_de_parceiro` (L274, só `em_negociacao`), `protecao_de_vendas` (L286, todos os motivos).
- `backend/app/services/parcerias/vendas.py`: `_com_quem` (L38-54), `conferir` (L68-92, 409 `cnpj_bloqueado`).
- `backend/app/services/parcerias/oportunidades.py`: `_liberacao` (L90-99), `_gravar_semaforo` (L102-113), `criar` (L123-164), `atualizar` (L167-215).
- `backend/app/services/parcerias/liberacoes.py`: `pedir` (L100-179), `listar` (L187), `liberar` (L220-276), `recusar`, `cancelar`, `QUEM_PEDE` (L44), `nome_da_empresa`/`titulo_do_card` (L87-95).
- `backend/app/api/v1/endpoints/liberacoes_cnpj.py`: `PERFIS` e `_usuario_de_vendas` (L23-29), `_saida` (L32).
- `backend/app/schemas/liberacoes_cnpj.py`: `LiberacaoCnpjCreate` (`client_id: int` obrigatório; `kind` Literal de 4).
- `backend/app/schemas/parcerias.py`: `RegistroSemaforo` (L693), `ConsultaCnpjResponse` (L706).
- Front: `components/parcerias/ResultadoSemaforo.tsx`, `RegrasSemaforo.tsx` (L75-77 diz "parado não bloqueia"), `NovaOportunidadeModal.tsx` (L74-77 regras do formulário), `components/parcerias/LiberacoesCnpj.tsx`, `services/liberacoesCnpjService.ts`, `pages/parcerias/ConsultaCnpj.tsx` (`veLiberacoes`), `constants/parcerias.ts:58` (`PERFIS_LIBERACAO_CNPJ`).
- Testes de apoio: `tests/unit/apoio_parcerias.py` (`vendas`, `cliente`, `card_de_vendas(criado_ha=)`, `oportunidade`, `parceiro`, `usuario`, `headers`, `CNPJ_A/B`).

---

### Task 0: Medir o impacto em Vendas (só leitura) — PARAR e mostrar ao usuário

**Files:**
- Create: `backend/scripts/parcerias/medir_cards_parados.py`

- [ ] **Step 1: Script** (só SELECT; usa as funções do próprio semáforo):

```python
"""
Entrega C (Klose): quantos cards de Vendas ABERTOS estão "parados" hoje (passariam a
bloquear o CNPJ para outro vendedor). Só leitura.
"""
from collections import Counter
from datetime import datetime

from sqlalchemy import func

from app.db.session import SessionLocal
from app.models.card import Card
from app.models.client import Client
from app.services.parcerias import regras_cnpj, semaforo

db = SessionLocal()
try:
    regras = regras_cnpj.regras(db)
    agora = datetime.utcnow()
    doc = semaforo._cnpj_sql(Client.document)
    raizes = {d[:8] for (d,) in db.query(doc).join(Card, Card.client_id == Client.id).filter(
        Card.is_deleted.is_(False), Card.is_won == 0, Client.is_deleted.is_(False), func.length(doc) == 14).distinct()}
    motivos, cnpjs_parados = Counter(), set()
    for raiz in raizes:
        for r in semaforo._cards(db, raiz, agora, regras):
            motivos[r.motivo] += 1
            if r.motivo == "parado":
                cnpjs_parados.add(r.cnpj)
    print(f"Proteção: {regras.protecao} dias; trava entre vendedores: {regras.travar_vendedores}")
    print("Registros por motivo (cards abertos e fechados com CNPJ):", dict(motivos))
    print(f"CNPJs que passariam a bloquear por card parado: {len(cnpjs_parados)}")
finally:
    db.close()
```

**Observação:** este script já depende do motivo `parado` (Task 1). Ordem: implementar a Task 1 **sem commitar**, rodar o script, mostrar o número ao usuário e só seguir com o aval dele. Para rodar (só leitura no banco de produção, autorizado pelas regras do projeto):

```powershell
docker cp backend/scripts/parcerias/medir_cards_parados.py hsgrowth-api-local:/tmp/medir.py
docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python /tmp/medir.py
```

(o container precisa do código da Task 1: copiar também `semaforo.py` para `/app/app/services/parcerias/semaforo.py` com `docker cp`, ou rodar com o volume do código se o container montar o repositório.)

- [ ] **Step 2: Mostrar ao usuário** o total de CNPJs e perguntar se segue com a opção B (Vendas também). Se ele recuar, a Task 4 sai do plano e a trava de Vendas ignora `parado` (passar `motivos=("em_negociacao","compra_recente","perdida_recente")` em `protecao_de_vendas`).

---

### Task 1: Motivo `parado` no semáforo

**Files:**
- Modify: `backend/app/services/parcerias/semaforo.py`
- Modify: `backend/app/schemas/parcerias.py` (`RegistroSemaforo` ~L693: campo `ultimo_movimento`)
- Modify: `backend/app/services/parcerias/consultas.py` (`resposta` ~L63-74: passar `ultimo_movimento`)
- Modify testes: `tests/unit/test_parcerias_semaforo.py:123-135,197-208`, `tests/unit/test_regras_cnpj.py`
- Test: `backend/tests/unit/test_parcerias_reserva_cnpj.py`

- [ ] **Step 1: Testes que falham** — `backend/tests/unit/test_parcerias_reserva_cnpj.py`:

```python
"""Klose itens 1, 2 e Regra 1: registro parado bloqueia e vira pedido de liberação."""
from datetime import datetime, timedelta

from app.services.parcerias.regras_cnpj import Regras
from app.services.parcerias.semaforo import motivo_do_registro, situacao

from tests.unit.apoio_parcerias import CNPJ_A, card_de_vendas, oportunidade, parceiro, vendas

AGORA = datetime(2026, 12, 9, 12, 0)


def test_aberto_desprotegido_e_parado():
    assert motivo_do_registro(AGORA, aberto=True, protegido_=False) == ("parado", None)
    assert motivo_do_registro(AGORA, aberto=True, protegido_=True) == ("em_negociacao", None)


def test_protecao_zero_continua_desligando():
    assert motivo_do_registro(AGORA, aberto=True, protegido_=False, regras=Regras(protecao=0)) is None


def test_oportunidade_parada_deixa_o_cnpj_vermelho(db):
    op = oportunidade(db, parceiro(db), last_activity_at=datetime.utcnow() - timedelta(days=20))
    op.created_at = datetime.utcnow() - timedelta(days=20)
    db.commit()
    s = situacao(db, CNPJ_A)
    assert (s.resultado, s.motivo, s.libera_em) == ("vermelho", "parado", None)
    [r] = s.registros
    assert r.ultimo_movimento is not None and r.ultimo_movimento.date() == op.last_activity_at.date()


def test_negociacao_viva_vence_o_parado(db):
    v = vendas(db)
    card_de_vendas(db, v.lead_novo, criado_ha=30)   # parado
    oportunidade(db, parceiro(db), last_activity_at=datetime.utcnow())  # viva
    assert situacao(db, CNPJ_A).motivo == "em_negociacao"
```

- [ ] **Step 2: Rodar e ver falhar.**

- [ ] **Step 3: Implementar** em `semaforo.py`:

```python
ORDEM_VERMELHOS = ("em_negociacao", "compra_recente", "perdida_recente", "parado")
MOTIVOS = {
    "livre": "Livre",
    "em_negociacao": "Em negociação",
    "compra_recente": "Compra recente",
    "perdida_recente": "Perdida há pouco",
    "parado": "Parado",
    "outra_unidade": "Outra unidade",
}
```

`motivo_do_registro`:

```python
    if aberto:
        if protegido_:
            return ("em_negociacao", None)
        # Aberto e parado (Klose, 09/12/2026): bloqueia até a H&S liberar. Proteção 0 = regra desligada.
        return ("parado", None) if regras.protecao > 0 else None
```

`Registro` ganha `ultimo_movimento: Optional[datetime] = None` (depois de `donos`, com default).

`_frase` ganha:

```python
        "parado": "Existe um registro parado com esta empresa. Para cadastrar, peça liberação à H&S.",
```

Em `_cards`, ao montar o `Registro`, passar `ultimo_movimento=max((semaforo._naive(d) for d in movimentos.get(card.id, []) + [card.created_at] if d is not None), default=None)` — escrever como função local `_mais_recente(datas)`:

```python
def _mais_recente(datas) -> Optional[datetime]:
    datas = [_naive(d) for d in datas if d is not None]
    return max(datas) if datas else None
```

e usar `ultimo_movimento=_mais_recente(movimentos.get(card.id, []) + [card.created_at])` em `_cards` e `ultimo_movimento=_mais_recente([o.last_activity_at, o.created_at])` em `_oportunidades`.

`juntar` já põe `libera = None` para `em_negociacao`; trocar a condição para `motivo in ("em_negociacao", "parado")`.

Schema `RegistroSemaforo`: `ultimo_movimento: Optional[datetime] = None`; em `consultas.resposta`, incluir `ultimo_movimento=r.ultimo_movimento` ao converter cada registro (seguir o padrão do arquivo).

- [ ] **Step 4: Ajustar os testes antigos que garantiam o contrário**
  - `test_parcerias_semaforo.py::test_card_parado_libera_e_tarefa_futura_protege` (L123): o primeiro assert passa a `== ("vermelho", "parado")` comparando `(s.resultado, s.motivo)`; renomear para `test_card_parado_bloqueia_como_parado_e_tarefa_futura_protege`. O segundo assert vira `situacao(db, CNPJ_A).motivo == "em_negociacao"`.
  - `test_parcerias_semaforo.py::test_oportunidade_parada_com_atividade_futura` (L197): primeiro assert `.motivo == "parado"`; segundo `.motivo == "em_negociacao"`.
  - `test_regras_cnpj.py`: onde testa aberto desprotegido com proteção > 0 esperando `None`, esperar `("parado", None)`.

- [ ] **Step 5: Rodar** `tests/unit/test_parcerias_reserva_cnpj.py tests/unit/test_parcerias_semaforo.py tests/unit/test_regras_cnpj.py tests/unit/test_parcerias_consulta.py tests/unit/test_parcerias_alertas.py`.

- [ ] **Step 6: Task 0 agora** (medir, mostrar, esperar o aval). Depois: commit (perguntar antes) — `feat(parcerias): registro parado bloqueia o CNPJ no semaforo`.

---

### Task 2: Vendas — card parado bloqueia e a mensagem diz desde quando

**Files:**
- Modify: `backend/app/services/parcerias/semaforo.py` (`protecao_de_parceiro` ganha `motivos`)
- Modify: `backend/app/services/parcerias/vendas.py` (`_com_quem`)
- Modify testes: `tests/unit/test_trava_cnpj_vendedores.py`, `tests/unit/test_parcerias_vendas_cnpj.py`
- Test: `backend/tests/unit/test_parcerias_reserva_cnpj.py`

- [ ] **Step 1: Testes que falham**

```python
from tests.unit.apoio_parcerias import cliente, headers, usuario

CARDS = "/api/v1/cards"


def test_card_parado_de_outro_vendedor_bloqueia(client, db):
    v = vendas(db)
    dono = usuario(db, "salesperson", "dono@hs.com")
    card_de_vendas(db, v.lead_novo, assigned_to_id=dono.id, criado_ha=30)
    outro = usuario(db, "salesperson", "outro@hs.com")

    r = client.post(CARDS, headers=headers(outro),
                    json={"title": "Empresa A", "list_id": v.lead_novo.id, "client_id": cliente(db).id})

    assert r.status_code == 409
    msg = r.json()["detail"]["message"]
    assert "parado" in msg and "sem movimentação desde" in msg


def test_oportunidade_parada_de_parceiro_bloqueia_vendas(client, db):
    v = vendas(db)
    op = oportunidade(db, parceiro(db), last_activity_at=datetime.utcnow() - timedelta(days=20))
    op.created_at = datetime.utcnow() - timedelta(days=20)
    db.commit()
    vend = usuario(db, "salesperson", "v@hs.com")
    r = client.post(CARDS, headers=headers(vend),
                    json={"title": "Empresa A", "list_id": v.lead_novo.id, "client_id": cliente(db).id})
    assert r.status_code == 409


def test_faixa_amarela_do_card_continua_so_com_parceiro_trabalhando(db):
    from app.services.parcerias import vendas as pv
    op = oportunidade(db, parceiro(db), last_activity_at=datetime.utcnow() - timedelta(days=20))
    op.created_at = datetime.utcnow() - timedelta(days=20)
    db.commit()
    assert pv.avisos(db, cliente(db).id) == []
```

- [ ] **Step 2: Rodar e ver falhar.**

- [ ] **Step 3: Implementar**

`semaforo.protecao_de_parceiro`:

```python
def protecao_de_parceiro(db: Session, cnpj: str, agora: Optional[datetime] = None,
                         regras: Optional[Regras] = None,
                         motivos: Tuple[str, ...] = ("em_negociacao",)) -> List[Registro]:
    """
    Oportunidades de parceiro abertas com exatamente este CNPJ. Padrão: só em negociação
    (faixa amarela no card de Vendas). A trava de Vendas pede também as paradas.
    """
    agora = agora or datetime.utcnow()
    regras = regras or regras_do_banco(db)
    return [r for r in _oportunidades(db, cnpj[:8], agora, regras=regras)
            if r.cnpj == cnpj and r.motivo in motivos]
```

`vendas._com_quem`:

```python
def _desde(r) -> str:
    return f", sem movimentação desde {r.ultimo_movimento:%d/%m/%Y}" if r.motivo == "parado" and r.ultimo_movimento else ""


def _com_quem(db: Session, user: User, cnpj: str, ignorar_card_id: Optional[int]) -> Optional[str]:
    """Com quem o CNPJ está (texto), ou None se está livre para este usuário. Parceiro primeiro."""
    regras = regras_cnpj.regras(db)
    parceiros = sorted(semaforo.protecao_de_parceiro(db, cnpj, regras=regras, motivos=("em_negociacao", "parado")),
                       key=lambda r: (r.motivo != "em_negociacao", r.desde))
    if parceiros:
        p = parceiros[0]
        texto = f"com o parceiro {p.parceiro} (Programa de Parceiros) desde {p.desde:%d/%m/%Y}"
        return texto + (f" (parado{_desde(p)})" if p.motivo == "parado" else "")
    if not regras.travar_vendedores:
        return None
    cards = semaforo.protecao_de_vendas(db, cnpj, user.id, ignorar_card_id, regras=regras)
    if not cards:
        return None
    c = sorted(cards, key=lambda r: (semaforo.ORDEM_VERMELHOS.index(r.motivo), r.desde))[0]
    texto = f'com {c.responsavel or "outro vendedor"} no card "{c.titulo}" ({c.onde}): {semaforo.MOTIVOS[c.motivo].lower()}{_desde(c)}'
    if c.libera_em:
        texto += f", libera em {c.libera_em:%d/%m/%Y}"
    return texto
```

(Note: o `sorted` por motivo põe "em negociação" antes de "parado", para a mensagem mostrar o caso mais forte.)

- [ ] **Step 4: Ajustar os testes antigos**
  - `test_trava_cnpj_vendedores.py`: qualquer teste que crie card de outro vendedor **aberto e antigo sem atividade** esperando 201 passa a esperar 409. `test_prazo_vencido_nao_bloqueia` (card **ganho** há 31 dias) continua 201. `test_reabrir_nao_bloqueia_por_perda_antiga_da_mesma_dupla` continua (perda, não aberto).
  - `test_parcerias_vendas_cnpj.py`: conferir os testes que usam oportunidade antiga esperando "livre".

- [ ] **Step 5: Rodar** `tests/unit/test_parcerias_reserva_cnpj.py tests/unit/test_trava_cnpj_vendedores.py tests/unit/test_parcerias_vendas_cnpj.py tests/unit/test_liberacoes_cnpj.py tests/unit/test_cards.py`.

- [ ] **Step 6: Commit** (perguntar antes) — `feat(vendas): card parado de outro vendedor bloqueia o CNPJ e pede liberacao`.

---

### Task 3: Migration — pedido de liberação do parceiro

**Files:**
- Create: `backend/alembic/versions/2026_12_09_1000-<rev>_liberacao_cnpj_parceiro.py`
- Modify: `backend/app/models/cnpj_release_request.py`

- [ ] **Step 1: Descobrir a cabeça** (só lê arquivos): `docker exec -w /app hsgrowth-api-local alembic heads`. Hoje é `4c5d6e7f8a9b`; se a feature de vários contatos (`5d6e7f8a9b0c`) já estiver na `main`, a cabeça será ela. Usar `revision = '6e7f8a9b0c1d'` e `down_revision` = a cabeça.

- [ ] **Step 2: Migration**

```python
"""Pedido de liberação de CNPJ do parceiro (Klose, Entrega C)

Revision ID: 6e7f8a9b0c1d
Revises: <cabeça atual>
Create Date: 2026-12-09 10:00:00

Aditiva: duas colunas em cnpj_release_requests. Pode rodar antes do código.
"""
from alembic import op
import sqlalchemy as sa


revision = '6e7f8a9b0c1d'
down_revision = '<cabeça atual>'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('cnpj_release_requests',
                  sa.Column('partner_id', sa.Integer(), sa.ForeignKey('partners.id', ondelete='SET NULL'), nullable=True))
    op.add_column('cnpj_release_requests',
                  sa.Column('opportunity_id', sa.Integer(),
                            sa.ForeignKey('partner_opportunities.id', ondelete='SET NULL'), nullable=True))
    op.create_index('ix_cnpj_release_requests_partner_id', 'cnpj_release_requests', ['partner_id'])


def downgrade():
    op.drop_index('ix_cnpj_release_requests_partner_id', table_name='cnpj_release_requests')
    op.drop_column('cnpj_release_requests', 'opportunity_id')
    op.drop_column('cnpj_release_requests', 'partner_id')
```

(`<cabeça atual>` é o valor lido no Step 1 — preencher antes de salvar.)

- [ ] **Step 3: Model** — em `CnpjReleaseRequest`, depois de `card_id`:

```python
    # criar_oportunidade (Klose, 09/12/2026): o parceiro do pedido e, depois de liberado, a oportunidade criada.
    partner_id = Column(Integer, ForeignKey("partners.id", ondelete="SET NULL"), nullable=True, index=True)
    opportunity_id = Column(Integer, ForeignKey("partner_opportunities.id", ondelete="SET NULL"), nullable=True)
```

e as relações `partner = relationship("Partner")`, `opportunity = relationship("PartnerOpportunity")`. Atualizar a docstring com o tipo `criar_oportunidade`.

- [ ] **Step 4:** `docker exec -w /app hsgrowth-api-local alembic heads` → só `6e7f8a9b0c1d (head)`. Rodar `tests/unit/test_liberacoes_cnpj.py` (o SQLite cria as tabelas pelos models).

- [ ] **Step 5: Commit** (perguntar antes) — `feat(parcerias): colunas do pedido de liberacao do parceiro (migration aditiva)`.

---

### Task 4: Pedir, listar e decidir o pedido do parceiro (backend)

**Files:**
- Modify: `backend/app/services/parcerias/liberacoes.py`
- Modify: `backend/app/services/parcerias/oportunidades.py` (`criar` aceita liberação vinda do pedido)
- Modify: `backend/app/schemas/liberacoes_cnpj.py`
- Modify: `backend/app/api/v1/endpoints/liberacoes_cnpj.py`
- Test: `backend/tests/unit/test_parcerias_reserva_cnpj.py`

- [ ] **Step 1: Testes que falham**

```python
from app.models.cnpj_release_request import CnpjReleaseRequest
from app.models.partner_opportunity import PartnerOpportunity
from tests.unit.apoio_parcerias import CNPJ_B

LIB = "/api/v1/parcerias/liberacoes-cnpj"
NOVA = {"title": "Etilômetros", "deal_type": "Nova Venda", "sector": "Frigoríficos",
        "relationship_type": "Prospect", "context": "Frota", "cnpj": CNPJ_A, "company_name": "Empresa A",
        "company_city": "Chapecó", "company_state": "SC", "contact_name": "Ana Souza",
        "contact_email": "ana@empresa.com", "contact_phone": "(49) 98888-7777"}


def _parada(db, dono):
    op = oportunidade(db, dono, last_activity_at=datetime.utcnow() - timedelta(days=20))
    op.created_at = datetime.utcnow() - timedelta(days=20)
    db.commit()
    return op


def test_parceiro_barrado_pede_e_gestao_libera(client, db, manager_headers):
    antigo = parceiro(db, "Antigo")
    _parada(db, antigo)
    novo = parceiro(db, "Novo", cnpj=CNPJ_B)
    h = headers(usuario(db, "partner", "dono@novo.com", novo))

    barrado = client.post("/api/v1/parcerias/oportunidades", json=NOVA, headers=h)
    assert barrado.status_code == 422

    pedido = client.post(LIB, json={"kind": "criar_oportunidade", "reason": "O cliente me procurou",
                                    "payload": NOVA}, headers=h)
    assert pedido.status_code == 201, pedido.text
    corpo = pedido.json()
    assert corpo["status"] == "pendente" and "Antigo" not in corpo["blocked_with"]
    assert db.query(PartnerOpportunity).count() == 1

    lib = client.post(f"{LIB}/{corpo['id']}/liberar", json={"nota": "Falei com o Antigo"}, headers=manager_headers)
    assert lib.status_code == 200, lib.text
    db.expire_all()
    p = db.query(CnpjReleaseRequest).get(corpo["id"])
    nova = db.query(PartnerOpportunity).get(p.opportunity_id)
    assert nova.partner_id == novo.id and nova.cnpj_liberado_por_id is not None
    assert nova.eligibility_status == "em_analise"
    assert db.query(PartnerOpportunity).count() == 2   # a antiga NÃO fecha sozinha


def test_parceiro_ve_so_os_proprios_pedidos_e_filtro_por_origem(client, db, manager_headers):
    _parada(db, parceiro(db, "Antigo"))
    novo = parceiro(db, "Novo", cnpj=CNPJ_B)
    h = headers(usuario(db, "partner", "dono@novo.com", novo))
    client.post(LIB, json={"kind": "criar_oportunidade", "reason": "x", "payload": NOVA}, headers=h)

    assert client.get(LIB, headers=h).json()["total"] == 1
    assert client.get(f"{LIB}?origem=parceiros", headers=manager_headers).json()["total"] == 1
    assert client.get(f"{LIB}?origem=vendas", headers=manager_headers).json()["total"] == 0


def test_cnpj_livre_nao_vira_pedido(client, db):
    novo = parceiro(db, "Novo", cnpj=CNPJ_B)
    h = headers(usuario(db, "partner", "dono@novo.com", novo))
    r = client.post(LIB, json={"kind": "criar_oportunidade", "reason": "x", "payload": NOVA}, headers=h)
    assert r.status_code == 422
```

- [ ] **Step 2: Rodar e ver falhar.**

- [ ] **Step 3: `oportunidades.criar` aceita a liberação do pedido**

Assinatura:

```python
def criar(db: Session, user: User, dados: OportunidadeCreate,
          liberacao_cnpj: Optional[str] = None, liberado_por_id: Optional[int] = None) -> PartnerOpportunity:
```

Trocar `liberacao = _liberacao(user, s, dados.cnpj_justificativa)` por:

```python
    # Pedido liberado pela gestão (liberacoes.liberar): a trava fica dispensada só para ele.
    liberacao = liberacao_cnpj or _liberacao(user, s, dados.cnpj_justificativa)
```

e logo depois da chamada de `_gravar_semaforo(...)`:

```python
    if liberado_por_id:
        op.cnpj_liberado_por_id = liberado_por_id
```

- [ ] **Step 4: `liberacoes.py`**

Constantes:

```python
TIPOS = ("criar_card", "vincular_empresa", "reabrir_card", "clonar_card", "criar_oportunidade")
ACOES = {
    "criar_card": "criar um card",
    "vincular_empresa": "vincular ao card dele",
    "reabrir_card": "resgatar um card perdido",
    "clonar_card": "clonar um card",
    "criar_oportunidade": "cadastrar uma oportunidade de parceiro",
}
QUEM_PEDE = ("salesperson", "sdr")
QUEM_PEDE_OPORTUNIDADE = ("partner", "partner_member", "hunter")
# O parceiro não vê com quem o CNPJ está (outro parceiro ou vendedor da H&S).
TEXTO_PARA_O_PARCEIRO = "CNPJ bloqueado no Programa de Parceiros"
```

`nome_da_empresa` e `titulo_do_card` passam a olhar o payload da oportunidade:

```python
def nome_da_empresa(p: CnpjReleaseRequest) -> str:
    if p.client:
        return p.client.name
    return (p.payload or {}).get("company_name") or f"CNPJ {p.cnpj}"


def titulo_do_card(p: CnpjReleaseRequest) -> Optional[str]:
    """Título do card/oportunidade: o criado, ou o que foi preenchido no pedido."""
    if p.card:
        return p.card.title
    if p.opportunity:
        return p.opportunity.title
    return (p.payload or {}).get("title")
```

Nova função (antes de `pedir`):

```python
def pedir_oportunidade(db: Session, user: User, reason: Optional[str], payload: Optional[dict]) -> CnpjReleaseRequest:
    """Parceiro barrado no Pipeline: guarda a oportunidade; ela só nasce quando a gestão libera."""
    from app.schemas.parcerias import OportunidadeCreate
    from app.services.parcerias import semaforo

    if acesso.perfil(user) not in QUEM_PEDE_OPORTUNIDADE:
        raise _erro(status.HTTP_403_FORBIDDEN, "Só o parceiro pede liberação de oportunidade. A gestão cadastra direto, com justificativa.")
    motivo = _texto(reason, "o motivo do pedido", obrigatorio=True)
    try:
        dados = OportunidadeCreate(**(payload or {}))
    except ValidationError as e:
        raise _erro(status.HTTP_422_UNPROCESSABLE_ENTITY, f"Dados da oportunidade inválidos: {e.errors()[0].get('msg')}")
    partner_id = acesso.parceiro_do_login(db, user).id
    s = semaforo.situacao(db, dados.cnpj)
    if s.resultado != "vermelho":
        raise _erro(status.HTTP_422_UNPROCESSABLE_ENTITY, "Este CNPJ está livre. Cadastre a oportunidade normalmente.")

    repetido = db.query(CnpjReleaseRequest).filter(
        CnpjReleaseRequest.requested_by_id == user.id, CnpjReleaseRequest.status == "pendente",
        CnpjReleaseRequest.kind == "criar_oportunidade", CnpjReleaseRequest.cnpj == dados.cnpj,
    ).first()
    if repetido:
        return repetido

    com_quem = "; ".join(f"{r.titulo} ({r.onde}): {semaforo.MOTIVOS[r.motivo].lower()}"
                         for r in s.registros if r.cnpj == dados.cnpj) or s.frase
    p = CnpjReleaseRequest(
        kind="criar_oportunidade", status="pendente", client_id=None, cnpj=dados.cnpj, card_id=None,
        partner_id=partner_id, payload=dados.model_dump(mode="json", exclude={"cnpj_justificativa"}),
        reason=motivo, blocked_with=com_quem[:LIMITE_TEXTO], requested_by_id=user.id,
    )
    db.add(p)
    db.commit()
    db.refresh(p)
    for gestor in _gestores(db):
        notificar(db, gestor.id, "cnpj_liberacao_pedido", f"{user.name} pediu liberação de CNPJ",
                  f"{nome_da_empresa(p)} — para {ACOES['criar_oportunidade']}. Motivo: {motivo}",
                  link=LINK_DA_LISTA, autor_id=user.id, referencia=f"liberacao:{p.id}")
    return p
```

(Conferir o nome exato da função em `acesso` que devolve o parceiro do login — o mapeamento citou `acesso.parceiro_do_login`; o `criar` de oportunidades resolve o `partner_id` de um jeito próprio para parceiro, vendedor do parceiro e hunter: copiar a mesma lógica se `parceiro_do_login` não cobrir os três.)

`listar` ganha o filtro:

```python
def listar(db: Session, user: User, situacao: Optional[str] = None, pagina: int = 1,
           por_pagina: int = POR_PAGINA, origem: Optional[str] = None) -> Tuple[int, List[CnpjReleaseRequest]]:
    ...
    if origem == "parceiros":
        q = q.filter(CnpjReleaseRequest.kind == "criar_oportunidade")
    elif origem == "vendas":
        q = q.filter(CnpjReleaseRequest.kind != "criar_oportunidade")
```

`liberar`: depois de montar `texto`, desviar o tipo novo **antes** do bloco do `CardService`:

```python
    if p.kind == "criar_oportunidade":
        return _liberar_oportunidade(db, gestor, p, vendedor, texto, observacao)
```

com:

```python
def _liberar_oportunidade(db: Session, gestor: User, p: CnpjReleaseRequest, quem_pediu: User,
                          texto: str, observacao: Optional[str]) -> CnpjReleaseRequest:
    from app.schemas.parcerias import OportunidadeCreate
    from app.services.parcerias import oportunidades

    try:
        op = oportunidades.criar(db, quem_pediu, OportunidadeCreate(**(p.payload or {})),
                                 liberacao_cnpj=texto, liberado_por_id=gestor.id)
    except HTTPException:
        db.rollback()
        raise
    pedido_id = p.id
    p = _do_pedido(db, pedido_id)
    p.status = "liberado"
    p.opportunity_id = op.id
    p.decided_by_id = gestor.id
    p.decided_at = datetime.utcnow()
    p.decision_note = observacao
    db.commit()
    db.refresh(p)
    _avisar_decisao(db, p, gestor, "Seu pedido de CNPJ foi liberado",
                    f"{nome_da_empresa(p)}: {gestor.name} liberou. A oportunidade \"{op.title}\" já está no seu Pipeline.",
                    f"/parcerias/oportunidades/{op.id}")
    return p
```

`recusar`: o link de quem pediu passa a ser a aba de Liberações para todos (o parceiro também passa a vê-la — Task 5).

- [ ] **Step 5: Schemas** (`backend/app/schemas/liberacoes_cnpj.py`)
  - `LiberacaoCnpjCreate.kind` ganha `"criar_oportunidade"`; `client_id: Optional[int] = None` (Vendas continua mandando; o service de Vendas já exige o que precisa).
  - `LiberacaoCnpjResponse` ganha `partner_id: Optional[int] = None`, `opportunity_id: Optional[int] = None`, `parceiro: Optional[str] = None`.

- [ ] **Step 6: Endpoint** (`liberacoes_cnpj.py`)

```python
PERFIS = ("admin", "manager", "salesperson", "sdr", "partner", "partner_member", "hunter")
LADO_DO_PARCEIRO = ("partner", "partner_member", "hunter")


def _saida(p: CnpjReleaseRequest, user: User) -> LiberacaoCnpjResponse:
    do_parceiro = user.role and user.role.name in LADO_DO_PARCEIRO
    return LiberacaoCnpjResponse(
        id=p.id, kind=p.kind, status=p.status, client_id=p.client_id,
        empresa=liberacoes.nome_da_empresa(p), cnpj=p.cnpj, card_id=p.card_id,
        titulo_do_card=liberacoes.titulo_do_card(p), reason=p.reason,
        blocked_with=liberacoes.TEXTO_PARA_O_PARCEIRO if do_parceiro else p.blocked_with,
        requested_by_id=p.requested_by_id, solicitante=p.requested_by.name if p.requested_by else None,
        decided_by_id=p.decided_by_id, decisor=p.decided_by.name if p.decided_by else None,
        decided_at=p.decided_at, decision_note=p.decision_note, created_at=p.created_at,
        partner_id=p.partner_id, opportunity_id=p.opportunity_id,
        parceiro=p.partner.name if p.partner else None,
    )
```

- todas as chamadas `_saida(x)` viram `_saida(x, user)`;
- `pedir`: `if dados.kind == "criar_oportunidade": return _saida(liberacoes.pedir_oportunidade(db, user, dados.reason, dados.payload), user)`; senão o fluxo atual (se `dados.client_id` vier vazio para Vendas, 422 "Informe a empresa.");
- `listar` ganha `origem: Optional[Literal["vendas", "parceiros"]] = Query(None)` e repassa.

- [ ] **Step 7: Rodar** `tests/unit/test_parcerias_reserva_cnpj.py tests/unit/test_liberacoes_cnpj.py tests/unit/test_parcerias_oportunidades.py`. (O teste antigo que confere a mensagem "Só vendedor ou SDR pedem liberação" para outros perfis continua valendo para os tipos de Vendas.)

- [ ] **Step 8: Commit** (perguntar antes) — `feat(parcerias): parceiro pede liberacao de CNPJ e a oportunidade nasce ao liberar`.

---

### Task 5: Front — consulta, pedido do parceiro e aba Liberações

**Files:**
- Modify: `frontend/src/services/parceriasService.ts` (`RegistroSemaforo.ultimo_movimento?: string | null`)
- Modify: `frontend/src/components/parcerias/ResultadoSemaforo.tsx` (`porque` e linha do registro)
- Modify: `frontend/src/components/parcerias/RegrasSemaforo.tsx` (L75-77, L92)
- Modify: constante de rótulos `MOTIVO_SEMAFORO` (onde estiver definida; acrescentar `parado: "Parado"`)
- Modify: `frontend/src/components/parcerias/NovaOportunidadeModal.tsx`
- Modify: `frontend/src/services/liberacoesCnpjService.ts` (tipo novo, `origem` no listar, campos novos)
- Modify: `frontend/src/components/parcerias/LiberacoesCnpj.tsx`
- Modify: `frontend/src/constants/parcerias.ts:58` (`PERFIS_LIBERACAO_CNPJ`)
- Modify: `frontend/src/pages/parcerias/ConsultaCnpj.tsx` (abas para o parceiro)

- [ ] **Step 1: Resultado da consulta** — em `porque`, caso `parado`: "Há um card ou oportunidade aberto, mas sem movimentação há mais de {regras.protection_days} dias. Para cadastrar, peça liberação à H&S." Na linha de cada registro com `motivo === "parado"` e `ultimo_movimento`, acrescentar " · sem movimentação desde dd/mm/aaaa".

- [ ] **Step 2: Regras** — `RegrasSemaforo.tsx`: trocar o texto "Card aberto e parado há mais de N dias, sem nada agendado, **não bloqueia**" por "**Parado**: card ou oportunidade aberto, sem nada agendado e sem movimento há mais de N dias, **também bloqueia** — quem quiser cadastrar pede liberação à H&S"; e "Só admin e gerente cadastram com o CNPJ em vermelho" por "No vermelho, admin e gerente cadastram com justificativa; vendedor, SDR e parceiro pedem liberação".

- [ ] **Step 3: Nova Oportunidade (parceiro no vermelho)**
  - Estado `const [pedindo, setPedindo] = useState(false);` e `const [motivoPedido, setMotivoPedido] = useState("");` (zerar no `useEffect` de abertura e quando o CNPJ mudar).
  - Regras do formulário:

```ts
  const vermelhoParaParceiro = consultaValida && consulta.resultado === "vermelho" && !gestao;
  const liberado = consultaValida && (consulta.resultado !== "vermelho" || gestao || pedindo);
```

  - Abaixo do `ResultadoSemaforo`, quando `vermelhoParaParceiro && !pedindo`: botão `Pedir liberação à H&S` (`onClick={() => setPedindo(true)}`) com o texto "Preencha a oportunidade e explique o motivo. Ela só entra no Pipeline se a H&S liberar."
  - Com `pedindo`: `FormField "Motivo do pedido" required` (Textarea, 500) antes do formulário.
  - `pronto` passa a exigir `(!pedindo || !!motivoPedido.trim())`.
  - `salvar`: se `pedindo`, chamar `liberacoesCnpjService.pedir({ kind: "criar_oportunidade", reason: motivoPedido, payload: dados })`, `showSuccess("Pedido enviado. Você será avisado quando a H&S decidir.")` e `onClose()`; senão o fluxo atual.
  - Botão do rodapé: `{pedindo ? "Enviar pedido de liberação" : "Cadastrar"}`.

- [ ] **Step 4: Serviço de liberações** — `TipoDeLiberacao` ganha `"criar_oportunidade"`; `TIPOS_DE_LIBERACAO.criar_oportunidade = { nome: "Criar oportunidade", acao: "cadastrar uma oportunidade de parceiro" }`; `Liberacao` ganha `partner_id`, `opportunity_id`, `parceiro`; `PedidoDeLiberacao.client_id` opcional; `listar(situacao, pagina, origem?: "vendas" | "parceiros")` mandando `params: { situacao, pagina, origem }`.

- [ ] **Step 5: Aba Liberações**
  - Para a gestão, um filtro **Todos · Vendas · Parceiros** ao lado do filtro de situação (mesmo componente/estilo do filtro atual), repassando `origem`.
  - Coluna "Pedido": para `criar_oportunidade`, mostrar "Criar oportunidade" + o parceiro (`parceiro`) e, se `opportunity_id`, link para `/parcerias/oportunidades/{id}`; senão o título do payload.
  - `constants/parcerias.ts:58`: `PERFIS_LIBERACAO_CNPJ = ["admin", "manager", "salesperson", "sdr", "partner", "partner_member", "hunter"]` (comentário: "vendedor, SDR e parceiro pedem; admin e gerente decidem").
  - `ConsultaCnpj.tsx`: conferir que o parceiro passa a ver as abas (hoje "parceiro e hunter não veem as abas"); o contador de pendentes continua só para a gestão.

- [ ] **Step 6:** `npm run type-check && npm run build`.

- [ ] **Step 7: Commit** (perguntar antes) — `feat(parcerias): consulta mostra registro parado e parceiro pede liberacao pela tela`.

---

### Task 6: Verificação e release

- [ ] **Step 1:** suíte inteira do backend (esta entrega mexe em Vendas): `docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest -q -p no:cacheprovider`. Comparar com as falhas pré-existentes (rodar na `main` antes, se houver dúvida).
- [ ] **Step 2:** `npm run type-check && npm run build`; `alembic heads` = `6e7f8a9b0c1d (head)`.
- [ ] **Step 3: Versão** (próxima livre), 3 lugares. CHANGELOG:

```markdown
## [1.11.XX] - dd/mm/aaaa

### Alterado
- **Reserva de CNPJ (feedback da Klose) — vale para Parcerias e Vendas:** card ou oportunidade **aberto e parado** (sem nada agendado e sem movimento há mais de 10 dias) agora **bloqueia** o CNPJ com o motivo "Parado". Antes ele sumia da consulta e o CNPJ aparecia Livre, abrindo dois registros da mesma empresa. Quem quiser cadastrar pede liberação; o registro antigo não fecha sozinho.
- **Consulta de CNPJ:** mostra "sem movimentação desde dd/mm" no registro parado; a frase "Nenhum card…" só aparece quando não há registro nenhum.

### Adicionado
- **Parceiro pede liberação de CNPJ:** no vermelho, a Nova Oportunidade tem "Pedir liberação à H&S"; a oportunidade só entra no Pipeline quando admin ou gerente liberam. A aba Liberações mostra os pedidos de Vendas e de Parceiros, com filtro.

### Banco de dados
- Migration aditiva `6e7f8a9b0c1d` (`cnpj_release_requests`: `partner_id`, `opportunity_id`). Pode rodar antes do código.

### Aviso ao time de Vendas
- Cards abertos e parados de outro vendedor passam a pedir liberação. Medição na data do release: N CNPJs.
```

ChangelogModal (`"feature"`): "Card ou oportunidade parado agora bloqueia o CNPJ: para cadastrar, peça liberação.", "Parceiro pode pedir liberação de CNPJ pela Nova Oportunidade.", "Aba Liberações com pedidos de Vendas e Parceiros."

- [ ] **Step 4: Commit de release** (perguntar antes) — `chore(release): v1.11.XX`.
- [ ] **Step 5: Passar ao usuário:** ordem do deploy — migration no homo → código no homo → testar (consulta de CNPJ com oportunidade parada; parceiro pedindo; gestão liberando; vendedor barrado por card parado) → **avisar o time de Vendas** → migration na produção → código na produção.
