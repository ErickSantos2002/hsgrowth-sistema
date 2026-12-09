# Parcerias (Klose) — Entrega B: card do parceiro e ativação — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** separar **Ativo** (aceitou os termos) de **Ativado** (usou o canal, automático), criar **Perdido** com motivo, alerta de 30 dias em Ativo sem uso, e arrumar o card do parceiro (CNPJ num bloco só, um Salvar que só aparece com alteração, aviso ao sair, Equipe + Acessos num bloco).

**Architecture:** `stage` continua texto (sem migration). Um módulo novo `situacao.py` concentra a "situação calculada" (usada no desbloquear e no reabrir) e o registro do uso do canal, chamado de dentro das três ações de oportunidade que contam. O alerta reaproveita o tipo `parcerias_convite` (mesmo interruptor), com outra `referencia`. No front, o card ganha um hook de "alterações não salvas".

**Tech Stack:** FastAPI + SQLAlchemy (testes SQLite), React 19 + TS + Tailwind, react-router-dom 6 com `BrowserRouter` (sem data router, então sem `useBlocker`).

**Spec:** `docs/superpowers/specs/2026-12-09-parcerias-ajustes-klose-design.md` (seção Entrega B).

---

## Regras para quem executa

- Igual à Entrega A: português, commits sem acento terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`, **perguntar antes de commitar**, testes no container (SQLite), nunca `alembic upgrade` no container.
- Sem migration. Há um **script de dados** para o homo (Task 6), que o usuário roda.

## Mapa do que existe hoje

- Situações: `backend/app/services/parcerias/etapas.py:23-28` (`ETAPAS_AQUISICAO`).
- Aceite dos termos: `termos.py:82-84` → `ativacao.ativar` (`ativacao.py`, grava `stage="ativado"` e `activated_at`).
- Desbloquear recalcula: `bloqueio.py:61`.
- Gatilhos (todos em `oportunidades.py`): `definir_elegibilidade` (commit ~L284), `mover` (commit ~L261), `confirmar_ganho` (commit ~L321).
- Criar oportunidade recusa bloqueado: `oportunidades.py:140`.
- Alertas: `backend/app/services/notificacoes/parcerias.py` (`avisar_convites` L174-202, `avisar_parcerias` L205-207, `_avisar`, `_admins`, `_usuario`, `_sem_repetir`, `dia_local`, `JANELA`).
- Dashboard: `dashboard.py:130-138` (`_situacao_parada`, só `stage == "ativado"`), `:303` (`candidatas`), retorno de `painel_hs` ~L314; schema `DashHS` em `schemas/parcerias.py` ~L1108.
- Campos já no model e sem uso: `activation_evidence`, `activation_opportunity_id`, `loss_reason`, `loss_detail`, `lost_at`.
- Front: `constants/parcerias.ts` (`ETAPAS_AQUISICAO` L34-39, `EVIDENCIA_LABEL` L75-79), `pages/parcerias/ParceiroDetalhe.tsx` (cabeçalho L236-281; blocos L286-475), `AquisicaoKanban.tsx` (badge de evidência L146-147), `components/settings/NotificacoesConfig.tsx:143`.

---

### Task 1: Ativo no aceite dos termos e situação calculada

**Files:**
- Create: `backend/app/services/parcerias/situacao.py`
- Modify: `backend/app/services/parcerias/etapas.py:23-28`
- Modify: `backend/app/services/parcerias/ativacao.py`
- Modify: `backend/app/services/parcerias/bloqueio.py:61`
- Modify: testes que esperam `"ativado"` depois do aceite: `test_parcerias_hunter_termos.py:57,82,135,166`, `test_parcerias_hunter_cadastro_bloqueio.py:160,184`, `test_parcerias_hunter_situacoes.py:13,43`
- Test: `backend/tests/unit/test_parcerias_ativacao.py`

- [ ] **Step 1: Teste que falha** — `backend/tests/unit/test_parcerias_ativacao.py`:

```python
"""Klose, Regra 2: Ativo (termos) x Ativado (uso do canal) e Perdido."""
from datetime import datetime

from app.models.partner import Partner
from app.services.parcerias import situacao
from tests.unit.apoio_parcerias import headers, oportunidade, parceiro, usuario

URL = "/api/v1/parcerias"


def test_etapas_da_aquisicao(client, admin_headers):
    r = client.get(f"{URL}/etapas", headers=admin_headers).json()
    assert [e["codigo"] for e in r["aquisicao"]] == [
        "potencial", "convidado", "ativo", "ativado", "bloqueado", "perdido"]


def test_situacao_calculada(db):
    p = parceiro(db, stage="potencial", terms_accepted_at=None)
    assert situacao.calculada(db, p) == "potencial"
    usuario(db, "partner", "dono@dmap.com", p)
    assert situacao.calculada(db, p) == "convidado"
    p.terms_accepted_at = datetime.utcnow()
    assert situacao.calculada(db, p) == "ativo"
    p.activation_evidence = "proposta_enviada"
    assert situacao.calculada(db, p) == "ativado"
```

E, em `test_parcerias_hunter_termos.py`, o teste de aceite passa a esperar Ativo:

```python
    assert p.stage == "ativo" and p.terms_accepted_at and p.activated_at is None
```

- [ ] **Step 2: Rodar e ver falhar** — `python -m pytest tests/unit/test_parcerias_ativacao.py tests/unit/test_parcerias_hunter_termos.py -q -p no:cacheprovider`.

- [ ] **Step 3: Implementar**

`etapas.py`:

```python
ETAPAS_AQUISICAO = (
    Etapa("potencial", "Potencial"),
    Etapa("convidado", "Convidado"),
    Etapa("ativo", "Ativo"),
    Etapa("ativado", "Ativado"),
    Etapa("bloqueado", "Bloqueado"),
    Etapa("perdido", "Perdido"),
)

# Motivos do Perdido do parceiro (só a gestão marca).
MOTIVOS_PERDA_PARCEIRO = ("Sem interesse", "Não assinou os termos", "Sem perfil", "Outro")
```

Atualizar a docstring do módulo (linhas 7-8): "A Aquisição tem 6 situações: potencial, convidado, ativo (aceitou os termos), ativado (usou o canal), bloqueado e perdido. Elas mudam com o convite, o aceite, o primeiro uso do canal, o Bloquear e o Perdido; o card não anda na mão."

`backend/app/services/parcerias/situacao.py`:

```python
"""
Situação do parceiro na Aquisição (Klose, Regra 2, 09/12/2026).

- potencial → convidado (primeiro login) → ativo (aceitou os termos) → ativado (usou o canal)
- bloqueado e perdido saem disso e, ao desbloquear/reabrir, voltam para a situação calculada.
"""
from datetime import datetime
from typing import Optional

from sqlalchemy.orm import Session

from app.models.partner import Partner
from app.models.partner_opportunity import PartnerOpportunity
from app.models.role import Role
from app.models.user import User
from app.services.parcerias import atividades

PAPEIS_DONOS = ("partner", "hunter")
EVIDENCIAS = {
    "oportunidade_validada": "primeira oportunidade validada",
    "proposta_enviada": "primeira proposta enviada",
    "primeira_venda": "primeira venda confirmada",
}


def tem_dono(db: Session, p: Partner) -> bool:
    return db.query(User.id).join(Role, User.role_id == Role.id).filter(
        User.partner_id == p.id, User.is_deleted.is_(False), Role.name.in_(PAPEIS_DONOS)).first() is not None


def calculada(db: Session, p: Partner) -> str:
    """A situação pelo que já aconteceu (sem olhar bloqueio nem perda)."""
    if p.activation_evidence:
        return "ativado"
    if p.terms_accepted_at:
        return "ativo"
    return "convidado" if tem_dono(db, p) else "potencial"


def marcar_ativo(db: Session, p: Partner, user: Optional[User]) -> None:
    """Aceite dos termos. Quem chama faz o commit."""
    p.stage = "ativo"
    atividades.registrar_evento(db, user, "Parceiro ativo (aceite dos termos)", partner_id=p.id)


def registrar_uso(db: Session, op: PartnerOpportunity, evidencia: str, user: Optional[User]) -> None:
    """
    Primeiro uso do canal: Ativo → Ativado. Só sobe (nunca desce) e só uma vez.
    Bloqueado/Perdido não mudam de situação, mas a evidência fica guardada para a volta.
    Quem chama faz o commit.
    """
    p = op.partner
    if p is None or p.activation_evidence:
        return
    p.activation_evidence = evidencia
    p.activated_at = datetime.utcnow()
    p.activation_opportunity_id = op.id
    if p.stage == "ativo":
        p.stage = "ativado"
        atividades.registrar_evento(db, user, f"Parceiro ativado ({EVIDENCIAS[evidencia]})",
                                    partner_id=p.id, tipo="card_won")
```

`ativacao.py` (fica como fachada para não quebrar quem importa):

```python
"""
Aceite dos termos: o parceiro vira Ativo. O Ativado vem depois, com o uso do canal
(situacao.registrar_uso).
"""
from typing import Optional

from sqlalchemy.orm import Session

from app.models.partner import Partner
from app.models.user import User
from app.services.parcerias import situacao


def ativar(db: Session, parceiro: Partner, user: Optional[User]) -> None:
    """Quem chama faz o commit."""
    situacao.marcar_ativo(db, parceiro, user)
```

`bloqueio.py:61` (dentro de `desbloquear`), trocar a linha por:

```python
    p.stage = situacao.calculada(db, p)
```

(importar `situacao`; a variável `tem_dono` do laço continua sendo usada só para os logins — se ficar sem uso, remover.)

`termos.py` não muda (continua `ativou = p.stage in ("potencial", "convidado")`), mas a mensagem de `_notificar_gestao` já diz "está ativo": manter.

- [ ] **Step 4: Ajustar os testes antigos** — onde o teste é **aceite dos termos** ou **desbloquear quem tinha aceitado**, trocar a expectativa `"ativado"` por `"ativo"`:
  - `test_parcerias_hunter_termos.py:57,82,135,166`;
  - `test_parcerias_hunter_cadastro_bloqueio.py:160,184` (desbloqueio de quem aceitou os termos, sem evidência);
  - `test_parcerias_hunter_situacoes.py:43` → lista `["potencial","convidado","ativo","ativado","bloqueado","perdido"]`; `:13` acrescentar `"ativo"` e `"perdido"` aos destinos que o `mover` recusa.
  - `test_parcerias_alertas.py:219` (`p.stage = "ativado"`) continua válido (só precisa não ser "convidado").

- [ ] **Step 5: Rodar** `python -m pytest tests/unit -k "parcerias" -q -p no:cacheprovider`. Expected: tudo passa.

- [ ] **Step 6: Commit** (perguntar antes) — `feat(parcerias): parceiro Ativo no aceite dos termos (Ativado fica para o uso do canal)`.

---

### Task 2: Ativado automático no primeiro uso do canal

**Files:**
- Modify: `backend/app/services/parcerias/oportunidades.py` (`mover`, `definir_elegibilidade`, `confirmar_ganho`)
- Test: `backend/tests/unit/test_parcerias_ativacao.py`

- [ ] **Step 1: Testes que falham**

```python
def _ativo(db):
    return parceiro(db, stage="ativo")


def test_elegibilidade_validada_ativa(client, db, admin_headers):
    p = _ativo(db)
    op = oportunidade(db, p)
    r = client.put(f"{URL}/oportunidades/{op.id}/elegibilidade", json={"status": "validada"}, headers=admin_headers)
    assert r.status_code == 200, r.text
    db.expire_all()
    p = db.query(Partner).get(p.id)
    assert (p.stage, p.activation_evidence, p.activation_opportunity_id) == ("ativado", "oportunidade_validada", op.id)
    assert p.activated_at is not None


def test_chegar_em_proposta_ativa(client, db, admin_headers):
    p = _ativo(db)
    op = oportunidade(db, p, stage="oportunidade")
    r = client.put(f"{URL}/oportunidades/{op.id}/mover",
                   json={"stage": "proposta", "expected_close_date": "2027-01-31"}, headers=admin_headers)
    assert r.status_code == 200, r.text
    db.expire_all()
    assert db.query(Partner).get(p.id).activation_evidence == "proposta_enviada"


def test_rejeitar_nao_ativa_e_ativado_nao_muda_de_evidencia(client, db, admin_headers):
    p = _ativo(db)
    op = oportunidade(db, p)
    client.put(f"{URL}/oportunidades/{op.id}/elegibilidade",
               json={"status": "rejeitada", "note": "Cliente da H&S"}, headers=admin_headers)
    db.expire_all()
    assert db.query(Partner).get(p.id).stage == "ativo"

    outra = oportunidade(db, p, cnpj="11444777000161")
    client.put(f"{URL}/oportunidades/{outra.id}/elegibilidade", json={"status": "validada"}, headers=admin_headers)
    terceira = oportunidade(db, p, cnpj="33444555000181")
    client.put(f"{URL}/oportunidades/{terceira.id}/elegibilidade", json={"status": "validada"}, headers=admin_headers)
    db.expire_all()
    assert db.query(Partner).get(p.id).activation_opportunity_id == outra.id
```

(Antes de escrever o teste de Proposta, conferir em `etapas.validar_mudanca_oportunidade` (L60-93) o que a trava exige para chegar em `proposta` além de `expected_close_date` — produto, valor etc. — e montar a oportunidade com isso, ou usar a gestão se ela pular a trava. O objetivo do teste é só o gatilho.)

- [ ] **Step 2: Rodar e ver falhar.**

- [ ] **Step 3: Implementar** (importar `situacao` em `oportunidades.py`):

Em `definir_elegibilidade`, antes do `db.commit()`:

```python
    if req.status == "validada":
        situacao.registrar_uso(db, op, "oportunidade_validada", user)
```

Em `mover`, dentro do `if origem != req.stage:`, depois de `op.stage = req.stage`:

```python
        if req.stage == "proposta":
            situacao.registrar_uso(db, op, "proposta_enviada", user)
```

Em `confirmar_ganho`, no ramo `confirmar`, depois de `comissoes.gerar(db, op, agora)`:

```python
        situacao.registrar_uso(db, op, "primeira_venda", user)
```

- [ ] **Step 4: Rodar** `tests/unit/test_parcerias_ativacao.py tests/unit/test_parcerias_oportunidades.py tests/unit/test_parcerias_contrato_ganho.py`. Expected: passa.

- [ ] **Step 5: Commit** (perguntar antes) — `feat(parcerias): parceiro Ativado no primeiro uso do canal`.

---

### Task 3: Perdido com motivo e Reabrir

**Files:**
- Create: `backend/app/services/parcerias/perda.py`
- Modify: `backend/app/schemas/parcerias.py` (novo `PerdaParceiroRequest`)
- Modify: `backend/app/api/v1/endpoints/parcerias.py` (rotas junto de bloquear/desbloquear, ~L147-156)
- Modify: `backend/app/services/parcerias/oportunidades.py:140` (Perdido não cria oportunidade)
- Test: `backend/tests/unit/test_parcerias_ativacao.py`

- [ ] **Step 1: Testes que falham**

```python
def test_gestao_marca_perdido_com_motivo_e_reabre(client, db, admin_headers):
    p = parceiro(db, stage="potencial", terms_accepted_at=None)
    sem_motivo = client.post(f"{URL}/parceiros/{p.id}/perder", json={"motivo": ""}, headers=admin_headers)
    assert sem_motivo.status_code == 422
    r = client.post(f"{URL}/parceiros/{p.id}/perder",
                    json={"motivo": "Sem interesse", "detalhe": "Não quer revender"}, headers=admin_headers)
    assert r.status_code == 200, r.text
    assert (r.json()["stage"], r.json()["loss_reason"]) == ("perdido", "Sem interesse")

    volta = client.post(f"{URL}/parceiros/{p.id}/reabrir", headers=admin_headers)
    assert volta.status_code == 200
    assert volta.json()["stage"] == "potencial" and volta.json()["loss_reason"] is None


def test_so_gestao_marca_perdido(client, db):
    p = parceiro(db)
    h = headers(usuario(db, "partner", "dono@dmap.com", p))
    assert client.post(f"{URL}/parceiros/{p.id}/perder", json={"motivo": "Sem interesse"}, headers=h).status_code == 403


def test_perdido_nao_registra_oportunidade(client, db, admin_headers):
    p = parceiro(db, stage="perdido")
    r = client.post(f"{URL}/oportunidades", json={
        "partner_id": p.id, "title": "X", "deal_type": "Nova Venda", "sector": "Frigoríficos",
        "relationship_type": "Prospect", "context": "x", "cnpj": "11222333000181", "company_name": "A",
        "company_city": "Chapecó", "company_state": "SC", "contact_name": "Ana Souza",
        "contact_email": "ana@a.com", "contact_phone": "(49) 98888-7777"}, headers=admin_headers)
    assert r.status_code == 422
```

- [ ] **Step 2: Rodar e ver falhar.**

- [ ] **Step 3: Implementar**

Schema:

```python
class PerdaParceiroRequest(BaseModel):
    motivo: str = Field(..., max_length=255)
    detalhe: Optional[str] = Field(None, max_length=2000)
```

`backend/app/services/parcerias/perda.py`:

```python
"""Perdido do parceiro (Klose, Regra 2): a empresa não quis entrar ou desistiu. Só a gestão."""
from datetime import datetime

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.partner import Partner
from app.models.user import User
from app.schemas.parcerias import PerdaParceiroRequest
from app.services.parcerias import acesso, atividades, situacao
from app.services.parcerias.etapas import MOTIVOS_PERDA_PARCEIRO


def _422(mensagem: str) -> HTTPException:
    return HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, mensagem)


def perder(db: Session, user: User, partner_id: int, req: PerdaParceiroRequest) -> Partner:
    acesso.exigir_gestao(user)
    p = acesso.buscar_parceiro(db, user, partner_id)
    if p.stage == "bloqueado":
        raise _422("Desbloqueie o parceiro antes.")
    if p.stage == "perdido":
        raise _422("Este parceiro já está como Perdido.")
    motivo = (req.motivo or "").strip()
    if motivo not in MOTIVOS_PERDA_PARCEIRO:
        raise _422("Escolha o motivo da perda.")
    p.stage = "perdido"
    p.loss_reason = motivo
    p.loss_detail = (req.detalhe or "").strip() or None
    p.lost_at = datetime.utcnow()
    texto = f"Parceiro perdido: {motivo}" + (f" — {p.loss_detail}" if p.loss_detail else "")
    atividades.registrar_evento(db, user, texto, partner_id=p.id, tipo="card_lost")
    db.commit()
    db.refresh(p)
    return p


def reabrir(db: Session, user: User, partner_id: int) -> Partner:
    acesso.exigir_gestao(user)
    p = acesso.buscar_parceiro(db, user, partner_id)
    if p.stage != "perdido":
        raise _422("Só parceiro Perdido é reaberto.")
    p.loss_reason = p.loss_detail = p.lost_at = None
    p.stage = situacao.calculada(db, p)
    atividades.registrar_evento(db, user, "Parceiro reaberto", partner_id=p.id)
    db.commit()
    db.refresh(p)
    return p
```

(Conferir se `atividades.registrar_evento` aceita `tipo="card_lost"`; se só aceitar uma lista fechada, usar o tipo padrão.)

Rotas (depois de `desbloquear_parceiro`):

```python
@router.post("/parceiros/{partner_id}/perder", response_model=ParceiroResponse)
def perder_parceiro(partner_id: int, req: PerdaParceiroRequest, db: Session = Depends(get_db),
                    current_user: User = Depends(get_current_active_user)):
    return respostas.parceiro_out(db, perda.perder(db, current_user, partner_id, req), current_user)


@router.post("/parceiros/{partner_id}/reabrir", response_model=ParceiroResponse)
def reabrir_parceiro(partner_id: int, db: Session = Depends(get_db),
                     current_user: User = Depends(get_current_active_user)):
    return respostas.parceiro_out(db, perda.reabrir(db, current_user, partner_id), current_user)
```

`oportunidades.criar` (~L140):

```python
    if not dono or dono.is_deleted or dono.stage in ("bloqueado", "perdido"):
        raise _422("Parceiro bloqueado ou perdido não registra oportunidade.")
```

(Se algum teste antigo conferir o texto "Parceiro bloqueado não registra oportunidade.", ajustar a frase esperada.)

Também expor os motivos no `GET /parcerias/etapas` (para o front montar a lista): no handler de `/etapas` (`endpoints/parcerias.py:76-81`), acrescentar `"motivos_perda_parceiro": list(MOTIVOS_PERDA_PARCEIRO)` à resposta e o campo no schema de resposta das etapas (`motivos_perda_parceiro: List[str] = []`).

- [ ] **Step 4: Rodar** `tests/unit/test_parcerias_ativacao.py tests/unit/test_parcerias_oportunidades.py tests/unit/test_parcerias_aquisicao.py`.

- [ ] **Step 5: Commit** (perguntar antes) — `feat(parcerias): parceiro Perdido com motivo e Reabrir`.

---

### Task 4: Alerta de 30 dias em Ativo sem uso

**Files:**
- Modify: `backend/app/services/notificacoes/parcerias.py`
- Test: `backend/tests/unit/test_parcerias_alertas.py`

- [ ] **Step 1: Testes que falham** (no fim do arquivo; usam `AGORA`, `D`, `usuario`, `parceiro`, `oportunidade`, `avisos` e a fixture `emails` do próprio arquivo):

```python
def _ativa(db, ha_dias: int, com_responsavel=True):
    hs = usuario(db, "salesperson", "resp2@hs.com") if com_responsavel else None
    p = parceiro(db, "Ativa", stage="ativo", terms_accepted_at=AGORA - timedelta(days=ha_dias),
                 hs_owner_id=hs.id if hs else None)
    return p, hs


class TestAtivoSemUso:

    def test_dia_29_nao_avisa(self, db, emails):
        _ativa(db, 29)
        assert alertas.avisar_ativos_sem_uso(db, AGORA) == 0

    def test_dia_30_avisa_uma_vez(self, db, emails):
        _, hs = _ativa(db, 30)
        assert alertas.avisar_ativos_sem_uso(db, AGORA) == 1
        assert alertas.avisar_ativos_sem_uso(db, AGORA + D) == 0
        [a] = avisos(db, hs.id, "parcerias_convite")
        assert a.title == "Parceiro ativo há 30 dias sem oportunidade"

    def test_com_oportunidade_nao_avisa(self, db, emails):
        p, _ = _ativa(db, 30)
        oportunidade(db, p)
        assert alertas.avisar_ativos_sem_uso(db, AGORA) == 0

    def test_ativado_nao_avisa(self, db, emails):
        p, _ = _ativa(db, 30)
        p.stage = "ativado"
        db.commit()
        assert alertas.avisar_ativos_sem_uso(db, AGORA) == 0
```

- [ ] **Step 2: Rodar e ver falhar.**

- [ ] **Step 3: Implementar** — depois de `avisar_convites`:

```python
# ─── 3. Ativo sem uso (Klose, Regra 2) ───────────────────────────────────────

DIAS_ATIVO_SEM_USO = 30


def avisar_ativos_sem_uso(db: Session, agora: datetime) -> int:
    """Aceitou os termos há 30 dias e não registrou nenhuma oportunidade. Avisa uma vez."""
    total = 0
    for p in db.query(Partner).filter(Partner.is_deleted.is_(False), Partner.stage == "ativo",
                                      Partner.terms_accepted_at.isnot(None)).all():
        dias = (dia_local(agora) - dia_local(p.terms_accepted_at)).days
        if not (DIAS_ATIVO_SEM_USO <= dias < DIAS_ATIVO_SEM_USO + JANELA.days):
            continue
        tem_oportunidade = db.query(PartnerOpportunity.id).filter(
            PartnerOpportunity.partner_id == p.id, PartnerOpportunity.is_deleted.is_(False)).first()
        if tem_oportunidade:
            continue
        titulo = "Parceiro ativo há 30 dias sem oportunidade"
        mensagem = (f"{p.name} aceitou os termos em {(p.terms_accepted_at + BRASILIA):%d/%m} e ainda não "
                    "registrou nenhuma oportunidade. Vale um contato de acompanhamento.")
        responsavel = _usuario(db, p.hs_owner_id)
        hs = [responsavel] if responsavel and responsavel.is_active and not responsavel.is_deleted else _admins(db)
        for u in _sem_repetir(hs):
            total += _avisar(db, u, "parcerias_convite", titulo, mensagem,
                             f"/parcerias/aquisicao/{p.id}", f"parc_ativo_sem_uso:{p.id}")
    return total
```

(importar `PartnerOpportunity` no topo, se ainda não estiver.) E:

```python
def avisar_parcerias(db: Session, agora: datetime) -> int:
    """O job diário: os três alertas."""
    return avisar_protecao(db, agora) + avisar_convites(db, agora) + avisar_ativos_sem_uso(db, agora)
```

Atualizar a docstring do módulo (L1-12) citando o terceiro aviso.

- [ ] **Step 4: Rodar** `tests/unit/test_parcerias_alertas.py`.

- [ ] **Step 5: Commit** (perguntar antes) — `feat(parcerias): alerta de parceiro ativo ha 30 dias sem oportunidade`.

---

### Task 5: Dashboard — Ativos x Ativados e paradas

**Files:**
- Modify: `backend/app/services/parcerias/dashboard.py:130-138,303,314-322`
- Modify: `backend/app/schemas/parcerias.py` (`DashHS` ~L1108)
- Test: `backend/tests/unit/test_parcerias_dashboard_hs.py`

- [ ] **Step 1: Teste que falha** (no arquivo existente, usando o padrão de chamada dele para `painel_hs`):

```python
def test_conta_ativos_e_ativados(db, test_admin_user):
    from app.services.parcerias import dashboard
    from tests.unit.apoio_parcerias import parceiro
    parceiro(db, "A", stage="ativo")
    parceiro(db, "B", stage="ativado")
    parceiro(db, "C", stage="ativado")
    parceiro(db, "H", stage="ativado", kind="hunter")
    r = dashboard.painel_hs(db, test_admin_user, None, None)
    assert r["situacoes"] == {"ativo": 1, "ativado": 2}
```

(Se `painel_hs` exigir datas, passar as mesmas que os outros testes do arquivo usam.)

- [ ] **Step 2: Rodar e ver falhar.**

- [ ] **Step 3: Implementar**
  - `_situacao_parada` (L138): `return ultima, dias, p.stage in ("ativo", "ativado") and dias is not None and dias >= DIAS_PARADA`; na L134-135, a base sem atividade passa a ser `p.activated_at or p.terms_accepted_at or p.created_at`.
  - `candidatas` (L303): `p.kind == "empresa" and p.stage in ("ativo", "ativado")`.
  - No `return` de `painel_hs`, acrescentar:

```python
        "situacoes": {
            s: sum(1 for p in escopo.values() if p.kind == "empresa" and p.stage == s)
            for s in ("ativo", "ativado")
        },
```

  - `DashHS`: `situacoes: Dict[str, int] = {}`.

- [ ] **Step 4: Rodar** `tests/unit/test_parcerias_dashboard_hs.py tests/unit/test_parcerias_dashboard_secoes.py tests/unit/test_parcerias_dashboard_externos.py`.

- [ ] **Step 5: Commit** (perguntar antes) — `feat(parcerias): dashboard separa parceiros ativos e ativados`.

---

### Task 6: Script de dados para o homo

**Files:**
- Create: `backend/scripts/parcerias/ativo_x_ativado.py`

- [ ] **Step 1: Script** (com `--dry`, como os de `scripts/imports/`):

```python
"""
Entrega B (Klose): quem está em "ativado" só por ter aceitado os termos passa a "ativo".
Quem tem evidência de uso (activation_evidence) continua "ativado".

Uso: python scripts/parcerias/ativo_x_ativado.py --dry   (só mostra)
     python scripts/parcerias/ativo_x_ativado.py         (grava)
Rodar só no HOMO (a produção não tinha parceiros em 09/12/2026; conferir antes).
"""
import sys

from app.db.session import SessionLocal
from app.models.partner import Partner

dry = "--dry" in sys.argv
db = SessionLocal()
try:
    alvos = db.query(Partner).filter(Partner.stage == "ativado", Partner.activation_evidence.is_(None)).all()
    for p in alvos:
        print(f"{p.id} {p.name}: ativado → ativo")
        p.stage = "ativo"
    if dry:
        db.rollback()
        print(f"[dry] {len(alvos)} parceiro(s) mudariam.")
    else:
        db.commit()
        print(f"{len(alvos)} parceiro(s) atualizados.")
finally:
    db.close()
```

- [ ] **Step 2:** não rodar no container local (banco de produção). Fica para o usuário no console do homo.

- [ ] **Step 3: Commit** (perguntar antes) — `chore(parcerias): script ativo x ativado para o homo`.

---

### Task 7: Front — situações, cabeçalho, Perdido/Reabrir

**Files:**
- Modify: `frontend/src/constants/parcerias.ts:34-39,75-79`
- Modify: `frontend/src/services/parceriasService.ts` (métodos `perder`, `reabrir`; `motivos_perda_parceiro` no tipo das etapas)
- Create: `frontend/src/components/parcerias/PerderParceiroModal.tsx`
- Modify: `frontend/src/pages/parcerias/ParceiroDetalhe.tsx` (cabeçalho L236-281)
- Modify: `frontend/src/components/settings/NotificacoesConfig.tsx:143`

- [ ] **Step 1: Constantes**

```ts
export const ETAPAS_AQUISICAO = [
  { codigo: "potencial", nome: "Potencial", cor: COLORS.board.gray },
  { codigo: "convidado", nome: "Convidado", cor: COLORS.board.amber },
  { codigo: "ativo", nome: "Ativo", cor: COLORS.board.blue },
  { codigo: "ativado", nome: "Ativado", cor: COLORS.board.green },
  { codigo: "bloqueado", nome: "Bloqueado", cor: COLORS.board.red },
  { codigo: "perdido", nome: "Perdido", cor: COLORS.board.gray },
];

export const EVIDENCIA_LABEL: Record<string, string> = {
  oportunidade_validada: "primeira oportunidade validada",
  proposta_enviada: "primeira proposta enviada",
  primeira_venda: "primeira venda confirmada",
};
```

(Conferir se `COLORS.board` tem `blue` e `gray` — já são usados em `corDaEtapa`.) Atualizar o comentário: "mudam sozinhas (convite, aceite, primeiro uso) ou pelos botões Bloquear e Perdido".

- [ ] **Step 2: Serviço**

```ts
  async perderParceiro(id: number, motivo: string, detalhe?: string) {
    return (await api.post<Parceiro>(`${BASE}/parceiros/${id}/perder`, { motivo, detalhe })).data;
  },
  async reabrirParceiro(id: number) {
    return (await api.post<Parceiro>(`${BASE}/parceiros/${id}/reabrir`)).data;
  },
```

e `motivos_perda_parceiro?: string[]` no tipo devolvido por `etapas()`.

- [ ] **Step 3: Modal** — `PerderParceiroModal.tsx`:

```tsx
import { useEffect, useState } from "react";
import { BaseModal, Button, FormField, SelectMenu, Textarea } from "../common";

interface Props {
  isOpen: boolean;
  motivos: string[];
  onClose: () => void;
  onConfirmar: (motivo: string, detalhe: string) => Promise<void>;
}

/** Marcar o parceiro como Perdido: motivo obrigatório, detalhe opcional. */
export default function PerderParceiroModal({ isOpen, motivos, onClose, onConfirmar }: Props) {
  const [motivo, setMotivo] = useState("");
  const [detalhe, setDetalhe] = useState("");
  const [salvando, setSalvando] = useState(false);
  useEffect(() => { if (isOpen) { setMotivo(""); setDetalhe(""); } }, [isOpen]);
  const confirmar = async () => {
    setSalvando(true);
    try { await onConfirmar(motivo, detalhe); } finally { setSalvando(false); }
  };
  return (
    <BaseModal isOpen={isOpen} onClose={onClose} title="Marcar parceiro como Perdido" size="md"
      footer={<div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>Cancelar</Button>
        <Button onClick={confirmar} loading={salvando} disabled={!motivo}>Marcar como Perdido</Button>
      </div>}>
      <div className="space-y-3">
        <FormField label="Motivo" required>
          <SelectMenu value={motivo} placeholder="Escolha" options={motivos.map((m) => ({ value: m, label: m }))} onChange={setMotivo} />
        </FormField>
        <FormField label="Detalhe">
          <Textarea value={detalhe} rows={3} maxLength={2000} onChange={(e) => setDetalhe(e.target.value)} />
        </FormField>
      </div>
    </BaseModal>
  );
}
```

- [ ] **Step 4: Cabeçalho do card** (`ParceiroDetalhe.tsx`)
  - `const ativado = parceiro.stage === "ativado";` e `const perdido = parceiro.stage === "perdido";` (L111-112), mais estado `const [perdendo, setPerdendo] = useState(false);` e `const [motivosPerda, setMotivosPerda] = useState<string[]>([]);` (preencher em `carregar` com `e.motivos_perda_parceiro ?? []`).
  - Linha de evidência (L247-252) passa a:

```tsx
            {parceiro.activation_evidence && parceiro.activated_at && (
              <p className="text-sm text-emerald-600 dark:text-emerald-400">
                Ativado em {new Date(parceiro.activated_at).toLocaleDateString("pt-BR")} — {EVIDENCIA_LABEL[parceiro.activation_evidence]}
              </p>
            )}
            {perdido && parceiro.loss_reason && (
              <p className="text-sm text-slate-500">Perdido: {parceiro.loss_reason}{parceiro.loss_detail ? ` — ${parceiro.loss_detail}` : ""}</p>
            )}
```

  - Selo "Parceiro Ativo" (azul) quando `stage === "ativo"`, mantendo "Parceiro Ativado" (verde) e "Bloqueado".
  - Botões da gestão (ao lado de Bloquear, L264-271): se `perdido` → botão **Reabrir** (chama `reabrirParceiro` e `preencher`); se não bloqueado e não perdido → botão **Perdido** (abre o modal; `onConfirmar` chama `perderParceiro`, `preencher`, fecha e `showSuccess("Parceiro marcado como Perdido.")`). O Bloquear fica escondido quando `perdido`.

- [ ] **Step 5: Notificações** — `NotificacoesConfig.tsx:143`: título "Convite e parceiro sem uso" e descrição "Convidado sem aceitar os termos (23 e 30 dias) e parceiro ativo há 30 dias sem oportunidade. Sino e e-mail."

- [ ] **Step 6:** `npm run type-check && npm run build`.

- [ ] **Step 7: Commit** (perguntar antes) — `feat(parcerias): situacoes Ativo/Ativado/Perdido no card e no board`.

---

### Task 8: Front — um Salvar só, aviso ao sair e CNPJ num bloco

**Files:**
- Create: `frontend/src/hooks/useAvisoAoSair.ts`
- Modify: `frontend/src/pages/parcerias/ParceiroDetalhe.tsx`

- [ ] **Step 1: Hook** — `frontend/src/hooks/useAvisoAoSair.ts`. Sem data router não há `useBlocker`; o hook cobre fechar/recarregar a aba (`beforeunload`) e clique em links internos (`<a>` do menu e do app), perguntando antes:

```ts
import { useEffect } from "react";

const PERGUNTA = "Você tem alterações não salvas. Sair sem salvar?";

/**
 * Enquanto `sujo` for true: pergunta antes de fechar/recarregar a aba e antes de seguir
 * um link interno. Botões que navegam com navigate() devem chamar `podeSair()` antes.
 */
export function useAvisoAoSair(sujo: boolean) {
  useEffect(() => {
    if (!sujo) return;
    const aoFechar = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    const aoClicar = (e: MouseEvent) => {
      const link = (e.target as HTMLElement).closest("a");
      if (!link || link.target === "_blank" || !link.href.startsWith(window.location.origin)) return;
      if (!window.confirm(PERGUNTA)) { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener("beforeunload", aoFechar);
    document.addEventListener("click", aoClicar, true);
    return () => {
      window.removeEventListener("beforeunload", aoFechar);
      document.removeEventListener("click", aoClicar, true);
    };
  }, [sujo]);
}

export const podeSair = (sujo: boolean) => !sujo || window.confirm(PERGUNTA);
```

- [ ] **Step 2: ParceiroDetalhe**
  - Calcular `sujo`: `const sujo = !!parceiro && podeEditar && JSON.stringify(form) !== JSON.stringify(formDoParceiro(parceiro));` — some sozinho quando a pessoa desfaz a edição.
  - `useAvisoAoSair(sujo);` (chamar antes do `if (!parceiro) return`, com `parceiro` podendo ser null, para respeitar a ordem dos hooks).
  - Botão voltar (L238-244): `onClick={() => podeSair(sujo) && navigate("/parcerias/aquisicao")}`.
  - Remover os três `<Button onClick={salvar} ...>Salvar</Button>` (L317, L338, L380).
  - Remover o campo CNPJ do bloco "Programa de Parceiros" (L289-291) **só quando não é hunter** (hunter mostra CPF/CNPJ ali e não tem "Dados do parceiro" com CNPJ editável? conferir: `CAMPOS_TEXTO` inclui `cnpj`, então para empresa ele já aparece em Dados do parceiro; para hunter com CPF, manter o campo em Programa de Parceiros).
  - No fim da coluna da esquerda (dentro do `div` L285, depois do último bloco), a faixa:

```tsx
          {sujo && (
            <div className="sticky bottom-0 z-10 -mx-4 -mb-4 flex items-center justify-between gap-2 border-t border-amber-500/40 bg-amber-50 px-4 py-3 dark:bg-amber-500/10">
              <span className="text-sm font-medium text-amber-700 dark:text-amber-400">Alterações não salvas</span>
              <span className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => setForm(formDoParceiro(parceiro))}>Descartar</Button>
                <Button size="sm" onClick={salvar} disabled={!form.name?.trim() || temErro(erros)}>Salvar</Button>
              </span>
            </div>
          )}
```

  (`erros`/`temErro` já existem no arquivo para o antigo Salvar de "Dados do parceiro".)

- [ ] **Step 3:** `npm run type-check && npm run build`.

- [ ] **Step 4: Conferência manual no `npm run dev`** (se o usuário quiser): editar um campo → faixa aparece; desfazer → some; clicar no menu lateral → pergunta; F5 → navegador pergunta.

- [ ] **Step 5: Commit** (perguntar antes) — `feat(parcerias): card do parceiro com um Salvar so e aviso ao sair`.

---

### Task 9: Front — Equipe e Acessos num bloco só

**Files:**
- Modify: `frontend/src/pages/parcerias/ParceiroDetalhe.tsx` (blocos L384-475)

- [ ] **Step 1:** Juntar as duas listas numa só, dentro de um `ExpandableSection title="Equipe"` (badge = ativos de membros + acessos). Tipo local:

```ts
type PessoaDaEquipe =
  | { tipo: "responsavel"; chave: string; nome: string; email: string; acesso: Acesso }
  | { tipo: "vendedor"; chave: string; nome: string; email: string | null; membro: Membro };

const pessoas: PessoaDaEquipe[] = [
  ...(gestao ? acessos.map((a) => ({ tipo: "responsavel" as const, chave: `a${a.id}`, nome: a.name ?? a.email, email: a.email, acesso: a })) : []),
  ...equipe.map((m) => ({ tipo: "vendedor" as const, chave: `m${m.id}`, nome: m.name, email: m.email, membro: m })),
];
```

(Conferir se `Acesso` tem `name`; se não tiver, usar só o e-mail.)

- [ ] **Step 2:** Cada linha mostra nome · e-mail, a etiqueta (**Responsável da empresa** em violeta, **Vendedor** em azul, pequenas, `rounded-full px-2 text-xs`) e as **mesmas ações de hoje**: responsável → `StatusDoAcesso`, `AcoesDoConvite` (`urlConviteAcesso`), ativar/desativar (`alternarAcesso`); vendedor → o que já existe nas L389-424 (status, convite, "Dar acesso ao CRM", ativar/desativar, `FormularioDeAcesso` quando `darAcessoA === m.id`).

- [ ] **Step 3:** Formulário de adicionar com a escolha no topo (só a gestão vê a opção "Responsável da empresa"; o parceiro dono adiciona só vendedor):

```tsx
const [novoTipo, setNovoTipo] = useState<"vendedor" | "responsavel">("vendedor");
...
{gestao && (
  <SelectMenu value={novoTipo} options={[
    { value: "vendedor", label: "Vendedor" },
    { value: "responsavel", label: "Responsável da empresa (login do dono)" },
  ]} onChange={(v) => setNovoTipo(v as "vendedor" | "responsavel")} />
)}
{novoTipo === "responsavel"
  ? <FormularioDeAcesso pedirNomeEmail onEnviar={criarAcesso} />
  : /* os campos Nome/E-mail/Telefone + "Adicionar vendedor" que já existem (L428-443) */}
```

- [ ] **Step 4:** Remover o bloco "Acessos ao CRM" (L448-475). As regras de quem vê continuam: a lista de responsáveis só aparece para a gestão (como hoje), a equipe para quem já a via.

- [ ] **Step 5:** `npm run type-check && npm run build`.

- [ ] **Step 6: Commit** (perguntar antes) — `feat(parcerias): Equipe e Acessos ao CRM num bloco so no card do parceiro`.

---

### Task 10: Front — dashboard Ativos x Ativados

**Files:**
- Modify: `frontend/src/services/parceriasService.ts` (tipo do painel HS: `situacoes?: Record<string, number>`)
- Modify: `frontend/src/components/dashboard/DashboardParcerias.tsx` (visão HS, antes do bloco "Empresas paradas" ~L697)

- [ ] **Step 1:** Dois cards no padrão dos KPIs do próprio dashboard: **Parceiros ativos** (aceitaram os termos, ainda sem uso) e **Parceiros ativados** (já usaram o canal), lendo `painel.situacoes?.ativo ?? 0` e `painel.situacoes?.ativado ?? 0`.
- [ ] **Step 2:** `npm run type-check && npm run build`.
- [ ] **Step 3: Commit** (perguntar antes) — `feat(parcerias): dashboard mostra parceiros ativos e ativados`.

---

### Task 11: Verificação e release

- [ ] **Step 1:** `python -m pytest tests/unit -k "parcerias or liberacoes or cnpj or notificac" -q -p no:cacheprovider`. Expected: tudo passa.
- [ ] **Step 2:** `npm run type-check && npm run build`.
- [ ] **Step 3: Versão** (próxima livre no CHANGELOG), 3 lugares. CHANGELOG:

```markdown
## [1.11.XX] - dd/mm/aaaa

### Alterado
- **Aquisição de Parceiros — Ativo x Ativado (feedback da Klose):** aceitar os termos agora deixa o parceiro **Ativo**; ele vira **Ativado** sozinho no primeiro uso do canal (oportunidade validada, proposta enviada ou venda confirmada), com a data e o motivo no card. O dashboard mostra ativos e ativados separados.
- **Card do parceiro:** CNPJ num bloco só; um Salvar único, que só aparece quando há alteração, com aviso ao sair sem salvar; Equipe e Acessos ao CRM juntos no bloco Equipe.

### Adicionado
- **Parceiro Perdido:** admin e gerente marcam com motivo (Sem interesse, Não assinou os termos, Sem perfil, Outro) e podem reabrir.
- **Alerta:** parceiro ativo há 30 dias sem nenhuma oportunidade avisa o Responsável H&S (ou os admins), no mesmo interruptor do convite.

### Dados
- Sem migration. No homo, rodar `python scripts/parcerias/ativo_x_ativado.py --dry` e depois sem `--dry` (parceiros "ativado" sem evidência viram "ativo").
```

ChangelogModal (`"feature"`): "Parceiro Ativo (termos) e Ativado (usou o canal) separados.", "Parceiro Perdido com motivo e Reabrir.", "Card do parceiro com um Salvar só e aviso ao sair.", "Equipe e Acessos juntos no card.", "Alerta de parceiro ativo há 30 dias sem oportunidade."

- [ ] **Step 4: Commit de release** (perguntar antes) — `chore(release): v1.11.XX`.
- [ ] **Step 5: Passar ao usuário:** rodar o script no console do homo (`--dry` primeiro); testar aceite de termos (Ativo), validar uma oportunidade (Ativado), Perdido/Reabrir, a faixa de Salvar e o aviso ao sair.
