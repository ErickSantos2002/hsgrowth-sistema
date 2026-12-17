# Playbook (Vendas) — Pacote 3: Tour guiado e links para o Docs.hs — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Usuário novo (vendedor/SDR) faz um tour guiado por uma lista de telas, com faixa de progresso no topo, checklist com [Ir], roteiro de balões em cada tela e links para a Central de Conhecimento no Docs.hs.

**Architecture:** Três colunas novas em `users` (`tour_pendente`, `tour_progresso`, `tour_concluido_em`). A lista de telas por função mora em `app/services/tour/telas.py`; `TourService` marca tela concluída e liga/desliga o tour; os campos (mais `tour_telas`) entram em toda resposta do usuário. No front, `TourProvider` (dentro do `MainLayout`) guarda o estado, começa o roteiro da tela pendente sozinho uma vez por sessão e usa **driver.js 1.14** para escurecer a tela e mostrar os balões; `FaixaTour`, `ChecklistTour` e `MenuAjuda` ("?") leem o mesmo contexto. Os elementos das telas ganham `data-tour="..."`.

**Tech Stack:** FastAPI, SQLAlchemy, Alembic, Pydantic v2, pytest (SQLite em memória); React 19 + TypeScript + Tailwind, lucide-react, axios, **driver.js ^1.14.0** (novo).

**Spec:** `docs/superpowers/specs/2026-12-14-playbook-vendas-design.md` (seção "Pacote 3", 3.1–3.8).

**Depende de:** Pacote 1 (migration `7f8a9b0c1d2e` e o `data-tour="painel-etapa"` do `PainelEtapa`). Mesma branch.

**Convenções do projeto (ler antes):**
- Branch: `feat/playbook-vendas` (já existe, com a spec). Um commit por task, mensagem conventional **sem acentos**, terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` (usar `git commit -F - <<'EOF'`). **Perguntar ao usuário antes de cada commit**, salvo liberação explícita.
- Testes rodam no container local (SQLite em memória, não toca banco):
  `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest <arquivos> -q -p no:cacheprovider`
  Nunca passar o mesmo arquivo duas vezes. Testes com a fixture `client` levam ~55 s cada.
- **Nunca** rodar `alembic upgrade` no container local (aponta para o banco de produção).
- Front: `cd frontend && npm run type-check` (usa o tsconfig raiz).

---

## driver.js — o que foi conferido (14/12/2026)

- Versão atual no npm: **1.14.0** (`npm view driver.js` → `latest: 1.14.0`, modificado em 13/11/2026). Tipos conferidos em `https://unpkg.com/driver.js@1.14.0/dist/driver.js.d.ts`; documentação em Context7 `/nilbuild/driver.js`.
- Uso: `import { driver, type Driver, type DriveStep } from "driver.js"` + `import "driver.js/dist/driver.css"`.
- Config usada: `steps`, `popoverClass`, `showProgress`, `progressText` (`{{current}}`/`{{total}}`), `nextBtnText`, `prevBtnText`, `doneBtnText`, `stagePadding`, `stageRadius`, `overlayClickBehavior: "none"`, `onPopoverRender(popover: PopoverDOM, opts: HookOpts)`, `onDoneClick: DriverHook`, `onDestroyed: DriverHook`.
- `DriverHook = (element, step, { config, state, driver, index, reason? }) => void`. `onDoneClick` substitui o `onNextClick` no último passo.
- `PopoverDOM.footerButtons: HTMLElement` — botão próprio com a classe `driver-popover-footer-btn` (exemplo oficial "Skip tour").
- Métodos: `drive()`, `destroy()`, `isActive()`, `isLastStep()`.
- Passo sem `element` = balão no centro. Elemento ausente: a lib centraliza o balão (ou pula com `skipMissingElement`); **aqui o próprio código tira da lista os passos sem elemento** (regra da spec 3.5, independente de versão).
- Classes para tema: `.driver-popover`, `.driver-popover-title`, `.driver-popover-description`, `.driver-popover-progress-text`, `.driver-popover-footer`, `.driver-popover-next-btn`, `.driver-popover-done-btn`, `.driver-popover-arrow-side-{top|right|bottom|left}`; elemento destacado: `.driver-active-element`. Overlay `z-index: 10000` (acima da sidebar `z-[3000]` e do topo `z-[2000]`).

---

## Mapa de arquivos

| Arquivo | Ação | Responsabilidade |
|---|---|---|
| `backend/app/models/user.py` | alterar | 3 colunas do tour |
| `backend/alembic/versions/2026_12_17_1100-8a9b0c1d2e3f_tour_usuarios.py` | criar | colunas em `users` (aditiva) |
| `backend/app/services/tour/__init__.py` | criar | pacote |
| `backend/app/services/tour/telas.py` | criar | telas por função (fonte única) |
| `backend/app/services/tour_service.py` | criar | concluir tela, marcar/desmarcar, campos da resposta |
| `backend/app/schemas/user.py` | alterar | campos no `UserResponse`, `tour_pendente` na criação, `TourPendenteUpdate` |
| `backend/app/api/v1/endpoints/users.py` | alterar | `_user_response`, criação, `POST /me/tour/{tela}`, `PUT /{id}/tour` |
| `backend/app/services/user_service.py` | alterar | campos na lista de usuários |
| `backend/app/api/v1/endpoints/auth.py` | alterar | campos no `user` do login |
| `backend/tests/unit/test_tour.py` | criar | testes |
| `frontend/package.json`, `frontend/package-lock.json` | alterar | `driver.js` |
| `frontend/src/types/index.ts` | alterar | `TourTela`, campos no `User`, `tour_pendente` na criação |
| `frontend/src/services/userService.ts` | alterar | `concluirTelaDoTour`, `definirTour` |
| `frontend/src/components/users/UserModal.tsx` | alterar | checkbox "Precisa fazer o tour do CRM" |
| `frontend/src/pages/Users.tsx` | alterar | selo "Tour: 3 de 9" / "Tour: concluído em dd/mm" |
| `frontend/src/constants/docs.ts` | criar | `DOCS_URL` |
| `frontend/vite-env.d.ts` | alterar | tipo de `VITE_DOCS_URL` |
| `frontend/dockerfile` | alterar | build arg `VITE_DOCS_URL` |
| `frontend/src/components/tour/telasTour.ts` | criar | chave da tela ↔ endereço |
| `frontend/src/components/tour/roteiros.ts` | criar | textos dos balões |
| `frontend/src/components/tour/tour.css` | criar | tema + destaque tracejado |
| `frontend/src/components/tour/TourContext.tsx` | criar | estado + motor (driver.js) |
| `frontend/src/components/tour/FaixaTour.tsx` | criar | faixa fixa de progresso |
| `frontend/src/components/tour/ChecklistTour.tsx` | criar | "Ver o que falta" com [Ir] |
| `frontend/src/components/tour/MenuAjuda.tsx` | criar | botão "?" do topo |
| `frontend/src/layouts/MainLayout.tsx` | alterar | provider, faixa, "?", item Central de Conhecimento, `data-tour` do menu e da busca |
| `frontend/src/pages/Dashboard.tsx`, `frontend/src/components/dashboard/DashboardSDR.tsx`, `frontend/src/components/dashboard/DashboardVendedor.tsx` | alterar | `data-tour` |
| `frontend/src/pages/KanbanBoard.tsx`, `frontend/src/pages/CardDetails.tsx` | alterar | `data-tour` |
| `frontend/src/pages/Activities.tsx`, `ReunioesPage.tsx`, `CallEvaluationsPage.tsx`, `Clients.tsx`, `Gamification.tsx`, `Transfers.tsx`, `parcerias/ConsultaCnpj.tsx` | alterar | `data-tour` |
| `CHANGELOG.md`, `frontend/src/components/common/ChangelogModal.tsx`, `frontend/src/layouts/MainLayout.tsx` | alterar | release |

---

### Task 1: Colunas do tour, lista de telas e `TourService`

**Files:**
- Modify: `backend/app/models/user.py` (import da linha 5; depois da linha 37, `must_change_password`)
- Create: `backend/alembic/versions/2026_12_17_1100-8a9b0c1d2e3f_tour_usuarios.py`
- Create: `backend/app/services/tour/__init__.py` (vazio)
- Create: `backend/app/services/tour/telas.py`
- Create: `backend/app/services/tour_service.py`
- Test: `backend/tests/unit/test_tour.py`

- [ ] **Step 1: Escrever os testes que falham**

Criar `backend/tests/unit/test_tour.py`:

```python
"""
Playbook no CRM (Vendas) — Pacote 3: tour guiado do CRM.
Telas por função, progresso do usuário e campos nas respostas.
"""
from datetime import datetime

import pytest
from fastapi import HTTPException

from app.services.tour.telas import TELAS_SDR, TELAS_VENDEDOR, telas_do_papel
from app.services.tour_service import TourService, campos_do_tour, pendente_ao_criar


class TestTelas:

    def test_sdr_tem_gamificacao_e_nao_transferencias(self):
        chaves = [t["chave"] for t in telas_do_papel("sdr")]
        assert chaves == TELAS_SDR
        assert "gamificacao" in chaves and "transferencias" not in chaves

    @pytest.mark.parametrize("papel", ["salesperson", "manager", "admin", None])
    def test_demais_funcoes_usam_a_lista_do_vendedor(self, papel):
        chaves = [t["chave"] for t in telas_do_papel(papel)]
        assert chaves == TELAS_VENDEDOR
        assert "transferencias" in chaves and "gamificacao" not in chaves

    def test_toda_tela_tem_titulo(self):
        for tela in telas_do_papel("sdr") + telas_do_papel("salesperson"):
            assert tela["titulo"]

    @pytest.mark.parametrize("papel,escolhido,esperado", [
        ("salesperson", None, True),
        ("sdr", None, True),
        ("manager", None, False),
        ("admin", None, False),
        ("sdr", False, False),
        ("manager", True, True),
    ])
    def test_padrao_ao_criar(self, papel, escolhido, esperado):
        assert pendente_ao_criar(papel, escolhido) is esperado


class TestService:

    def test_concluir_tela_marca_a_data(self, db, test_salesperson_user):
        usuario = test_salesperson_user
        usuario.tour_pendente = True
        db.commit()
        TourService(db).concluir_tela(usuario, "dashboard")
        assert set(usuario.tour_progresso) == {"dashboard"}
        assert datetime.fromisoformat(usuario.tour_progresso["dashboard"]).year >= 2026
        assert usuario.tour_pendente is True
        assert usuario.tour_concluido_em is None

    def test_refazer_nao_muda_a_data(self, db, test_salesperson_user):
        usuario = test_salesperson_user
        usuario.tour_progresso = {"board": "2026-01-01T00:00:00"}
        db.commit()
        TourService(db).concluir_tela(usuario, "board")
        assert usuario.tour_progresso == {"board": "2026-01-01T00:00:00"}

    def test_tela_fora_da_lista_da_422(self, db, test_salesperson_user, test_sdr_user):
        servico = TourService(db)
        for usuario, tela in [
            (test_salesperson_user, "gamificacao"),
            (test_sdr_user, "transferencias"),
            (test_sdr_user, "nao_existe"),
        ]:
            with pytest.raises(HTTPException) as erro:
                servico.concluir_tela(usuario, tela)
            assert erro.value.status_code == 422

    def test_ultima_tela_fecha_o_tour(self, db, test_sdr_user):
        usuario = test_sdr_user
        usuario.tour_pendente = True
        db.commit()
        servico = TourService(db)
        for chave in TELAS_SDR[:-1]:
            servico.concluir_tela(usuario, chave)
        assert usuario.tour_pendente is True
        servico.concluir_tela(usuario, TELAS_SDR[-1])
        assert usuario.tour_pendente is False
        assert usuario.tour_concluido_em is not None
        assert set(usuario.tour_progresso) == set(TELAS_SDR)

    def test_marcar_de_novo_zera_o_progresso(self, db, test_salesperson_user):
        usuario = test_salesperson_user
        usuario.tour_progresso = {"dashboard": "2026-12-20T10:00:00"}
        usuario.tour_concluido_em = datetime(2026, 12, 20, 10, 0)
        db.commit()
        TourService(db).definir_pendente(usuario, True)
        assert usuario.tour_pendente is True
        assert usuario.tour_progresso == {}
        assert usuario.tour_concluido_em is None

    def test_desmarcar_mantem_o_progresso(self, db, test_salesperson_user):
        usuario = test_salesperson_user
        usuario.tour_pendente = True
        usuario.tour_progresso = {"dashboard": "2026-12-20T10:00:00"}
        db.commit()
        TourService(db).definir_pendente(usuario, False)
        assert usuario.tour_pendente is False
        assert usuario.tour_progresso == {"dashboard": "2026-12-20T10:00:00"}

    def test_campos_do_tour(self, test_sdr_user):
        campos = campos_do_tour(test_sdr_user)
        assert campos["tour_pendente"] is False
        assert campos["tour_progresso"] == {}
        assert campos["tour_concluido_em"] is None
        assert [t["chave"] for t in campos["tour_telas"]] == TELAS_SDR
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_tour.py -q -p no:cacheprovider`
Expected: FAIL — `ModuleNotFoundError: No module named 'app.services.tour'`

- [ ] **Step 3: Colunas no model**

Em `backend/app/models/user.py`, linha 5, trocar:

```python
from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime, Text
```

por:

```python
from sqlalchemy import JSON, Column, Integer, String, Boolean, ForeignKey, DateTime, Text
```

Logo depois de `    must_change_password = Column(Boolean, default=False, nullable=False)`:

```python

    # Tour guiado do CRM (Playbook, Pacote 3). Admin/gerente marca no cadastro; cada tela
    # concluída entra em tour_progresso ({"dashboard": "2026-12-20T10:00:00"}); terminar a
    # lista grava tour_concluido_em e desmarca. Telas por função: app/services/tour/telas.py.
    tour_pendente = Column(Boolean, default=False, nullable=False)
    tour_progresso = Column(JSON, default=dict, nullable=False)
    tour_concluido_em = Column(DateTime, nullable=True)
```

- [ ] **Step 4: Migration (aditiva)**

`backend/alembic/versions/2026_12_17_1100-8a9b0c1d2e3f_tour_usuarios.py`:

```python
"""Playbook no CRM: tour guiado do usuário (colunas em users)

Revision ID: 8a9b0c1d2e3f
Revises: 7f8a9b0c1d2e
Create Date: 2026-12-17 11:00:00

Aditiva: três colunas com padrão (ninguém fica marcado). ATENÇÃO no deploy:
o código novo lê estas colunas em toda consulta de usuário (login inclusive),
então a migration roda ANTES de subir a API nova. O código antigo convive com
as colunas novas sem problema.
"""
from alembic import op
import sqlalchemy as sa


revision = '8a9b0c1d2e3f'
down_revision = '7f8a9b0c1d2e'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('users', sa.Column('tour_pendente', sa.Boolean(), nullable=False, server_default=sa.false()))
    op.add_column('users', sa.Column('tour_progresso', sa.JSON(), nullable=False, server_default='{}'))
    op.add_column('users', sa.Column('tour_concluido_em', sa.DateTime(), nullable=True))


def downgrade():
    op.drop_column('users', 'tour_concluido_em')
    op.drop_column('users', 'tour_progresso')
    op.drop_column('users', 'tour_pendente')
```

Antes de salvar, conferir o head:
`grep -l "down_revision = '7f8a9b0c1d2e'" backend/alembic/versions/*.py` deve listar **só** o arquivo novo, e `grep -l "^revision = '7f8a9b0c1d2e'" backend/alembic/versions/*.py` deve listar a migration do Pacote 1. Se o Pacote 2 tiver criado migration depois da `7f8a9b0c1d2e`, trocar `down_revision` (e o `Revises:` do cabeçalho) para o head atual.

- [ ] **Step 5: Lista de telas por função**

`backend/app/services/tour/__init__.py`: arquivo vazio.

`backend/app/services/tour/telas.py`:

```python
"""
Telas do tour guiado do CRM, por função (spec do Playbook, 3.3).

A lista mora só aqui e vai para o front em toda resposta do usuário
(campo tour_telas), para as duas pontas não divergirem. A ordem da lista é a
ordem sugerida do tour (o "Próxima tela" do último balão segue esta ordem).
"""
from typing import Dict, List, Optional

TITULOS: Dict[str, str] = {
    "dashboard": "Dashboard",
    "board": "Board de Vendas",
    "card": "Dentro do card",
    "atividades": "Atividades",
    "reunioes": "Reuniões",
    "ligacoes": "Ligações",
    "clientes_pessoas": "Clientes e Pessoas",
    "consulta_cnpj": "Consulta de CNPJ",
    "gamificacao": "Gamificação",
    "transferencias": "Transferências",
}

_COMUNS = [
    "dashboard", "board", "card", "atividades", "reunioes", "ligacoes", "clientes_pessoas", "consulta_cnpj",
]
TELAS_SDR: List[str] = _COMUNS + ["gamificacao"]
TELAS_VENDEDOR: List[str] = _COMUNS + ["transferencias"]

# Funções que já nascem com o tour marcado no cadastro.
PAPEIS_COM_TOUR_PADRAO = ("salesperson", "sdr")


def chaves_do_papel(papel: Optional[str]) -> List[str]:
    """Role 'sdr' usa a lista do SDR; qualquer outra role usa a do vendedor."""
    return TELAS_SDR if papel == "sdr" else TELAS_VENDEDOR


def telas_do_papel(papel: Optional[str]) -> List[dict]:
    return [{"chave": chave, "titulo": TITULOS[chave]} for chave in chaves_do_papel(papel)]
```

- [ ] **Step 6: Service**

`backend/app/services/tour_service.py`:

```python
"""
Tour guiado do CRM (Playbook, Pacote 3): progresso de cada usuário.

O front marca cada tela ao terminar o roteiro dela; quando todas as telas da
função estão marcadas, o tour fecha (tour_pendente=False, tour_concluido_em).
Refazer uma tela já concluída não muda a data salva.
"""
from datetime import datetime
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.user import User
from app.services.tour.telas import PAPEIS_COM_TOUR_PADRAO, chaves_do_papel, telas_do_papel


def _papel(user: User) -> Optional[str]:
    return user.role.name if user.role else None


def campos_do_tour(user: User) -> dict:
    """Campos do tour que entram em toda resposta do usuário (/users/me, lista, login)."""
    return {
        "tour_pendente": bool(user.tour_pendente),
        "tour_progresso": dict(user.tour_progresso or {}),
        "tour_concluido_em": user.tour_concluido_em,
        "tour_telas": telas_do_papel(_papel(user)),
    }


def pendente_ao_criar(papel: str, escolhido: Optional[bool]) -> bool:
    """Sem escolha explícita, vendedor e SDR nascem com o tour marcado."""
    if escolhido is not None:
        return escolhido
    return papel in PAPEIS_COM_TOUR_PADRAO


class TourService:

    def __init__(self, db: Session):
        self.db = db

    def concluir_tela(self, user: User, tela: str) -> User:
        telas = chaves_do_papel(_papel(user))
        if tela not in telas:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"A tela '{tela}' não faz parte do tour deste usuário.",
            )
        progresso = dict(user.tour_progresso or {})
        progresso.setdefault(tela, datetime.utcnow().replace(microsecond=0).isoformat())
        # Dict novo: o JSON do SQLAlchemy não percebe mudança feita dentro do mesmo dict.
        user.tour_progresso = progresso
        if user.tour_pendente and all(chave in progresso for chave in telas):
            user.tour_pendente = False
            user.tour_concluido_em = datetime.utcnow()
        self.db.commit()
        self.db.refresh(user)
        return user

    def definir_pendente(self, user: User, pendente: bool) -> User:
        """Marcar quem não estava marcado recomeça do zero; desmarcar guarda o progresso."""
        if pendente and not user.tour_pendente:
            user.tour_progresso = {}
            user.tour_concluido_em = None
        user.tour_pendente = pendente
        self.db.commit()
        self.db.refresh(user)
        return user
```

- [ ] **Step 7: Rodar e ver passar**

Run: o mesmo comando do Step 2.
Expected: `19 passed` (12 de telas + 7 de service)

- [ ] **Step 8: Commit** (perguntar antes)

```bash
git add backend/app/models/user.py backend/alembic/versions/2026_12_17_1100-8a9b0c1d2e3f_tour_usuarios.py backend/app/services/tour/__init__.py backend/app/services/tour/telas.py backend/app/services/tour_service.py backend/tests/unit/test_tour.py
git commit -F - <<'EOF'
feat(playbook): colunas do tour no usuario e telas do tour por funcao

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 2: Endpoints do tour e campos nas respostas do usuário

**Files:**
- Modify: `backend/app/schemas/user.py` (import da linha 5; antes de `class UserResponse` linha 77; fim dos campos do `UserResponse` linha 99; `UserCreateComModo` linhas 125–133)
- Modify: `backend/app/api/v1/endpoints/users.py` (imports 12–15; `_user_response` 33–51; `create_user` 595–599; endpoint novo depois de `update_me` ~647; endpoint novo depois de `convite_usuario` ~662)
- Modify: `backend/app/services/user_service.py` (imports linha 13; `list_users` 94–111)
- Modify: `backend/app/api/v1/endpoints/auth.py` (imports ~39; `user_data` 189–201)
- Test: `backend/tests/unit/test_tour.py` (acrescentar)

> Observação: a spec cita 3 lugares que montam a resposta do usuário; há um **quarto**, `UserService.list_users` (`user_service.py:94-111`), que alimenta a tela de Usuários e por isso precisa dos campos para o selo.

- [ ] **Step 1: Escrever o teste que falha**

Acrescentar no fim de `backend/tests/unit/test_tour.py`:

```python
from fastapi.testclient import TestClient


class TestEndpoints:

    def test_fluxo_completo(self, client: TestClient, db, test_roles, admin_headers, manager_headers,
                            salesperson_headers, sdr_headers, test_sdr_user):
        # Criar vendedor sem mandar o campo: nasce com o tour marcado
        r = client.post("/api/v1/users", headers=admin_headers, json={
            "name": "Novo Vendedor", "email": "novo.vendedor@test.com", "modo": "senha",
            "password": "Senha@12345", "role_id": test_roles["salesperson"].id,
        })
        assert r.status_code == 201, r.text
        assert r.json()["tour_pendente"] is True
        assert [t["chave"] for t in r.json()["tour_telas"]] == TELAS_VENDEDOR

        # Criar gerente sem mandar o campo: sem tour
        r = client.post("/api/v1/users", headers=admin_headers, json={
            "name": "Novo Gerente", "email": "novo.gerente@test.com", "modo": "senha",
            "password": "Senha@12345", "role_id": test_roles["manager"].id,
        })
        assert r.status_code == 201, r.text
        assert r.json()["tour_pendente"] is False

        # Lista de usuários traz os campos (selo da tela de Usuários)
        r = client.get("/api/v1/users", headers=admin_headers, params={"page_size": 100})
        por_email = {u["email"]: u for u in r.json()["users"]}
        assert por_email["novo.vendedor@test.com"]["tour_pendente"] is True
        assert len(por_email["novo.vendedor@test.com"]["tour_telas"]) == len(TELAS_VENDEDOR)

        # Login devolve os campos
        r = client.post("/api/v1/auth/login", json={"email": "novo.vendedor@test.com", "password": "Senha@12345"})
        assert r.status_code == 200, r.text
        assert r.json()["user"]["tour_pendente"] is True
        assert len(r.json()["user"]["tour_telas"]) == len(TELAS_VENDEDOR)

        # SDR conclui uma tela; tela que não é da lista dele → 422
        test_sdr_user.tour_pendente = True
        db.commit()
        r = client.post("/api/v1/users/me/tour/gamificacao", headers=sdr_headers)
        assert r.status_code == 200, r.text
        assert list(r.json()["tour_progresso"]) == ["gamificacao"]
        assert client.post("/api/v1/users/me/tour/transferencias", headers=sdr_headers).status_code == 422
        me = client.get("/api/v1/users/me", headers=sdr_headers).json()
        assert me["tour_pendente"] is True and list(me["tour_progresso"]) == ["gamificacao"]

        # Marcar/desmarcar: vendedor não pode; gerente e admin podem; marcar de novo zera
        alvo = test_sdr_user.id
        assert client.put(f"/api/v1/users/{alvo}/tour", json={"pendente": False},
                          headers=salesperson_headers).status_code == 403
        r = client.put(f"/api/v1/users/{alvo}/tour", json={"pendente": False}, headers=manager_headers)
        assert r.status_code == 200 and r.json()["tour_pendente"] is False
        r = client.put(f"/api/v1/users/{alvo}/tour", json={"pendente": True}, headers=admin_headers)
        assert r.status_code == 200
        assert r.json()["tour_pendente"] is True and r.json()["tour_progresso"] == {}
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_tour.py -q -p no:cacheprovider -k TestEndpoints`
Expected: FAIL — `KeyError: 'tour_pendente'` na primeira resposta.

- [ ] **Step 3: Schemas**

Em `backend/app/schemas/user.py`, linha 5, trocar `from typing import Literal, Optional` por:

```python
from typing import Dict, List, Literal, Optional
```

Logo antes de `class UserResponse(UserBase):`:

```python
class TourTela(BaseModel):
    """Uma tela do tour do CRM (lista por função em app/services/tour/telas.py)."""
    chave: str
    titulo: str


```

No `UserResponse`, logo depois de `    convite_expira_em: Optional[datetime] = Field(None, description="Validade do último convite (só com convite pendente/expirado)")`:

```python
    # Tour guiado do CRM (Playbook, Pacote 3)
    tour_pendente: bool = Field(False, description="Precisa fazer o tour do CRM")
    tour_progresso: Dict[str, str] = Field(default_factory=dict, description="{tela: data ISO em que foi concluída}")
    tour_concluido_em: Optional[datetime] = Field(None, description="Quando terminou todas as telas do tour")
    tour_telas: List[TourTela] = Field(default_factory=list, description="Telas do tour desta função, na ordem")
```

No `UserCreateComModo`, depois de `    password: Optional[str] = Field(None, min_length=8, max_length=128)`:

```python
    tour_pendente: Optional[bool] = Field(
        None, description="Precisa fazer o tour do CRM. Vazio: marcado para vendedor e SDR"
    )
```

Logo depois da classe `UsuarioCriadoResponse`:

```python


class TourPendenteUpdate(BaseModel):
    """Admin/gerente marca ou desmarca o tour do CRM de um usuário."""
    pendente: bool
```

- [ ] **Step 4: Respostas e endpoints em `users.py`**

1. Imports (linhas 12–15), trocar:

```python
from app.schemas.user import (
    UserCreate, UserUpdate, UserResponse, UserListResponse, ChangePasswordRequest,
    UserCreateComModo, UsuarioCriadoResponse, UserMeUpdate,
)
```

por:

```python
from app.schemas.user import (
    UserCreate, UserUpdate, UserResponse, UserListResponse, ChangePasswordRequest,
    UserCreateComModo, UsuarioCriadoResponse, UserMeUpdate, TourPendenteUpdate,
)
from app.services.tour_service import TourService, campos_do_tour, pendente_ao_criar
```

2. Em `_user_response`, trocar:

```python
        must_change_password=bool(user.must_change_password),
        partner_id=getattr(user, "partner_id", None),
    )
```

por:

```python
        must_change_password=bool(user.must_change_password),
        partner_id=getattr(user, "partner_id", None),
        **campos_do_tour(user),
    )
```

3. Em `create_user`, trocar:

```python
        extras={"username": user_data.username, "phone": user_data.phone},
```

por:

```python
        extras={
            "username": user_data.username,
            "phone": user_data.phone,
            "tour_pendente": pendente_ao_criar(papel.name, user_data.tour_pendente),
        },
```

4. Logo depois da função `update_me` (que termina em `    return _resposta_do_proprio_usuario(db, current_user)` e vem antes de `@router.post("/{user_id}/convite"`):

```python


@router.post("/me/tour/{tela}", response_model=UserResponse, summary="Concluir uma tela do tour do CRM")
async def concluir_tela_do_tour(
    tela: str,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
) -> Any:
    """Marca a tela como concluída. Tela fora da lista da função → 422. A última fecha o tour."""
    TourService(db).concluir_tela(current_user, tela)
    return _resposta_do_proprio_usuario(db, current_user)
```

5. Logo depois da função `convite_usuario` (que termina em `link=r.link, email_enviado=r.email_enviado)` e vem antes de `@router.put("/{user_id}", response_model=UserResponse, summary="Atualizar usuário")`):

```python


@router.put("/{user_id}/tour", response_model=UserResponse, summary="Marcar ou desmarcar o tour do CRM")
async def definir_tour_do_usuario(
    request: Request,
    user_id: int,
    dados: TourPendenteUpdate,
    current_user: User = Depends(require_manager_or_admin()),
    db: Session = Depends(get_db)
) -> Any:
    """Admin ou gerente. Marcar de novo quem não estava marcado zera o progresso."""
    alvo = UserService(db).get_user_by_id(user_id)
    antes = bool(alvo.tour_pendente)
    TourService(db).definir_pendente(alvo, dados.pendente)
    db.add(AuditLog(
        user_id=current_user.id,
        action="UPDATE",
        entity_type="User",
        entity_id=alvo.id,
        description=f"Tour do CRM {'marcado' if dados.pendente else 'desmarcado'}: {alvo.name}",
        data_before={"tour_pendente": antes},
        data_after={"tour_pendente": dados.pendente},
        ip_address=request.client.host if request.client else "unknown",
        user_agent=request.headers.get("user-agent", "unknown"),
    ))
    db.commit()
    return _user_response(alvo)
```

- [ ] **Step 5: Lista de usuários (`user_service.py`)**

Depois de `from app.services import tokens_de_acesso` (linha 13):

```python
from app.services.tour_service import campos_do_tour
```

Em `list_users`, trocar:

```python
                role=user.role.name if user.role else None,
                role_name=user.role.display_name if user.role else None
            )
            for user in users
        ]
```

por:

```python
                role=user.role.name if user.role else None,
                role_name=user.role.display_name if user.role else None,
                **campos_do_tour(user),
            )
            for user in users
        ]
```

- [ ] **Step 6: Login (`auth.py`)**

Depois de `from app.services import tokens_de_acesso as tokens` (linha 39):

```python
from app.services.tour_service import campos_do_tour
```

Trocar:

```python
    # Prepara dados do usuário para resposta
    user_data = {
```

por:

```python
    # Tour do CRM: mesmos campos de /users/me (data em texto, como o created_at)
    tour = campos_do_tour(user)
    if tour["tour_concluido_em"]:
        tour["tour_concluido_em"] = tour["tour_concluido_em"].isoformat()

    # Prepara dados do usuário para resposta
    user_data = {
```

E, no mesmo dict, trocar:

```python
        "created_at": user.created_at.isoformat() if user.created_at else None,
    }
```

por:

```python
        "created_at": user.created_at.isoformat() if user.created_at else None,
        **tour,
    }
```

- [ ] **Step 7: Rodar e ver passar**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_tour.py -q -p no:cacheprovider`
Expected: `20 passed`

- [ ] **Step 8: Suítes vizinhas (criação, login, /me)**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_users.py tests/unit/test_auth.py tests/unit/test_acessos_senha.py -q -p no:cacheprovider -k "create_user_success or login_success or obriga_trocar"`
Expected: `3 passed` (~3 min).

- [ ] **Step 9: Commit** (perguntar antes)

```bash
git add backend/app/schemas/user.py backend/app/api/v1/endpoints/users.py backend/app/services/user_service.py backend/app/api/v1/endpoints/auth.py backend/tests/unit/test_tour.py
git commit -F - <<'EOF'
feat(playbook): endpoints do tour e campos do tour nas respostas do usuario

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 3: Marcador no cadastro (UserModal) e selo na lista de usuários

**Files:**
- Modify: `frontend/src/types/index.ts` (antes de `export interface User` linha 3; dentro do `User`; `CreateUserRequest` ~792)
- Modify: `frontend/src/services/userService.ts` (antes de `adminResetPassword`)
- Modify: `frontend/src/components/users/UserModal.tsx`
- Modify: `frontend/src/pages/Users.tsx`

- [ ] **Step 1: Tipos**

Em `frontend/src/types/index.ts`, logo antes de `export interface User {`:

```ts
/** Uma tela do tour do CRM. A lista por função vem do backend (app/services/tour/telas.py). */
export interface TourTela {
  chave: string;
  titulo: string;
}

```

Dentro de `User`, logo depois de `  termos_pendentes?: boolean;`:

```ts
  /** Tour guiado do CRM (Playbook, Pacote 3) */
  tour_pendente?: boolean;
  /** {tela: data ISO em que foi concluída} */
  tour_progresso?: Record<string, string>;
  tour_concluido_em?: string | null;
  tour_telas?: TourTela[];
```

Em `CreateUserRequest`, depois de `  is_active?: boolean;`:

```ts
  /** Vazio: o backend marca vendedor e SDR */
  tour_pendente?: boolean;
```

- [ ] **Step 2: Cliente da API**

Em `frontend/src/services/userService.ts`, logo antes do comentário `  /**\n   * [ADMIN ONLY] Reseta a senha de um usuário`:

```ts
  /**
   * Tour do CRM: marca a tela como concluída para o usuário logado.
   * Devolve o usuário atualizado (mesmo formato de /users/me).
   */
  async concluirTelaDoTour(tela: string): Promise<User> {
    const response = await api.post<User>(`/api/v1/users/me/tour/${tela}`);
    return response.data;
  }

  /**
   * [ADMIN/GERENTE] Marca ou desmarca o tour do CRM de um usuário.
   * Marcar de novo quem não estava marcado zera o progresso.
   */
  async definirTour(id: number, pendente: boolean): Promise<User> {
    const response = await api.put<User>(`/api/v1/users/${id}/tour`, { pendente });
    return response.data;
  }

```

- [ ] **Step 3: Checkbox no UserModal**

Em `frontend/src/components/users/UserModal.tsx`:

1. Depois de `  const [isActive, setIsActive] = useState(true);`:

```tsx
  // Tour do CRM: na criação segue a função (vendedor e SDR marcados) até a pessoa mexer no campo.
  const [tourPendente, setTourPendente] = useState(true);
  const [tourMexido, setTourMexido] = useState(false);
```

2. No `useEffect` de edição, trocar:

```tsx
      setRoleId(user.role_id);
      setIsActive(user.is_active);
    } else {
```

por:

```tsx
      setRoleId(user.role_id);
      setIsActive(user.is_active);
      setTourPendente(!!user.tour_pendente);
      setTourMexido(true);
    } else {
```

3. Logo depois desse `useEffect` (que termina em `  }, [user, isEditing]);`):

```tsx

  // Novo usuário: Vendedor (3) e SDR (4) já vêm com o tour marcado.
  useEffect(() => {
    if (!isEditing && !tourMexido) setTourPendente(roleId === 3 || roleId === 4);
  }, [roleId, isEditing, tourMexido]);
```

4. Em `resetForm`, trocar:

```tsx
    setRoleId(3);
    setIsActive(true);
    setAvatarFile(null);
```

por:

```tsx
    setRoleId(3);
    setIsActive(true);
    setTourPendente(true);
    setTourMexido(false);
    setAvatarFile(null);
```

5. Em `handleSubmit`, trocar:

```tsx
        await userService.update(user.id, data);
        showSuccess("Usuário atualizado com sucesso!");
```

por:

```tsx
        await userService.update(user.id, data);
        // Admin e gerente marcam/desmarcam por endpoint próprio (o PUT do usuário é só do admin).
        if (tourPendente !== !!user.tour_pendente) {
          await userService.definirTour(user.id, tourPendente);
        }
        showSuccess("Usuário atualizado com sucesso!");
```

6. No `CreateUserRequest` do `else` final, trocar:

```tsx
          role_id: roleId,
          is_active: isActive,
        };

        const criado = await userService.create(data);
```

por:

```tsx
          role_id: roleId,
          is_active: isActive,
          tour_pendente: tourPendente,
        };

        const criado = await userService.create(data);
```

7. No JSX, trocar:

```tsx
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Usuários inativos não podem fazer login
                </p>
              </FormField>
            )}
```

por:

```tsx
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Usuários inativos não podem fazer login
                </p>
              </FormField>
            )}

            {!criandoExterno && (
              <FormField label="Tour do CRM">
                <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 transition-colors hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700">
                  <input
                    type="checkbox"
                    checked={tourPendente}
                    onChange={(e) => { setTourPendente(e.target.checked); setTourMexido(true); }}
                    className="h-4 w-4 rounded border-gray-300 bg-white text-emerald-600 focus:ring-emerald-500 dark:border-slate-600 dark:bg-slate-700"
                    disabled={saving}
                  />
                  <span className="text-slate-900 dark:text-white">Precisa fazer o tour do CRM</span>
                </label>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {isEditing && user?.tour_concluido_em && !user?.tour_pendente
                    ? `Concluiu o tour em ${new Date(user.tour_concluido_em).toLocaleDateString("pt-BR")}. Marcar de novo recomeça do zero.`
                    : "Mostra a faixa do tour no topo até a pessoa passar por todas as telas."}
                </p>
              </FormField>
            )}
```

- [ ] **Step 4: Selo na lista de usuários**

Em `frontend/src/pages/Users.tsx`:

1. Linha 2, acrescentar `GraduationCap` ao import do lucide:

```tsx
import { Plus, Edit, Trash2, RefreshCw, Shield, UserCircle, Clock, Key, ChevronDown, Users as UsersIcon, Wrench, GraduationCap } from "lucide-react";
```

2. Logo depois da função `formatDateTime` (que termina em `    return new Date(date).toLocaleString("pt-BR");\n  };`):

```tsx

  // Selo do tour do CRM: "Tour: 3 de 9" (marcado) ou "Tour: concluído em dd/mm"
  const seloDoTour = (u: User): string | null => {
    if (u.tour_pendente) {
      const telas = u.tour_telas ?? [];
      const feitas = telas.filter((t) => u.tour_progresso?.[t.chave]).length;
      return `Tour: ${feitas} de ${telas.length}`;
    }
    if (u.tour_concluido_em) {
      const dia = new Date(u.tour_concluido_em).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
      return `Tour: concluído em ${dia}`;
    }
    return null;
  };
```

3. Na coluna Status, trocar:

```tsx
                          <AcoesDoConvite url={`/api/v1/users/${user.id}/convite`} status={user.status_acesso} onFeito={loadUsers} />
                        </div>
                      )}
                    </td>
```

por:

```tsx
                          <AcoesDoConvite url={`/api/v1/users/${user.id}/convite`} status={user.status_acesso} onFeito={loadUsers} />
                        </div>
                      )}
                      {seloDoTour(user) && (
                        <div className="mt-1">
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/15 px-2 py-0.5 text-xs font-medium text-slate-900 dark:text-blue-300">
                            <GraduationCap size={12} />
                            {seloDoTour(user)}
                          </span>
                        </div>
                      )}
                    </td>
```

- [ ] **Step 5: Type-check**

Run: `cd frontend && npm run type-check`
Expected: sem erros.

- [ ] **Step 6: Commit** (perguntar antes)

```bash
git add frontend/src/types/index.ts frontend/src/services/userService.ts frontend/src/components/users/UserModal.tsx frontend/src/pages/Users.tsx
git commit -F - <<'EOF'
feat(playbook): marcador do tour no cadastro e selo na lista de usuarios

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 4: Motor do tour (driver.js), faixa, checklist, "?" e Central de Conhecimento

**Files:**
- Modify: `frontend/package.json`, `frontend/package-lock.json` (via npm)
- Create: `frontend/src/constants/docs.ts`
- Modify: `frontend/vite-env.d.ts`
- Modify: `frontend/dockerfile` (linhas 6 e 34)
- Create: `frontend/src/components/tour/telasTour.ts`
- Create: `frontend/src/components/tour/roteiros.ts`
- Create: `frontend/src/components/tour/tour.css`
- Create: `frontend/src/components/tour/ChecklistTour.tsx`
- Create: `frontend/src/components/tour/TourContext.tsx`
- Create: `frontend/src/components/tour/FaixaTour.tsx`
- Create: `frontend/src/components/tour/MenuAjuda.tsx`
- Modify: `frontend/src/layouts/MainLayout.tsx`

- [ ] **Step 1: Instalar o driver.js** (o implementador roda)

Run: `cd frontend && npm install driver.js@^1.14.0`
(Se o npm reclamar de peer deps de outros pacotes, repetir com `--legacy-peer-deps`, o mesmo flag do `dockerfile`.)
Expected: `grep '"driver.js"' package.json` → `"driver.js": "^1.14.0",`

- [ ] **Step 2: URL do Docs.hs**

`frontend/src/constants/docs.ts`:

```ts
/**
 * Central de Conhecimento (Docs.hs): link direto para a página do playbook.
 * Vem de VITE_DOCS_URL no build. Vazio = o item do menu e o link do "?" não aparecem.
 */
export const DOCS_URL: string = (import.meta.env.VITE_DOCS_URL ?? "").trim();
```

`frontend/vite-env.d.ts` (arquivo inteiro):

```ts
/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Link da página do playbook no Docs.hs (Central de Conhecimento). Vazio esconde os links. */
  readonly VITE_DOCS_URL?: string;
}
```

Em `frontend/dockerfile`, trocar:

```dockerfile
ARG VITE_ENVIRONMENT=production
```

por:

```dockerfile
ARG VITE_ENVIRONMENT=production
# Link da Central de Conhecimento (Docs.hs). Vazio: os links não aparecem.
ARG VITE_DOCS_URL=
```

e trocar:

```dockerfile
    echo "VITE_ENVIRONMENT=${VITE_ENVIRONMENT}" >> .env.production
```

por:

```dockerfile
    echo "VITE_ENVIRONMENT=${VITE_ENVIRONMENT}" >> .env.production && \
    echo "VITE_DOCS_URL=${VITE_DOCS_URL}" >> .env.production
```

(Não há `.env.example` no front; o `frontend/.env` local não é versionado — quem quiser testar os links localmente acrescenta `VITE_DOCS_URL=https://docshs.healthsafetytech.com/playbook` nele, sem commitar.)

- [ ] **Step 3: Telas ↔ endereços**

`frontend/src/components/tour/telasTour.ts`:

```ts
/**
 * Telas do tour do CRM no front: qual tela é cada endereço e para onde o [Ir] leva.
 * A LISTA de telas de cada função vem do backend (tour_telas); aqui só o mapa de rotas.
 */
export type ChaveTela =
  | "dashboard"
  | "board"
  | "card"
  | "atividades"
  | "reunioes"
  | "ligacoes"
  | "clientes_pessoas"
  | "consulta_cnpj"
  | "gamificacao"
  | "transferencias";

export interface TelaTour {
  chave: ChaveTela;
  titulo: string;
}

const CAMINHOS_FIXOS: Record<string, ChaveTela> = {
  "/": "dashboard",
  "/dashboard": "dashboard",
  "/activities": "atividades",
  "/reunioes": "reunioes",
  "/ligacoes": "ligacoes",
  "/clients": "clientes_pessoas",
  "/parcerias/consulta-cnpj": "consulta_cnpj",
  "/gamification": "gamificacao",
  "/transfers": "transferencias",
};

const CHAVES: ChaveTela[] = [
  "dashboard", "board", "card", "atividades", "reunioes", "ligacoes",
  "clientes_pessoas", "consulta_cnpj", "gamificacao", "transferencias",
];

/** A chave que veio do backend é uma tela que o front conhece? */
export function ehChaveTela(valor: string): valor is ChaveTela {
  return (CHAVES as string[]).includes(valor);
}

/** Em que tela do tour o usuário está, pelo endereço. null = tela sem roteiro. */
export function telaDoCaminho(caminho: string): ChaveTela | null {
  const limpo = caminho.replace(/\/+$/, "") || "/";
  if (/^\/boards\/\d+$/.test(limpo)) return "board";
  if (/^\/cards\/\d+$/.test(limpo)) return "card";
  return CAMINHOS_FIXOS[limpo] ?? null;
}

/**
 * Para onde o [Ir] leva. Board e card: o board de Vendas da função — SDR trabalha
 * na Prospecção (6), os demais na Aquisição (7). O roteiro do card precisa de um
 * card aberto, então o [Ir] do card também leva ao board.
 */
export function caminhoDaTela(chave: ChaveTela, role?: string): string {
  const board = role === "sdr" ? "/boards/6" : "/boards/7";
  const caminhos: Record<ChaveTela, string> = {
    dashboard: "/",
    board,
    card: board,
    atividades: "/activities",
    reunioes: "/reunioes",
    ligacoes: "/ligacoes",
    clientes_pessoas: "/clients",
    consulta_cnpj: "/parcerias/consulta-cnpj",
    gamificacao: "/gamification",
    transferencias: "/transfers",
  };
  return caminhos[chave];
}
```

- [ ] **Step 4: Roteiros (textos dos balões)**

`frontend/src/components/tour/roteiros.ts`:

```ts
import type { ChaveTela } from "./telasTour";

export interface PassoRoteiro {
  /** Elemento destacado. Sem seletor, o balão fica no centro da tela. */
  seletor?: string;
  titulo: string;
  texto: string;
  /** Lado do balão (o driver.js troca de lado quando não cabe). */
  lado?: "top" | "right" | "bottom" | "left";
}

const alvo = (nome: string) => `[data-tour="${nome}"]`;

/**
 * Roteiros do tour do CRM (spec do Playbook, 3.5). Textos só no código nesta versão.
 * O último balão ("Pronto! Próxima tela: …") é montado pelo TourContext.
 * Passo cujo elemento não está na tela (board vazio, card sem painel, perfil sem o botão) é pulado.
 */
export const ROTEIROS: Record<ChaveTela, PassoRoteiro[]> = {
  dashboard: [
    { seletor: alvo("dash-filtros"), titulo: "Período e filtros", texto: "Escolha o período (hoje, semana, mês…). Todos os números da tela seguem este filtro." },
    { seletor: alvo("dash-numeros"), titulo: "Visão geral", texto: "Os seus números principais no período: leads, contatos, reuniões e negócios." },
    { seletor: alvo("dash-ritmo"), titulo: "Ritmo do dia a dia", texto: "Os gráficos mostram a entrada de leads, as atividades e o andamento do funil." },
    { seletor: alvo("dash-conversao"), titulo: "Conversão", texto: "Quanto do funil passa de uma etapa para a próxima. Taxa caindo é sinal para olhar aquela etapa." },
    { seletor: alvo("dash-riscos"), titulo: "Acompanhe aqui", texto: "Cards vencidos, leads sem contato e cards parados. Comece o dia por aqui." },
  ],
  board: [
    { seletor: alvo("board-titulo"), titulo: "Board de Vendas", texto: "Prospecção: do lead novo à reunião agendada. Aquisição: da reunião ao ganho." },
    { seletor: alvo("board-colunas"), titulo: "Etapas", texto: "Cada coluna é uma etapa. O card avança pela trilha de etapas dentro dele, não arrastando." },
    { seletor: "[data-kanban-card]", titulo: "Card", texto: "Os selos Parado 3d+, Parado 7d+ e Atrasada avisam que o negócio esfriou. O ícone no canto mostra atividade para hoje (verde), atrasada (vermelho) ou futura (roxo)." },
    { seletor: alvo("board-acoes"), titulo: "Busca e filtros", texto: "Busque por título, cliente, CNPJ ou contato e filtre por responsável, canal, etiqueta e datas." },
    { seletor: alvo("busca-global"), titulo: "Busca rápida", texto: "Ctrl+K abre a busca geral de qualquer tela do CRM." },
  ],
  card: [
    { seletor: alvo("card-trilha"), titulo: "Trilha de etapas", texto: "Você está aqui. Para avançar o negócio, clique na próxima etapa da trilha." },
    { seletor: alvo("painel-etapa"), titulo: "Painel da etapa", texto: "O que fazer agora e o que falta para avançar. Clique em Ver mais para o roteiro completo." },
    { seletor: alvo("card-contato"), titulo: "Informação de contato", texto: "Marque o Responsável: é ele quem recebe os e-mails e os convites de reunião." },
    { seletor: alvo("card-abas"), titulo: "Atividade e Anotações", texto: "Registre toda tentativa de contato como atividade e o resumo de cada conversa em Anotações." },
    { seletor: alvo("card-cadencia"), titulo: "Cadência", texto: "Inicie a cadência do canal (Inbound ou Outbound): o CRM cria as tarefas de cada passo." },
    { seletor: alvo("card-perdido"), titulo: "Ganho e Perdido", texto: "Fechou? Use Ganho (na Aquisição). Não vai andar? Use Perdido, com o motivo." },
  ],
  atividades: [
    { seletor: alvo("atividades-filtros"), titulo: "Filtros", texto: "Comece o dia por Atrasadas e Hoje. Dá para filtrar também por tipo e prioridade." },
    { seletor: alvo("atividades-lista"), titulo: "Suas atividades", texto: "Cada linha é uma tarefa de um card: ligação, e-mail, WhatsApp, reunião. Clique para abrir o card." },
    { seletor: alvo("atividades-iniciar"), titulo: "Iniciar Atividades", texto: "Abre uma atividade por vez, em tela cheia, para concluir, reagendar ou registrar o resultado sem perder o ritmo." },
  ],
  reunioes: [
    { seletor: alvo("reunioes-filtros"), titulo: "Filtros", texto: "Filtre por período, tipo de reunião, estado e canal." },
    { seletor: alvo("reunioes-indicadores"), titulo: "Resumo", texto: "Os números das reuniões do período." },
    { seletor: alvo("reunioes-lista"), titulo: "Lista de reuniões", texto: "Clique numa reunião para abrir o card. A coluna Estado mostra a nota quando a reunião já foi avaliada." },
    { titulo: "Sala de vídeo e avaliação", texto: "Você entra na sala pela aba Reuniões do card, no horário marcado. Depois da reunião, o CRM avalia a conversa e a nota aparece aqui e no card." },
  ],
  ligacoes: [
    { seletor: alvo("ligacoes-filtros"), titulo: "Filtros", texto: "Filtre as ligações avaliadas por classificação e período." },
    { seletor: alvo("ligacoes-numeros"), titulo: "Números", texto: "Total de ligações avaliadas, nota média e quantas foram boas ou fracas." },
    { seletor: alvo("ligacoes-lista"), titulo: "Avaliação de cada ligação", texto: "O agente de IA avalia as ligações gravadas. Abra uma para ver a nota por bloco, o que melhorar e a transcrição." },
  ],
  clientes_pessoas: [
    { seletor: alvo("clientes-busca"), titulo: "Busca de clientes", texto: "Antes de cadastrar, busque por nome, CNPJ, e-mail ou telefone. Assim a empresa não fica duplicada." },
    { seletor: alvo("clientes-ver"), titulo: "Ficha do cliente", texto: "O olho abre a ficha da empresa com os dados do cadastro." },
    { seletor: alvo("menu:/persons"), titulo: "Pessoas", texto: "Os contatos ficam em Pessoas. A mesma pessoa pode estar em vários negócios.", lado: "right" },
  ],
  consulta_cnpj: [
    { seletor: alvo("cnpj-campo"), titulo: "Consulte o CNPJ", texto: "Antes de trabalhar uma empresa, consulte o CNPJ. Verde: livre. Amarelo: outra unidade, vai para análise. Vermelho: em negociação, compra recente ou perdida há pouco." },
    { seletor: alvo("cnpj-liberacoes"), titulo: "Liberações", texto: "CNPJ travado? Peça a liberação pelo card (ao vincular a empresa ou reabrir o negócio). Os seus pedidos e a resposta do gestor ficam nesta aba." },
  ],
  gamificacao: [
    { seletor: alvo("gamificacao-pontos"), titulo: "Sua pontuação", texto: "Atividades e avanços no funil valem pontos. Aqui estão os seus pontos em Prospecção e Aquisição." },
    { seletor: alvo("gamificacao-ranking"), titulo: "Ranking", texto: "Veja a sua posição no time, por período." },
    { seletor: alvo("gamificacao-badges"), titulo: "Badges", texto: "Conquistas que você ganha ao bater marcas. Veja quais ainda faltam." },
  ],
  transferencias: [
    { seletor: alvo("transferencias-nova"), titulo: "Pedir transferência", texto: "Para passar um card para outra pessoa, peça aqui: escolha o card e para quem vai." },
    { seletor: alvo("transferencias-abas"), titulo: "Acompanhe a aprovação", texto: "Em Pendentes ficam os pedidos esperando o gestor; em Finalizadas, os aprovados e os recusados." },
    { seletor: alvo("transferencias-numeros"), titulo: "Resumo", texto: "Quantas transferências estão pendentes e quantas foram concluídas." },
  ],
};
```

- [ ] **Step 5: Tema e destaque tracejado**

`frontend/src/components/tour/tour.css`:

```css
/* Tour do CRM (driver.js 1.14) — tema dos balões e destaque com borda tracejada (spec 3.1). */

.driver-popover.tour-hs {
  --driver-popover-font-family: inherit;
  max-width: 340px;
  border-radius: 12px;
}

.driver-popover.tour-hs .driver-popover-title {
  font-size: 16px;
  font-weight: 600;
}

.driver-popover.tour-hs .driver-popover-description {
  font-size: 14px;
  line-height: 1.45;
}

.driver-popover.tour-hs .driver-popover-footer button {
  border-radius: 8px;
  font-size: 13px;
  padding: 4px 10px;
  text-shadow: none;
}

.driver-popover.tour-hs .driver-popover-next-btn,
.driver-popover.tour-hs .driver-popover-done-btn,
.driver-popover.tour-hs .tour-hs-ir {
  background-color: #2563eb;
  border-color: #2563eb;
  color: #fff;
}

.driver-popover.tour-hs .tour-hs-pular {
  color: #64748b;
}

/* Modo escuro (classe "dark" no <html>, ThemeContext) */
html.dark .driver-popover.tour-hs {
  background-color: #1e293b;
  color: #e2e8f0;
}

html.dark .driver-popover.tour-hs .driver-popover-title,
html.dark .driver-popover.tour-hs .driver-popover-description,
html.dark .driver-popover.tour-hs .driver-popover-progress-text {
  color: #e2e8f0;
}

html.dark .driver-popover.tour-hs .driver-popover-prev-btn,
html.dark .driver-popover.tour-hs .tour-hs-pular {
  background-color: #334155;
  border-color: #475569;
  color: #e2e8f0;
}

html.dark .driver-popover.tour-hs .driver-popover-arrow-side-left { border-left-color: #1e293b; }
html.dark .driver-popover.tour-hs .driver-popover-arrow-side-right { border-right-color: #1e293b; }
html.dark .driver-popover.tour-hs .driver-popover-arrow-side-top { border-top-color: #1e293b; }
html.dark .driver-popover.tour-hs .driver-popover-arrow-side-bottom { border-bottom-color: #1e293b; }

/* Destaque: borda tracejada no elemento explicado */
.driver-active-element {
  outline: 2px dashed #3b82f6 !important;
  outline-offset: 2px;
  border-radius: 6px;
}
```

- [ ] **Step 6: Checklist ("Ver o que falta")**

`frontend/src/components/tour/ChecklistTour.tsx`:

```tsx
import { ArrowRight, CheckCircle2, Circle } from "lucide-react";
import BaseModal from "../common/BaseModal";
import type { ChaveTela, TelaTour } from "./telasTour";

interface ChecklistTourProps {
  isOpen: boolean;
  onClose: () => void;
  telas: TelaTour[];
  progresso: Record<string, string>;
  onIr: (chave: ChaveTela) => void;
}

/** Lista das telas do tour com ✅/⬜; as pendentes têm [Ir]. */
export default function ChecklistTour({ isOpen, onClose, telas, progresso, onIr }: ChecklistTourProps) {
  const feitas = telas.filter((t) => progresso[t.chave]).length;
  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Tour do CRM"
      subtitle={`${feitas} de ${telas.length} telas concluídas`}
      size="md"
      closeOnOverlayClick
    >
      <ul className="divide-y divide-gray-200 dark:divide-slate-700/50">
        {telas.map((tela) => {
          const concluidaEm = progresso[tela.chave];
          return (
            <li key={tela.chave} className="flex items-center gap-3 py-3">
              {concluidaEm ? (
                <CheckCircle2 size={18} className="flex-shrink-0 text-emerald-500" />
              ) : (
                <Circle size={18} className="flex-shrink-0 text-slate-400" />
              )}
              <span
                className={`flex-1 text-sm ${
                  concluidaEm ? "text-slate-500 dark:text-slate-400" : "font-medium text-slate-900 dark:text-white"
                }`}
              >
                {tela.titulo}
              </span>
              {concluidaEm ? (
                <span className="text-xs text-slate-400">{new Date(concluidaEm).toLocaleDateString("pt-BR")}</span>
              ) : (
                <button
                  type="button"
                  onClick={() => onIr(tela.chave)}
                  className="flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-blue-700"
                >
                  Ir <ArrowRight size={12} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </BaseModal>
  );
}
```

- [ ] **Step 7: Contexto e motor**

`frontend/src/components/tour/TourContext.tsx`:

```tsx
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { driver, type Driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";
import "./tour.css";
import { useAuth } from "../../hooks/useAuth";
import userService from "../../services/userService";
import { showInfo } from "../../utils/toast";
import ChecklistTour from "./ChecklistTour";
import { ROTEIROS } from "./roteiros";
import { caminhoDaTela, ehChaveTela, telaDoCaminho, type ChaveTela, type TelaTour } from "./telasTour";

interface TourContextValue {
  /** Telas do tour do usuário, na ordem (vêm do backend). */
  telas: TelaTour[];
  /** {tela: data ISO em que foi concluída} */
  progresso: Record<string, string>;
  /** Marcado e com telas na lista: mostra a faixa e começa os roteiros sozinho. */
  pendente: boolean;
  concluidas: number;
  /** A tela aberta tem roteiro (habilita "Refazer o tour desta tela"). */
  temRoteiro: boolean;
  abrirChecklist: () => void;
  refazerTelaAtual: () => void;
}

const TourContext = createContext<TourContextValue | null>(null);

export function useTour(): TourContextValue {
  const contexto = useContext(TourContext);
  if (!contexto) throw new Error("useTour deve ser usado dentro do TourProvider");
  return contexto;
}

/** Quanto esperar a tela carregar os elementos do roteiro antes de começar. */
const ESPERA_MAXIMA_MS = 3000;
/** Atraso antes do início automático (a página acabou de montar). */
const ATRASO_INICIO_MS = 600;

const CONFIG_BASE = {
  popoverClass: "tour-hs",
  showProgress: true,
  progressText: "{{current}} de {{total}}",
  nextBtnText: "Próximo",
  prevBtnText: "Voltar",
  doneBtnText: "Concluir",
  stagePadding: 6,
  stageRadius: 8,
  // Clique fora do balão não fecha: fechar é Pular, X ou Esc.
  overlayClickBehavior: "none" as const,
};

/** Espera os elementos do roteiro aparecerem (a tela pode estar carregando dados). Desiste em `ms`. */
function esperarElementos(seletores: string[], ms: number): Promise<void> {
  return new Promise((resolve) => {
    const inicio = Date.now();
    const olhar = () => {
      const todos = seletores.every((s) => document.querySelector(s));
      if (todos || Date.now() - inicio >= ms) resolve();
      else window.setTimeout(olhar, 200);
    };
    olhar();
  });
}

/** Botão extra no rodapé do balão, com a mesma cara dos botões do driver.js. */
function botaoDoBalao(texto: string, classe: string, aoClicar: () => void): HTMLButtonElement {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = `driver-popover-footer-btn ${classe}`;
  botao.innerText = texto;
  botao.addEventListener("click", aoClicar);
  return botao;
}

function mostrarParabens() {
  driver({
    ...CONFIG_BASE,
    showProgress: false,
    doneBtnText: "Fechar",
    steps: [
      {
        popover: {
          title: "Parabéns, você concluiu o tour do CRM!",
          description: "Quando quiser rever o roteiro de uma tela, use o botão ? no topo.",
        },
      },
    ],
  }).drive();
}

/**
 * Tour guiado do CRM (Playbook, Pacote 3 — spec 3.4).
 * Insiste sem bloquear: faixa no topo enquanto houver tela pendente, roteiro da tela
 * pendente começa sozinho na primeira vez que ela abre na sessão, Pular deixa pendente.
 */
export function TourProvider({ children }: { children: ReactNode }) {
  const { user, updateUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [checklistAberto, setChecklistAberto] = useState(false);
  const ativo = useRef<Driver | null>(null);

  const telas: TelaTour[] = (user?.tour_telas ?? []).filter((t): t is TelaTour => ehChaveTela(t.chave));
  const progresso = user?.tour_progresso ?? {};
  const pendente = !!user?.tour_pendente && telas.length > 0;
  const concluidas = telas.filter((t) => progresso[t.chave]).length;
  const telaAtual = telaDoCaminho(location.pathname);
  const chaveDaSessao = (chave: ChaveTela) => `tour:iniciado:${user?.id ?? 0}:${chave}`;

  const concluirTela = async (chave: ChaveTela) => {
    try {
      const atualizado = await userService.concluirTelaDoTour(chave);
      updateUser(atualizado);
      if (!atualizado.tour_pendente && atualizado.tour_concluido_em) mostrarParabens();
    } catch {
      // O tour é ajuda: se o registro falhar, a tela continua pendente e o roteiro volta depois.
    }
  };

  const irPara = (chave: ChaveTela) => {
    setChecklistAberto(false);
    try {
      sessionStorage.removeItem(chaveDaSessao(chave)); // [Ir] sempre começa o roteiro
    } catch {
      // sem sessionStorage: segue
    }
    if (chave === "card") showInfo("Abra qualquer card do board para começar o roteiro do card.");
    if (telaAtual === chave) {
      void iniciarRoteiro(chave);
      return;
    }
    navigate(caminhoDaTela(chave, user?.role));
  };

  const iniciarRoteiro = async (chave: ChaveTela) => {
    const roteiro = ROTEIROS[chave];
    ativo.current?.destroy();
    await esperarElementos(roteiro.flatMap((p) => (p.seletor ? [p.seletor] : [])), ESPERA_MAXIMA_MS);
    // Saiu da tela enquanto esperava: não começa em outro lugar.
    if (telaDoCaminho(window.location.pathname) !== chave) return;

    // Refazer uma tela já concluída (botão "?") não muda o progresso salvo.
    const contaProgresso = pendente && !progresso[chave];
    const proxima = pendente ? telas.find((t) => t.chave !== chave && !progresso[t.chave]) ?? null : null;
    // Do board para o card não há [Ir]: o card que a pessoa abrir é o próximo passo.
    const abrirUmCard = proxima?.chave === "card" && chave === "board";

    const passos: DriveStep[] = roteiro
      .filter((p) => !p.seletor || document.querySelector(p.seletor))
      .map((p) => ({ element: p.seletor, popover: { title: p.titulo, description: p.texto, side: p.lado } }));

    const textoFinal = !pendente
      ? "Para rever este roteiro, use o botão ? no topo da tela."
      : abrirUmCard
        ? "Próxima tela: Dentro do card. Abra qualquer card deste board para continuar."
        : proxima
          ? `Próxima tela: ${proxima.titulo}.`
          : contaProgresso
            ? "Esta era a última tela do tour."
            : "Você já passou por todas as telas do tour.";
    passos.push({ popover: { title: "Pronto!", description: textoFinal } });

    let concluiu = false;
    let destino: ChaveTela | null = null;
    const tour = driver({
      ...CONFIG_BASE,
      steps: passos,
      onPopoverRender: (popover, { driver: atual }) => {
        if (!atual.isLastStep()) {
          // Pular: fecha e a tela continua pendente.
          popover.footerButtons.prepend(botaoDoBalao("Pular", "tour-hs-pular", () => atual.destroy()));
        } else if (proxima && !abrirUmCard) {
          popover.footerButtons.prepend(
            botaoDoBalao(`Ir para ${proxima.titulo}`, "tour-hs-ir", () => {
              concluiu = true;
              destino = proxima.chave;
              atual.destroy();
            })
          );
        }
      },
      onDoneClick: (_elemento, _passo, { driver: atual }) => {
        concluiu = true;
        atual.destroy();
      },
      onDestroyed: () => {
        if (ativo.current === tour) ativo.current = null;
        if (concluiu && contaProgresso) void concluirTela(chave);
        if (destino) irPara(destino);
      },
    });
    ativo.current = tour;
    tour.drive();
  };

  // Começa sozinho o roteiro da tela pendente, uma vez por sessão (spec 3.4).
  useEffect(() => {
    // Mudou de página: o roteiro da página anterior não vale aqui.
    if (ativo.current?.isActive()) ativo.current.destroy();
    if (!pendente || !telaAtual || progresso[telaAtual]) return;
    if (!telas.some((t) => t.chave === telaAtual)) return;
    let jaComecou = false;
    try {
      jaComecou = !!sessionStorage.getItem(chaveDaSessao(telaAtual));
    } catch {
      // sem sessionStorage: começa toda vez
    }
    if (jaComecou) return;
    const alvo = telaAtual;
    // A marca da sessão é gravada só quando o roteiro começa de fato (o StrictMode
    // monta o efeito duas vezes; a primeira é cancelada antes de chegar aqui).
    const espera = window.setTimeout(() => {
      try {
        sessionStorage.setItem(chaveDaSessao(alvo), "1");
      } catch {
        // segue
      }
      void iniciarRoteiro(alvo);
    }, ATRASO_INICIO_MS);
    return () => window.clearTimeout(espera);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, pendente]);

  // Saiu do layout (logout): não deixa o overlay preso na tela.
  useEffect(() => () => ativo.current?.destroy(), []);

  const valor: TourContextValue = {
    telas,
    progresso,
    pendente,
    concluidas,
    temRoteiro: telaAtual !== null,
    abrirChecklist: () => setChecklistAberto(true),
    refazerTelaAtual: () => {
      if (telaAtual) void iniciarRoteiro(telaAtual);
    },
  };

  return (
    <TourContext.Provider value={valor}>
      {children}
      <ChecklistTour
        isOpen={checklistAberto}
        onClose={() => setChecklistAberto(false)}
        telas={telas}
        progresso={progresso}
        onIr={irPara}
      />
    </TourContext.Provider>
  );
}
```

- [ ] **Step 8: Faixa de progresso**

`frontend/src/components/tour/FaixaTour.tsx`:

```tsx
import { GraduationCap } from "lucide-react";
import { useTour } from "./TourContext";

/** Faixa fixa no topo enquanto o tour estiver pendente (spec 3.4). Só some quando o tour termina. */
export default function FaixaTour() {
  const { pendente, telas, concluidas, abrirChecklist } = useTour();
  if (!pendente) return null;
  const porcentagem = Math.round((concluidas / telas.length) * 100);
  return (
    <div className="flex flex-shrink-0 flex-wrap items-center justify-between gap-3 border-b border-blue-500/30 bg-blue-500/10 px-4 py-2.5 sm:px-6">
      <div className="flex min-w-0 items-center gap-3 text-sm text-blue-700 dark:text-blue-300">
        <GraduationCap size={18} className="flex-shrink-0" />
        <span className="font-medium">
          Tour do CRM: {concluidas} de {telas.length} telas concluídas
        </span>
        <div
          className="hidden h-2 w-32 overflow-hidden rounded-full bg-blue-500/20 sm:block"
          role="progressbar"
          aria-valuenow={porcentagem}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="h-full rounded-full bg-blue-500 transition-all" style={{ width: `${porcentagem}%` }} />
        </div>
      </div>
      <button
        type="button"
        onClick={abrirChecklist}
        className="text-sm font-semibold text-blue-700 underline underline-offset-2 transition-colors hover:text-blue-900 dark:text-blue-300 dark:hover:text-blue-200"
      >
        Ver o que falta
      </button>
    </div>
  );
}
```

- [ ] **Step 9: Botão "?"**

`frontend/src/components/tour/MenuAjuda.tsx`:

```tsx
import { useEffect, useRef, useState } from "react";
import { BookOpen, ExternalLink, HelpCircle, RotateCcw } from "lucide-react";
import { DOCS_URL } from "../../constants/docs";
import { useTour } from "./TourContext";

/** Botão "?" do topo (spec 3.7): refazer o tour da tela e abrir a Central de Conhecimento. */
export default function MenuAjuda() {
  const { temRoteiro, refazerTelaAtual } = useTour();
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      if (!caixa.current?.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, [aberto]);

  const item =
    "flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-slate-700 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-200 dark:hover:bg-slate-800";

  return (
    <div ref={caixa} className="relative">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        className="rounded-lg border border-gray-200 bg-gray-100/50 p-2.5 text-slate-500 transition-all hover:bg-gray-100 hover:text-slate-900 dark:border-slate-700/50 dark:bg-slate-800/50 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white"
        title="Ajuda"
        aria-haspopup="menu"
        aria-expanded={aberto}
      >
        <HelpCircle size={20} />
      </button>
      {aberto && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900"
        >
          <button
            type="button"
            role="menuitem"
            disabled={!temRoteiro}
            title={temRoteiro ? undefined : "Esta tela não tem tour"}
            onClick={() => {
              setAberto(false);
              refazerTelaAtual();
            }}
            className={item}
          >
            <RotateCcw size={15} />
            Refazer o tour desta tela
          </button>
          {DOCS_URL && (
            <a
              role="menuitem"
              href={DOCS_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setAberto(false)}
              className={item}
            >
              <BookOpen size={15} />
              Abrir a Central de Conhecimento
              <ExternalLink size={13} className="ml-auto text-slate-400" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 10: Montar no MainLayout**

Em `frontend/src/layouts/MainLayout.tsx`:

1. No import do lucide, trocar:

```tsx
    Send,
    Wallet,
} from "lucide-react";
```

por:

```tsx
    Send,
    Wallet,
    BookOpen,
    ExternalLink,
} from "lucide-react";
```

2. Depois de `import liberacoesCnpjService from "../services/liberacoesCnpjService";`:

```tsx
import { TourProvider } from "../components/tour/TourContext";
import FaixaTour from "../components/tour/FaixaTour";
import MenuAjuda from "../components/tour/MenuAjuda";
import { DOCS_URL } from "../constants/docs";
```

3. No `<Link` do menu, trocar:

```tsx
                                        <Link
                                            to={item.path}
                                            onClick={() => {
```

por:

```tsx
                                        <Link
                                            to={item.path}
                                            data-tour={`menu:${item.path}`}
                                            onClick={() => {
```

4. Item "Central de Conhecimento": trocar o fim do `.map` do menu:

```tsx
                                );
                            })}
                        </ul>
```

por:

```tsx
                                );
                            })}
                            {/* Central de Conhecimento (Docs.hs) — só com VITE_DOCS_URL; perfis de Parcerias não veem */}
                            {DOCS_URL && !trancado && (
                                <li>
                                    <a
                                        href={DOCS_URL}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        data-tour="menu:docs"
                                        className={`group relative flex items-center rounded-xl p-3 text-slate-600 transition-all duration-200 hover:bg-gray-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/50 dark:hover:text-white ${sidebarOpen ? "" : "justify-center"}`}
                                        title={!sidebarOpen ? "Central de Conhecimento" : ""}
                                    >
                                        <BookOpen size={20} className={`${sidebarOpen ? "mr-3" : ""} transition-transform group-hover:scale-110`} />
                                        {sidebarOpen && (
                                            <>
                                                <span>Central de Conhecimento</span>
                                                <ExternalLink size={14} className="ml-auto text-slate-400" />
                                            </>
                                        )}
                                    </a>
                                </li>
                            )}
                        </ul>
```

5. Envolver o layout no provider. Trocar:

```tsx
    return (
        <div className="h-screen overflow-hidden bg-gray-50 dark:bg-gradient-to-br dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
```

por:

```tsx
    return (
        <TourProvider>
        <div className="h-screen overflow-hidden bg-gray-50 dark:bg-gradient-to-br dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
```

e trocar o fim:

```tsx
            {user?.role !== "viewer" && !trancado && <AgentGrowthWidget />}
        </div>
    );
}
```

por:

```tsx
            {user?.role !== "viewer" && !trancado && <AgentGrowthWidget />}
        </div>
        </TourProvider>
    );
}
```

6. Botão "?" antes do tema. Trocar:

```tsx
                            {/* Toggle de tema claro/escuro */}
```

por:

```tsx
                            {/* Ajuda: refazer o tour da tela e Central de Conhecimento */}
                            {!trancado && <MenuAjuda />}

                            {/* Toggle de tema claro/escuro */}
```

7. Marcador da busca global. Trocar:

```tsx
                            <div className="w-full max-w-2xl">
```

por:

```tsx
                            <div className="w-full max-w-2xl" data-tour="busca-global">
```

8. Faixa do tour logo abaixo do topo. Trocar:

```tsx
                </nav>

                {/* Banner de permissão de notificações — aparece enquanto o usuário não decidiu */}
```

por:

```tsx
                </nav>

                {/* Tour do CRM: faixa fixa enquanto houver tela pendente */}
                {!trancado && <FaixaTour />}

                {/* Banner de permissão de notificações — aparece enquanto o usuário não decidiu */}
```

- [ ] **Step 11: Type-check e build**

Run: `cd frontend && npm run type-check`
Expected: sem erros.
Run: `cd frontend && npm run build`
Expected: build termina sem erro (confere o import do CSS do driver.js).

- [ ] **Step 12: Commit** (perguntar antes)

```bash
git add frontend/package.json frontend/package-lock.json frontend/src/constants/docs.ts frontend/vite-env.d.ts frontend/dockerfile frontend/src/components/tour frontend/src/layouts/MainLayout.tsx
git commit -F - <<'EOF'
feat(playbook): tour guiado do CRM com faixa, checklist, menu de ajuda e link do Docs.hs

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 5: Marcadores `data-tour` — Dashboard, Board e Card

**Files:**
- Modify: `frontend/src/pages/Dashboard.tsx` (linha 302)
- Modify: `frontend/src/components/dashboard/DashboardSDR.tsx` (linhas 89, 213, 295, 376)
- Modify: `frontend/src/components/dashboard/DashboardVendedor.tsx` (linhas 79, 205, 393, 487)
- Modify: `frontend/src/pages/KanbanBoard.tsx` (linhas 1185, 1223, 1655)
- Modify: `frontend/src/pages/CardDetails.tsx` (linhas 959, 1093, 1133, 1150, 1158)

O card do kanban já tem `data-kanban-card` (`KanbanCard.tsx:72`) e o roteiro usa esse seletor; o painel da etapa já tem `data-tour="painel-etapa"` (Pacote 1).

- [ ] **Step 1: Dashboard**

`Dashboard.tsx`, trocar:

```tsx
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
```

por:

```tsx
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center" data-tour="dash-filtros">
```

`DashboardSDR.tsx`:
- a `<section>` logo abaixo do comentário que começa com `{/* ── 1. BIG NUMBERS` → `<section data-tour="dash-numeros">`;
- `<section className="grid grid-cols-1 gap-6 lg:grid-cols-2">` (abaixo de `── 2. RITMO OPERACIONAL`) → `<section className="grid grid-cols-1 gap-6 lg:grid-cols-2" data-tour="dash-ritmo">`;
- a `<section>` abaixo de `{/* ── 3. CONVERSÃO (taxas do funil)` → `<section data-tour="dash-conversao">`;
- a `<section>` abaixo de `{/* ── 5. RISCOS` → `<section data-tour="dash-riscos">`.

`DashboardVendedor.tsx`:
- a `<section>` abaixo de `{/* ── 1. BIG NUMBERS` → `<section data-tour="dash-numeros">`;
- a `<section className="grid grid-cols-1 gap-6 lg:grid-cols-2">` abaixo de `{/* ── 2. RITMO OPERACIONAL` (a da linha 205, não a de `── 3. ATIVIDADES E CANAIS`) → `<section className="grid grid-cols-1 gap-6 lg:grid-cols-2" data-tour="dash-ritmo">`;
- a `<section>` abaixo de `{/* ── 4. CONVERSÃO` → `<section data-tour="dash-conversao">`;
- a `<section>` abaixo de `{/* ── 6. RISCOS` → `<section data-tour="dash-riscos">`.

- [ ] **Step 2: Board (`KanbanBoard.tsx`)**

Trocar:

```tsx
          <div className="flex w-full items-center gap-4 sm:w-auto">
```

por:

```tsx
          <div className="flex w-full items-center gap-4 sm:w-auto" data-tour="board-titulo">
```

Trocar:

```tsx
          <div className="mt-1 flex w-full items-center justify-end gap-2 sm:mt-0 sm:w-auto sm:gap-3">
```

por:

```tsx
          <div className="mt-1 flex w-full items-center justify-end gap-2 sm:mt-0 sm:w-auto sm:gap-3" data-tour="board-acoes">
```

Trocar:

```tsx
        <div className="flex h-[calc(100%)] gap-4">
```

por:

```tsx
        <div className="flex h-[calc(100%)] gap-4" data-tour="board-colunas">
```

- [ ] **Step 3: Card (`CardDetails.tsx`)**

1. Botão Perdido — trocar:

```tsx
                <button
                  onClick={handleMarkAsLost}
```

por:

```tsx
                <button
                  data-tour="card-perdido"
                  onClick={handleMarkAsLost}
```

2. Trilha — trocar:

```tsx
          {card.board_id && !isReadOnly && (
            <div className="mt-3">
```

por:

```tsx
          {card.board_id && !isReadOnly && (
            <div className="mt-3" data-tour="card-trilha">
```

3. Contato — trocar:

```tsx
            {/* Seção: Informação de Contato (Pessoa) */}
            <ContactSection
              card={card}
              onUpdate={() => loadCardData(true)}
              readOnly={isReadOnly}
              onLigarPara={!isReadOnly && !card.is_won && !card.is_lost ? (id) => handleQuickCall(id) : undefined}
            />
```

por:

```tsx
            {/* Seção: Informação de Contato (Pessoa) */}
            <div data-tour="card-contato">
              <ContactSection
                card={card}
                onUpdate={() => loadCardData(true)}
                readOnly={isReadOnly}
                onLigarPara={!isReadOnly && !card.is_won && !card.is_lost ? (id) => handleQuickCall(id) : undefined}
              />
            </div>
```

4. Cadência — trocar:

```tsx
            <CadenceSection cardId={card.id} readOnly={isReadOnly} onUpdate={loadCardData} />
```

por:

```tsx
            <div data-tour="card-cadencia">
              <CadenceSection cardId={card.id} readOnly={isReadOnly} onUpdate={loadCardData} />
            </div>
```

5. Abas — trocar:

```tsx
            {/* Sistema de Abas */}
            <div className="mb-6 -mx-6 border-b border-gray-200 px-6 dark:border-slate-700/50">
```

por:

```tsx
            {/* Sistema de Abas */}
            <div className="mb-6 -mx-6 border-b border-gray-200 px-6 dark:border-slate-700/50" data-tour="card-abas">
```

- [ ] **Step 4: Type-check**

Run: `cd frontend && npm run type-check`
Expected: sem erros.

- [ ] **Step 5: Commit** (perguntar antes)

```bash
git add frontend/src/pages/Dashboard.tsx frontend/src/components/dashboard/DashboardSDR.tsx frontend/src/components/dashboard/DashboardVendedor.tsx frontend/src/pages/KanbanBoard.tsx frontend/src/pages/CardDetails.tsx
git commit -F - <<'EOF'
feat(playbook): marcadores do tour no dashboard, no board e no card

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 6: Marcadores `data-tour` — demais telas

**Files:**
- Modify: `frontend/src/pages/Activities.tsx` (linhas 273, 301, 313)
- Modify: `frontend/src/pages/ReunioesPage.tsx` (linhas 163, 317, 334)
- Modify: `frontend/src/pages/CallEvaluationsPage.tsx` (linhas 211, 310, 404)
- Modify: `frontend/src/pages/Clients.tsx` (linhas 132, 293)
- Modify: `frontend/src/pages/parcerias/ConsultaCnpj.tsx` (linhas 129, 201)
- Modify: `frontend/src/pages/Gamification.tsx` (linhas 371, 397, 523)
- Modify: `frontend/src/pages/Transfers.tsx` (linhas 407, 418, 458)

- [ ] **Step 1: Atividades (`Activities.tsx`)**

- `<div className="flex w-full gap-2 sm:w-auto">` (botões Disparo em Lote / Iniciar Atividades) → `<div className="flex w-full gap-2 sm:w-auto" data-tour="atividades-iniciar">`
- `<div className="border-b border-gray-200 dark:border-slate-700/50">` (Barra de filtros) → `<div className="border-b border-gray-200 dark:border-slate-700/50" data-tour="atividades-filtros">`
- `<div className="p-4">` (Conteúdo: loading / empty / lista) → `<div className="p-4" data-tour="atividades-lista">`

- [ ] **Step 2: Reuniões (`ReunioesPage.tsx`)**

- Trocar:

```tsx
        <button
          onClick={() => setMostrarFiltros((v) => !v)}
```

por:

```tsx
        <button
          data-tour="reunioes-filtros"
          onClick={() => setMostrarFiltros((v) => !v)}
```

- Trocar:

```tsx
        <div className="mb-6">
          <ReunioesKpis dados={dados} />
```

por:

```tsx
        <div className="mb-6" data-tour="reunioes-indicadores">
          <ReunioesKpis dados={dados} />
```

- Trocar:

```tsx
      {/* Lista */}
      <div className="rounded-xl border border-gray-200 bg-white dark:border-slate-700/50 dark:bg-slate-800/30">
```

por:

```tsx
      {/* Lista */}
      <div className="rounded-xl border border-gray-200 bg-white dark:border-slate-700/50 dark:bg-slate-800/30" data-tour="reunioes-lista">
```

- [ ] **Step 3: Ligações (`CallEvaluationsPage.tsx`)**

- Trocar:

```tsx
        <button
          onClick={() => setShowFilters((v) => !v)}
```

por:

```tsx
        <button
          data-tour="ligacoes-filtros"
          onClick={() => setShowFilters((v) => !v)}
```

- `<div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">` (Stats) → `<div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4" data-tour="ligacoes-numeros">`
- Trocar:

```tsx
      {/* Container principal */}
      <div className="rounded-xl border border-gray-200 bg-white dark:border-slate-700/50 dark:bg-slate-800/30">
```

por:

```tsx
      {/* Container principal */}
      <div className="rounded-xl border border-gray-200 bg-white dark:border-slate-700/50 dark:bg-slate-800/30" data-tour="ligacoes-lista">
```

- [ ] **Step 4: Clientes (`Clients.tsx`)**

- `<div className="flex flex-col gap-3 md:flex-row">` (Busca e Filtros) → `<div className="flex flex-col gap-3 md:flex-row" data-tour="clientes-busca">`
- Trocar:

```tsx
                        <button
                          onClick={() => setVisto(client)}
```

por:

```tsx
                        <button
                          data-tour="clientes-ver"
                          onClick={() => setVisto(client)}
```

(O passo "Pessoas" usa `[data-tour="menu:/persons"]`, colocado no menu lateral na Task 4.)

- [ ] **Step 5: Consulta de CNPJ (`parcerias/ConsultaCnpj.tsx`)**

- `<div className="mb-6 grid grid-cols-2 overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-slate-700/50 dark:bg-slate-800/50">` (abas Consulta/Liberações) → acrescentar ` data-tour="cnpj-liberacoes"` antes do `>`.
- `<div className="max-w-2xl space-y-4 p-5">` (campo CNPJ + resultado) → `<div className="max-w-2xl space-y-4 p-5" data-tour="cnpj-campo">`

- [ ] **Step 6: Gamificação (`Gamification.tsx`)**

- Trocar:

```tsx
        <button
          onClick={() => setActiveTab("rankings")}
```

por:

```tsx
        <button
          data-tour="gamificacao-ranking"
          onClick={() => setActiveTab("rankings")}
```

- Trocar:

```tsx
        <button
          onClick={() => setActiveTab("badges")}
```

por:

```tsx
        <button
          data-tour="gamificacao-badges"
          onClick={() => setActiveTab("badges")}
```

- Trocar:

```tsx
          {/* Cards de estatísticas */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
```

por:

```tsx
          {/* Cards de estatísticas */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4" data-tour="gamificacao-pontos">
```

- [ ] **Step 7: Transferências (`Transfers.tsx`)**

- Trocar:

```tsx
        <button
          onClick={() => setShowTransferModal(true)}
```

por:

```tsx
        <button
          data-tour="transferencias-nova"
          onClick={() => setShowTransferModal(true)}
```

- `<div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-5">` (Estatísticas) → `<div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-5" data-tour="transferencias-numeros">`
- `<div className="mb-6 flex gap-2 border-b border-gray-200 dark:border-slate-700">` (Tabs) → `<div className="mb-6 flex gap-2 border-b border-gray-200 dark:border-slate-700" data-tour="transferencias-abas">`

- [ ] **Step 8: Conferir que todo seletor do roteiro existe em algum arquivo**

Run: `cd frontend && for n in dash-filtros dash-numeros dash-ritmo dash-conversao dash-riscos board-titulo board-colunas board-acoes busca-global card-trilha painel-etapa card-contato card-abas card-cadencia card-perdido atividades-filtros atividades-lista atividades-iniciar reunioes-filtros reunioes-indicadores reunioes-lista ligacoes-filtros ligacoes-numeros ligacoes-lista clientes-busca clientes-ver cnpj-campo cnpj-liberacoes gamificacao-pontos gamificacao-ranking gamificacao-badges transferencias-nova transferencias-abas transferencias-numeros; do grep -rq "data-tour=\"$n\"" src || echo "FALTA $n"; done`
Expected: nenhuma linha `FALTA` (`menu:/persons` vem do template `` data-tour={`menu:${item.path}`} `` e não aparece nesse grep).

- [ ] **Step 9: Type-check**

Run: `cd frontend && npm run type-check`
Expected: sem erros.

- [ ] **Step 10: Commit** (perguntar antes)

```bash
git add frontend/src/pages/Activities.tsx frontend/src/pages/ReunioesPage.tsx frontend/src/pages/CallEvaluationsPage.tsx frontend/src/pages/Clients.tsx frontend/src/pages/parcerias/ConsultaCnpj.tsx frontend/src/pages/Gamification.tsx frontend/src/pages/Transfers.tsx
git commit -F - <<'EOF'
feat(playbook): marcadores do tour nas demais telas

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 7: Release

**Files:** `CHANGELOG.md`, `frontend/src/components/common/ChangelogModal.tsx`, `frontend/src/layouts/MainLayout.tsx`

- [ ] **Step 1: Versão**

Usar a próxima versão livre depois dos Pacotes 1 e 2 (conferir o topo de `CHANGELOG.md`; ex.: Pacote 1 = 1.12.0, Pacote 2 = 1.12.1 → **1.12.2**). Atualizar os 3 lugares:

`CHANGELOG.md`, acima da última versão:

```markdown
## [1.12.2] — dd/mm/aaaa

### Adicionado
- **Tour guiado do CRM:** quem está marcado vê uma faixa no topo ("Tour do CRM: 3 de 9 telas
  concluídas") até passar por todas as telas da sua função (vendedor ou SDR). Cada tela tem um
  roteiro curto de balões que começa sozinho na primeira vez que ela abre na sessão; "Ver o que
  falta" mostra a lista com [Ir]. Pular deixa a tela pendente.
- **Cadastro de usuários:** campo "Precisa fazer o tour do CRM", marcado por padrão para vendedor
  e SDR novos; marcar de novo recomeça do zero. A lista mostra o selo "Tour: 3 de 9" ou
  "Tour: concluído em dd/mm".
- **Botão "?" no topo:** refaz o tour da tela aberta (sem mudar o progresso) e abre a Central de
  Conhecimento.
- **Central de Conhecimento** no menu lateral, abrindo o Docs.hs (aparece quando o link está
  configurado).
```

`ChangelogModal.tsx`, no topo do array `CHANGELOG`:

```tsx
  {
    version: "1.12.2",
    date: "dd/mm/aaaa",
    entries: [
      { type: "feature", text: "Tour guiado do CRM: faixa de progresso, roteiro de cada tela e lista do que falta." },
      { type: "feature", text: "Cadastro de usuários: campo \"Precisa fazer o tour do CRM\" e selo do tour na lista." },
      { type: "feature", text: "Botão ? no topo e Central de Conhecimento no menu, com link para o Docs.hs." },
    ],
  },
```

`MainLayout.tsx`: `HSGrowth CRM v1.12.1` → `HSGrowth CRM v1.12.2`.

- [ ] **Step 2: Verificação final**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_tour.py tests/unit/test_guia_etapa.py -q -p no:cacheprovider`
Expected: todos passam.
Run: `cd frontend && npm run type-check` → sem erros.

- [ ] **Step 3: Commit** (perguntar antes)

```bash
git add CHANGELOG.md frontend/src/components/common/ChangelogModal.tsx frontend/src/layouts/MainLayout.tsx
git commit -F - <<'EOF'
chore(release): v1.12.2

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

## Decisões confirmadas pelo usuário (14/12/2026)

- A tela de Usuários continua **só do admin**; o backend aceita gerente para marcar o tour, mas nada muda na tela.
- Perfis de **Parcerias** (parceiros externos) ficam **fora** do tour, da faixa, do "?" e da Central de Conhecimento nesta versão.

## Deploy (feito pelo usuário)

1. Push da branch + PR para a `main`; merge pelo usuário.
2. **Easypanel (front, homo e produção):** criar o build arg **`VITE_DOCS_URL`** com o link direto da página do playbook no Docs.hs: **`https://docshs.healthsafetytech.com/playbook`** (recebido em 16/12/2026; vazio = os links somem). Mudar build arg exige rebuild: subir o `CACHEBUST`.
3. **Homo — ordem importa (subida em duas etapas).** O código novo lê as colunas do tour em **toda** consulta de usuário (login inclusive), então a coluna tem de existir **antes** da API nova. E o `alembic` do console só enxerga as migrations que estão **dentro do container que está rodando** (lição de 14/12/2026: rodar `alembic upgrade head` com o código antigo não fez nada). Por isso:
   - **Subida A — só a migration:** um PR pequeno com **apenas** o arquivo `backend/alembic/versions/..._8a9b0c1d2e3f_...py` (sem model, sem código que lê as colunas). Merge → deploy da API → no console da API nova: `alembic upgrade head` → `alembic current` deve mostrar `8a9b0c1d2e3f (head)`. O sistema segue funcionando normal (colunas novas ninguém lê ainda).
   - **Subida B — o resto do pacote:** merge do PR principal → deploy da API → deploy do front.
   - Se o Pacote 1 (`7f8a9b0c1d2e`) ainda não estiver aplicado nesse ambiente, ele sobe junto na Subida A.
4. Teste no homo (Claude pelo Chrome), com um usuário de teste SDR e um vendedor marcados:
   - cadastro: criar vendedor → campo já marcado; lista mostra "Tour: 0 de 9";
   - login → faixa no topo; o roteiro do Dashboard começa sozinho; Pular → faixa continua 0 de 9; recarregar a página na mesma sessão não recomeça;
   - "Ver o que falta" → [Ir] em Atividades → navega e começa o roteiro; Concluir → faixa 1 de 9; último balão aponta a próxima tela;
   - board → último balão pede para abrir um card; abrir card de Prospecção/Aquisição → roteiro do card (painel da etapa destacado);
   - card ganho/perdido: passos do painel e do Perdido pulados sem erro;
   - "?" → Refazer numa tela já concluída: progresso não muda;
   - concluir a última tela → "Parabéns" e a faixa some; lista mostra "Tour: concluído em dd/mm";
   - admin desmarca/marca de novo no UserModal → progresso zerado;
   - com `VITE_DOCS_URL` preenchido: item "Central de Conhecimento" no menu e no "?" abrem em nova aba; sem ele, nada aparece;
   - modo escuro: balão legível e borda tracejada visível.
5. **Produção:** mesmas duas subidas (A: só a migration + `alembic upgrade head`; B: API → front com `VITE_DOCS_URL`).

---

## Self-review contra a spec (3.1–3.8)

| Spec | Onde |
|---|---|
| 3.1 lista de telas, roteiro de 3–6 balões, escurece e destaca com borda tracejada, progresso | `roteiros.ts` (2–6 balões + "Pronto!"), driver.js overlay, `.driver-active-element` tracejado em `tour.css`, `FaixaTour` |
| 3.2 colunas `tour_pendente`/`tour_progresso`/`tour_concluido_em` | Task 1 (model + migration aditiva) |
| 3.2 checkbox no UserModal, padrão ao criar vendedor/SDR, marcar de novo zera | Task 3 (UserModal) + `pendente_ao_criar` + `definir_pendente` |
| 3.2 selo na lista | Task 3 (`seloDoTour`) + `list_users` com os campos (4º lugar) |
| 3.2 campos nos 3 lugares | `_user_response` (cobre `_resposta_do_proprio_usuario`), login em `auth.py`, e também `list_users` |
| 3.2 `POST /users/me/tour/{tela}`, 422 fora da lista, última tela fecha | Task 2 + `TourService.concluir_tela` |
| 3.3 telas por função, sdr × demais, lista no backend → `tour_telas` | `app/services/tour/telas.py`, `campos_do_tour` |
| 3.4 faixa fixa até terminar, "Ver o que falta" com ✅/⬜ e [Ir] | `FaixaTour`, `ChecklistTour`, `irPara` |
| 3.4 começa sozinho na 1ª vez da sessão | efeito com `sessionStorage` em `TourContext` |
| 3.4 último balão indica a próxima tela com [Ir] | passo "Pronto!" + botão `Ir para …` no `onPopoverRender` |
| 3.4 Pular mantém pendente | botão Pular / X / Esc → `destroy()` sem `concluiu` |
| 3.4 Parabéns e faixa some | `mostrarParabens` quando a resposta volta com `tour_pendente=false` |
| 3.4 "?" refaz sem mudar progresso | `MenuAjuda` → `refazerTelaAtual`; `contaProgresso` só para tela pendente |
| 3.5 roteiros por tela, `data-tour`, passo sem elemento é pulado | Tasks 4–6; filtro `document.querySelector` antes do `drive()` |
| 3.6 driver.js, API conferida | seção "driver.js — o que foi conferido" |
| 3.7 Central de Conhecimento no menu, "?" com os 2 itens, `VITE_DOCS_URL`, some sem a variável | Task 4 (`DOCS_URL`, MainLayout, `MenuAjuda`, dockerfile) |
| 3.8 testes | `test_tour.py` (telas por role, concluir, 422, fechar, marcar/zerar, criação, lista, login, /me); front: type-check + homo |

**Diferenças conscientes em relação à spec:**
- A lista tem **9** telas para as duas funções (8 comuns + 1 própria); o "3 de 8" da spec era exemplo.
- Ícone `GraduationCap` (lucide) no lugar do emoji 🎓, como no resto do sistema.
- O [Ir] de "Dentro do card" leva ao board da função (o roteiro do card precisa de um card aberto) e avisa "Abra qualquer card".
- Gerente: o backend aceita marcar/desmarcar (`require_manager_or_admin`), mas a tela de Usuários hoje é só do admin (`Users.tsx:254` e menu `adminOnly`). Abrir para o gerente fica fora deste pacote.
- Perfis de Parcerias (parceiro, hunter, Financeiro) não veem faixa, "?" nem Central de Conhecimento.
