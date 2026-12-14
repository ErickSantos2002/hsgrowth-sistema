# Playbook (Vendas) — Pacote 4: Painel da etapa (cadência) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** No painel da etapa do card de Vendas (boards 6 e 7), mostrar o **próximo passo** do card e, quando houver cadência **ativa**, a linha "Cadência X · passo N de M · dia útil D de T" com a sequência dos passos (feito / atual / a fazer) e botão Copiar na descrição de cada passo. Sem cadência nem atividade aberta, atalho "Iniciar cadência".

**Architecture:** Um módulo novo `app/services/playbook/cadencia_painel.py` concentra a conta (funções puras: situação do passo, dia útil, `posicao_na_cadencia`) e monta `cadencia` + `proximo_passo` a partir de um repository só de leitura (`PainelCadenciaRepository`). `GuiaEtapaService.guia_do_card` (Pacote 1) chama `painel_do_card` e devolve os dois campos novos no mesmo `GET /cards/{id}/guia-etapa`. No front, `PainelEtapaCadencia.tsx` traz `LinhaProximoPasso` e `BlocoCadencia`, encaixados no topo de `PainelEtapaView`; o atalho rola até a `CadenceSection` e abre o modal de início por um evento de janela.

**Tech Stack:** FastAPI, SQLAlchemy, Pydantic v2, pytest (SQLite em memória); React 19 + TypeScript + Tailwind, lucide-react 0.544.

**Spec:** `docs/superpowers/specs/2026-12-14-playbook-vendas-design.md` (seção "Pacote 4", 4.1–4.3, e "Pontos em aberto" item 4).

**Convenções do projeto (ler antes):**
- Branch: `feat/playbook-vendas`. Um commit por task, mensagem conventional **sem acentos**, terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` (usar `git commit -F - <<'EOF'`). **Perguntar ao usuário antes de cada commit**, salvo liberação explícita.
- Testes rodam no container local (SQLite em memória, não toca banco):
  `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest <arquivos> -q -p no:cacheprovider`
  Nunca passar o mesmo arquivo duas vezes. Testes com a fixture `client` levam ~55 s cada.
- **Nunca** rodar `alembic upgrade` no container local (aponta para o banco de produção). Este pacote **não tem migration**.
- **Nunca** rodar no container local script que conecte no banco sem o usuário autorizar (o `.env.local` aponta para produção).
- Front: `cd frontend && npm run type-check` (usa o tsconfig raiz).

**Pré-requisitos (dependências de outros pacotes):**
- **Pacote 1 implementado** (`docs/superpowers/plans/2026-12-14-playbook-pacote-1-painel-texto.md`): existem `backend/app/schemas/guia_etapa.py` (`GuiaEtapaResponse`), `backend/app/services/guia_etapa_service.py` (`GuiaEtapaService.guia_do_card`), `backend/app/services/playbook/`, `backend/tests/unit/test_guia_etapa.py`, `frontend/src/services/guiaEtapaService.ts` e `frontend/src/components/cardDetails/PainelEtapa.tsx` (`PainelEtapaView` + `PainelEtapa`), montado em `CardDetails.tsx`.
- **Pacote 2 implementado**: acrescenta `checklist`, `dias_na_etapa` e `prazo_vencido` à mesma resposta e cria **`dias_uteis_entre(inicio, fim)` em `backend/app/utils/business_days.py`**. Este plano usa essa função e assume o contrato: recebe `date`, devolve quantos dias de segunda a sexta existem no intervalo `(inicio, fim]` (exclui o início, inclui o fim), 0 se `fim <= inicio`. A Task 2 tem um teste que trava esse contrato; se o Pacote 2 definiu diferente, ajustar **só** `dia_util_desde` (ver Task 2, Step 1).
- Os trechos de âncora abaixo são os do plano do Pacote 1. Se o Pacote 2 mexeu em volta (props novas, campos novos), **manter o que o Pacote 2 pôs** e só acrescentar o que este plano pede.

**Decisão da Task 1 (preencher ao fim dela):** `MODO_DAY_OFFSET = "…"` — decidido em __/__/____ com o usuário.

---

## Mapa de arquivos

| Arquivo | Ação | Responsabilidade |
|---|---|---|
| `backend/scripts/diagnostico_day_offset_cadencias.py` | criar | medição só-leitura do `day_offset` (Task 1) |
| `backend/app/services/playbook/cadencia_painel.py` | criar | conta do dia útil / situação / posição; monta `cadencia` e `proximo_passo` |
| `backend/app/repositories/painel_cadencia_repository.py` | criar | consultas: cadência ativa, tarefa pendente da cadência, atividade aberta mais próxima |
| `backend/app/schemas/guia_etapa.py` | alterar | `PassoCadenciaPainel`, `CadenciaPainel`, `ProximoPasso`; 2 campos em `GuiaEtapaResponse` |
| `backend/app/services/guia_etapa_service.py` | alterar | `guia_do_card` preenche `cadencia` e `proximo_passo` |
| `backend/tests/unit/test_painel_cadencia.py` | criar | testes do pacote |
| `frontend/src/services/guiaEtapaService.ts` | alterar | tipos novos (opcionais) |
| `frontend/src/components/cardDetails/PainelEtapaCadencia.tsx` | criar | `LinhaProximoPasso`, `BlocoCadencia`, nomes dos eventos |
| `frontend/src/components/cardDetails/PainelEtapa.tsx` | alterar | encaixar as duas peças; recarregar quando a cadência/atividades mudam |
| `frontend/src/components/cardDetails/CadenceSection.tsx` | alterar | `id` para rolagem, abrir o modal pelo atalho, avisar o painel |
| `frontend/src/pages/CardDetails.tsx` | alterar | props `versao` e `podeIniciarCadencia` no `PainelEtapa` |
| `CHANGELOG.md`, `frontend/src/components/common/ChangelogModal.tsx`, `frontend/src/layouts/MainLayout.tsx` | alterar | release |

**Não confundir:** `backend/app/models/cadencia.py` (`cadencias` / `cadencia_itens`, metas de atividade) é outra feature. Aqui é só `backend/app/models/cadence.py` (`cadence_templates`, `cadence_steps`, `card_cadences`).

---

### Task 1: Medir o `day_offset` das cadências — **com PARADA para decidir**

**Contexto.** `cadence_steps.day_offset` está documentado como "dias úteis desde o início (1, 3, 5...)" (`backend/app/models/cadence.py:49`; `backend/app/schemas/cadence.py:21`). Mas `CadenceService._create_task_for_step` (`backend/app/services/cadence_service.py:356-381`) faz `due_date = _add_business_days(datetime.now(timezone.utc), step.day_offset)` — soma a partir de **agora**, ou seja, de quando o passo anterior foi concluído (`on_task_completed`, linhas 296–338), e não a partir de `card_cadences.started_at`. Em `_add_business_days` (linhas 27–43), `day_offset=1` é o próprio dia. Antes de definir a conta do "dia útil X de N", é preciso saber como os templates reais foram cadastrados.

**Files:**
- Create: `backend/scripts/diagnostico_day_offset_cadencias.py`

- [ ] **Step 1: Criar o script (só leitura)**

`backend/scripts/diagnostico_day_offset_cadencias.py`:

```python
"""
Diagnóstico (SÓ LEITURA) do day_offset das cadências por lead.

Pergunta: os templates foram cadastrados com dia ABSOLUTO da cadência
(1, 1, 3, 5, 7… = "dia útil em que o passo cai") ou com INTERVALO desde o
passo anterior (1, 2, 1, 2… = "quantos dias depois")? O model documenta
absoluto (cadence_steps.day_offset = "dias úteis desde o início"), mas
CadenceService._create_task_for_step soma o day_offset a partir de AGORA,
isto é, de quando o passo anterior foi concluído.

O script:
1. lista cada template ATIVO (ou o --template pedido) com os passos (ordem,
   day_offset, canal, título), diz se a sequência é não-decrescente (cara de
   dia absoluto) ou sobe e desce (cara de intervalo) e o total de dias nas
   duas leituras;
2. pega as cadências mais recentes e, para cada tarefa gerada, compara o
   vencimento real com o da leitura absoluta (started_at + day_offset em dias
   úteis, mesma regra de _add_business_days).

Só faz SELECT, dentro de uma transação READ ONLY, e desfaz no fim.

Uso (console da API em produção, no Easypanel):
    python scripts/diagnostico_day_offset_cadencias.py
    python scripts/diagnostico_day_offset_cadencias.py --amostra 50
    python scripts/diagnostico_day_offset_cadencias.py --template 3
"""
import argparse
import sys
from collections import Counter
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import text  # noqa: E402

from app.db.session import SessionLocal  # noqa: E402
from app.models.cadence import CadenceTemplate, CardCadence  # noqa: E402
from app.models.card_task import CardTask  # noqa: E402
from app.services.cadence_service import _add_business_days  # noqa: E402


def _dias_uteis(de: date, ate: date) -> int:
    """Dias úteis de `de` até `ate`: positivo se `ate` é depois, negativo se é antes."""
    if de == ate:
        return 0
    sinal = 1 if ate > de else -1
    inicio, fim = (de, ate) if sinal == 1 else (ate, de)
    total = 0
    dia = inicio
    while dia < fim:
        dia += timedelta(days=1)
        if dia.weekday() < 5:
            total += 1
    return sinal * total


def _leitura(offsets):
    """(não-decrescente?, total se absoluto, total se intervalo com 1 = mesmo dia)."""
    if not offsets:
        return True, 0, 0
    nao_decrescente = all(b >= a for a, b in zip(offsets, offsets[1:]))
    total_absoluto = max(offsets)
    total_intervalo = 1 + sum(max(o, 1) - 1 for o in offsets)
    return nao_decrescente, total_absoluto, total_intervalo


def listar_templates(db, template_id):
    consulta = db.query(CadenceTemplate)
    if template_id:
        consulta = consulta.filter(CadenceTemplate.id == template_id)
    else:
        consulta = consulta.filter(CadenceTemplate.is_active == True)  # noqa: E712
    uso = Counter(linha[0] for linha in db.query(CardCadence.template_id).all())

    print("=" * 78)
    print("1) TEMPLATES" + (f" (id {template_id})" if template_id else " ATIVOS"))
    print("=" * 78)
    for t in consulta.order_by(CadenceTemplate.id).all():
        passos = sorted(t.steps, key=lambda s: s.order)
        offsets = [p.day_offset for p in passos]
        nao_decrescente, total_abs, total_int = _leitura(offsets)
        print(f"\n[{t.id}] {t.name} — {len(passos)} passos — usado em {uso.get(t.id, 0)} cadência(s)")
        print(f"    day_offsets: {offsets}")
        print("    sequência não-decrescente: "
              + ("SIM (cara de dia absoluto)" if nao_decrescente else "NÃO (cara de intervalo)"))
        print(f"    total se absoluto: {total_abs} dias úteis | total se intervalo: {total_int} dias úteis")
        for p in passos:
            print(f"      {p.order:>3}  dia {p.day_offset:>3}  {p.activity_type:<10} {p.title}")


def conferir_amostra(db, quantidade, template_id):
    consulta = db.query(CardCadence)
    if template_id:
        consulta = consulta.filter(CardCadence.template_id == template_id)
    cadencias = consulta.order_by(CardCadence.id.desc()).limit(quantidade).all()

    print("\n" + "=" * 78)
    print(f"2) AMOSTRA: {len(cadencias)} cadência(s) mais recentes")
    print("=" * 78)
    print("   desvio = vencimento real − (início + day_offset em dias úteis), em dias úteis.")
    print("   Desvio 0 em tudo → as tarefas caem no dia absoluto do template.")
    print("   Desvio crescendo passo a passo → o day_offset é somado a partir da")
    print("   conclusão do passo anterior e as tarefas escorregam.")

    desvios = []
    for c in cadencias:
        passos = sorted(c.template.steps, key=lambda s: s.order)
        tarefas = (
            db.query(CardTask)
            .filter(CardTask.card_cadence_id == c.id)
            .order_by(CardTask.id.asc())
            .all()
        )
        print(f"\n  cadência {c.id} · card {c.card_id} · template [{c.template_id}] {c.template.name} · "
              f"{c.status} · passo atual {c.current_step_order} · início {c.started_at:%d/%m/%Y %H:%M}")
        if not tarefas:
            print("    (sem tarefas ligadas)")
            continue
        # As tarefas nascem uma por passo, na ordem: a i-ésima tarefa é do i-ésimo passo.
        for i, t in enumerate(tarefas):
            if i >= len(passos):
                print(f"    tarefa {t.id}: além do número de passos do template (template editado?)")
                continue
            p = passos[i]
            if t.due_date is None:
                print(f"    passo {p.order:>3} dia {p.day_offset:>3}  tarefa {t.id} sem vencimento")
                continue
            esperado = _add_business_days(c.started_at, p.day_offset).date()
            real = t.due_date.date()
            desvio = _dias_uteis(esperado, real)
            desvios.append(desvio)
            situacao = "feita" if t.is_completed else "aberta"
            aviso = "" if t.title == p.title else f"  (título da tarefa: {t.title!r})"
            print(f"    passo {p.order:>3} dia {p.day_offset:>3}  esperado {esperado:%d/%m} real {real:%d/%m} "
                  f"desvio {desvio:+d}  criada {t.created_at:%d/%m %H:%M}  {situacao}{aviso}")

    print("\n" + "=" * 78)
    if desvios:
        zerados = sum(1 for d in desvios if d == 0)
        atrasados = sum(1 for d in desvios if d > 0)
        print(f"RESUMO: {len(desvios)} tarefas com vencimento · desvio 0 em {zerados} · "
              f"depois do dia absoluto em {atrasados} · maior desvio {max(desvios):+d} · "
              f"média {sum(desvios) / len(desvios):+.1f} dias úteis")
    else:
        print("RESUMO: nenhuma tarefa de cadência com vencimento na amostra.")


def main():
    parser = argparse.ArgumentParser(description="Diagnóstico (só leitura) do day_offset das cadências.")
    parser.add_argument("--amostra", type=int, default=30, help="Quantas cadências recentes conferir (padrão 30)")
    parser.add_argument("--template", type=int, default=None, help="Só este template (id)")
    args = parser.parse_args()

    db = SessionLocal()
    try:
        db.execute(text("SET TRANSACTION READ ONLY"))
        listar_templates(db, args.template)
        conferir_amostra(db, args.amostra, args.template)
    finally:
        db.rollback()
        db.close()


if __name__ == "__main__":
    main()
```

- [ ] **Step 2: Conferir que o script compila (sem conectar)**

Run: `export MSYS_NO_PATHCONV=1; docker exec -w /app hsgrowth-api-local python -m py_compile scripts/diagnostico_day_offset_cadencias.py`
Expected: nenhuma saída (só compila; não importa `app` nem abre conexão).

- [ ] **Step 3: Commit** (perguntar antes)

```bash
git add backend/scripts/diagnostico_day_offset_cadencias.py
git commit -F - <<'EOF'
chore(playbook): script so leitura para medir o day_offset das cadencias

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

- [ ] **Step 4: Rodar a medição — quem roda é o USUÁRIO**

Opção padrão: o usuário roda no **console da API de produção** (Easypanel), depois do deploy que levar o script (ou colando o arquivo em `/app/scripts/`):
`python scripts/diagnostico_day_offset_cadencias.py`
(e, se quiser mais casos, `--amostra 80`).

Opção alternativa, **só com autorização explícita do usuário** e com a porta do banco respondendo: Claude roda no container local, que aponta para o banco de produção (o script é só leitura, em transação `READ ONLY`):
`export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python scripts/diagnostico_day_offset_cadencias.py`

Expected: seção "1) TEMPLATES ATIVOS" com os `day_offsets` de cada template e o veredito "não-decrescente: SIM/NÃO"; seção "2) AMOSTRA" com o desvio por tarefa e uma linha "RESUMO".

Pedir ao usuário que cole a saída na conversa.

- [ ] **Step 5: PARAR e decidir com o usuário**

**Não seguir para a Task 2 sem esta decisão.** Apresentar ao usuário a saída e as opções:

- **(A) `"absoluto"`** — os templates têm sequência não-decrescente (ex.: `[1, 1, 3, 3, 5, 7, …]`), "dia N" do documento da Klose.
  - `dia` de cada passo = `day_offset`.
  - `total_dias` = maior `day_offset`.
- **(B) `"relativo"`** — a sequência sobe e desce (ex.: `[1, 2, 1, 1, 2]`): cada número é o intervalo desde o passo anterior, com `1` = mesmo dia (é como `_add_business_days` trata o `1`).
  - `dia` do passo *k* = `dia(k−1) + day_offset(k) − 1`, começando em `dia(1) = day_offset(1)`.
  - `total_dias` = `1 + Σ(day_offset − 1)` = dia do último passo.
- **(C) mostrar só "passo X de N"** — se os templates estiverem misturados e nenhuma leitura servir para todos. Fica `MODO_DAY_OFFSET` em qualquer valor (o backend segue mandando os campos) e, na Task 5, usa-se a variante da linha da cadência sem "dia útil" (indicada lá).

Nas três opções, **`dia_util` (hoje) é igual**: dias úteis entre `card_cadences.started_at` e hoje, +1 (início = dia 1; início no fim de semana → a segunda é o dia 1). Isso não depende de como o template foi cadastrado.

Registrar a decisão na linha "Decisão da Task 1" no topo deste plano e no `projeto-pendencias.md` da memória.

**Observação para o usuário (fora deste plano):** se der (A), as tarefas da cadência estão **escorregando** — cada passo é agendado a partir da conclusão do anterior, e não do início. Corrigir `_create_task_for_step` para usar `started_at` é uma decisão separada (muda o comportamento de todas as cadências em andamento) e **não** entra neste pacote; o painel só mostra o plano do template contra o dia útil real.

---

### Task 2: Conta da cadência (funções puras)

**Files:**
- Create: `backend/app/services/playbook/cadencia_painel.py`
- Create: `backend/tests/unit/test_painel_cadencia.py`

- [ ] **Step 0: Conferir o pré-requisito do Pacote 2**

Run: `grep -n "def dias_uteis_entre" backend/app/utils/business_days.py`
Expected: uma linha com `def dias_uteis_entre(`. Se não houver, **parar**: o Pacote 2 ainda não foi implementado.

- [ ] **Step 1: Escrever os testes que falham**

Criar `backend/tests/unit/test_painel_cadencia.py`:

```python
"""
Playbook no CRM (Vendas) — Pacote 4: cadência e próximo passo no painel da etapa.
"""
from datetime import date, datetime
from types import SimpleNamespace

import pytest

from app.models.card_task import TaskType
from app.services.playbook import cadencia_painel as cp
from app.utils.business_days import dias_uteis_entre

# Semana de referência: 14/12/2026 é segunda-feira.
SEX, SAB, DOM = date(2026, 12, 11), date(2026, 12, 12), date(2026, 12, 13)
SEG, TER, QUA = date(2026, 12, 14), date(2026, 12, 15), date(2026, 12, 16)


def _passos(*offsets):
    return [
        SimpleNamespace(order=i + 1, day_offset=d, activity_type="call",
                        title=f"Passo {i + 1}", description=f"Texto {i + 1}")
        for i, d in enumerate(offsets)
    ]


class TestContratoDiasUteis:
    """Trava o contrato assumido de dias_uteis_entre (Pacote 2): intervalo (inicio, fim]."""

    def test_dias_uteis_entre(self):
        assert dias_uteis_entre(SEG, SEG) == 0
        assert dias_uteis_entre(SEG, QUA) == 2
        assert dias_uteis_entre(SEX, SEG) == 1
        assert dias_uteis_entre(SAB, SEG) == 1


class TestDiaUtil:

    @pytest.mark.parametrize("inicio,hoje,esperado", [
        (SEG, SEG, 1),
        (SEG, QUA, 3),
        (SEX, SEG, 2),
        (SAB, SEG, 1),  # começou no sábado: a segunda é o dia 1
        (SAB, DOM, 1),
        (datetime(2026, 12, 14, 18, 30), QUA, 3),  # started_at vem como datetime
    ])
    def test_dia_util_desde(self, inicio, hoje, esperado):
        assert cp.dia_util_desde(inicio, hoje) == esperado


class TestSituacaoECanal:

    def test_feito_atual_a_fazer(self):
        assert [cp.situacao_do_passo(o, 3) for o in (1, 2, 3, 4, 5)] == [
            "feito", "feito", "atual", "a_fazer", "a_fazer",
        ]

    def test_rotulo_canal(self):
        assert cp.rotulo_canal("call") == "Ligação"
        assert cp.rotulo_canal(TaskType.WHATSAPP) == "WhatsApp"
        assert cp.rotulo_canal("sms") == "sms"
        assert cp.rotulo_canal(None) == "Atividade"


class TestPosicao:

    def test_absoluto(self):
        cad = SimpleNamespace(started_at=datetime(2026, 12, 11, 9, 0))  # sexta
        pos = cp.posicao_na_cadencia(cad, _passos(1, 1, 3, 5, 7), SEG, modo="absoluto")
        assert pos.dia_do_passo == {1: 1, 2: 1, 3: 3, 4: 5, 5: 7}
        assert pos.total_dias == 7
        assert pos.dia_util == 2

    def test_relativo(self):
        cad = SimpleNamespace(started_at=datetime(2026, 12, 14, 9, 0))
        pos = cp.posicao_na_cadencia(cad, _passos(1, 1, 3, 1, 2), QUA, modo="relativo")
        assert pos.dia_do_passo == {1: 1, 2: 1, 3: 3, 4: 3, 5: 4}
        assert pos.total_dias == 4
        assert pos.dia_util == 3

    def test_atrasado_passa_do_total_sem_cortar(self):
        cad = SimpleNamespace(started_at=datetime(2026, 12, 1, 9, 0))  # terça
        pos = cp.posicao_na_cadencia(cad, _passos(1, 2, 3), SEG, modo="absoluto")
        assert pos.total_dias == 3
        assert pos.dia_util == 10

    def test_modo_invalido(self):
        cad = SimpleNamespace(started_at=datetime(2026, 12, 14, 9, 0))
        with pytest.raises(ValueError):
            cp.posicao_na_cadencia(cad, _passos(1), SEG, modo="outro")

    def test_sem_modo_usa_a_constante(self, monkeypatch):
        cad = SimpleNamespace(started_at=datetime(2026, 12, 14, 9, 0))
        monkeypatch.setattr(cp, "MODO_DAY_OFFSET", "relativo")
        assert cp.posicao_na_cadencia(cad, _passos(2, 2), SEG).total_dias == 3
        monkeypatch.setattr(cp, "MODO_DAY_OFFSET", "absoluto")
        assert cp.posicao_na_cadencia(cad, _passos(2, 2), SEG).total_dias == 2

    def test_constante_decidida_e_valida(self):
        assert cp.MODO_DAY_OFFSET in ("absoluto", "relativo")
```

**Se o teste `TestContratoDiasUteis` falhar** por o Pacote 2 ter definido `dias_uteis_entre` de outro jeito (ex.: inclui o dia do início, ou recebe `datetime`): corrigir as asserções desse teste para o contrato real **e** ajustar só o corpo de `dia_util_desde` (Step 3) até `TestDiaUtil` passar como está escrito. `TestDiaUtil` é o comportamento que o painel precisa.

- [ ] **Step 2: Rodar e ver falhar**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_painel_cadencia.py -q -p no:cacheprovider`
Expected: FAIL — `ImportError: cannot import name 'cadencia_painel' from 'app.services.playbook'`

- [ ] **Step 3: Criar o módulo com a conta**

`backend/app/services/playbook/cadencia_painel.py` (usar em `MODO_DAY_OFFSET` o valor decidido na Task 1):

```python
"""
Painel da etapa (Playbook no CRM, Vendas) — Pacote 4: cadência e próximo passo.

Monta, para o card, a linha "Cadência X · passo N de M · dia útil D de T", a
sequência dos passos do template (feito / atual / a fazer) e o "Próximo passo":
cadência ativa → atividade aberta mais próxima → resumo da etapa.

Só lê. Não muda como as tarefas da cadência são agendadas (cadence_service).
"""
from dataclasses import dataclass
from datetime import date, datetime
from typing import Dict, Iterable, Optional, Union

from app.utils.business_days import dias_uteis_entre

# Como ler cadence_steps.day_offset — decidido com o usuário na Task 1 do plano
# docs/superpowers/plans/2026-12-14-playbook-pacote-4-cadencia.md, depois de
# medir os templates reais (scripts/diagnostico_day_offset_cadencias.py):
#   "absoluto": day_offset = dia útil da cadência em que o passo cai (1, 3, 5…).
#   "relativo": day_offset = intervalo desde o passo anterior (1 = mesmo dia),
#               que é como o cadence_service agenda as tarefas hoje.
MODO_DAY_OFFSET = "absoluto"

MODOS = ("absoluto", "relativo")

ROTULOS_CANAL = {
    "call": "Ligação",
    "ligacao": "Ligação",
    "email": "E-mail",
    "whatsapp": "WhatsApp",
    "linkedin": "LinkedIn",
    "task": "Tarefa",
    "tarefa": "Tarefa",
    "meeting": "Reunião",
    "reuniao": "Reunião",
    "follow_up": "Follow Up",
    "deadline": "Prazo",
    "lunch": "Almoço",
    "other": "Outro",
}


def rotulo_canal(tipo) -> str:
    """'call' / TaskType.CALL → 'Ligação'. Tipo desconhecido volta como veio; vazio vira 'Atividade'."""
    valor = str(getattr(tipo, "value", tipo) or "").strip()
    if not valor:
        return "Atividade"
    return ROTULOS_CANAL.get(valor.lower(), valor)


def _como_data(valor: Union[date, datetime]) -> date:
    return valor.date() if isinstance(valor, datetime) else valor


def dia_util_desde(inicio: Union[date, datetime], hoje: Union[date, datetime]) -> int:
    """
    Dia útil da cadência hoje. O dia do início é o dia 1; se a cadência começou
    no fim de semana, a segunda seguinte é o dia 1. Nunca menos que 1 e sem teto:
    passar do total mostra que a cadência está atrasada.
    """
    inicio_d, hoje_d = _como_data(inicio), _como_data(hoje)
    dia = dias_uteis_entre(inicio_d, hoje_d) + (1 if inicio_d.weekday() < 5 else 0)
    return max(dia, 1)


def situacao_do_passo(ordem: int, passo_atual: int) -> str:
    if ordem < passo_atual:
        return "feito"
    if ordem == passo_atual:
        return "atual"
    return "a_fazer"


@dataclass
class PosicaoCadencia:
    dia_do_passo: Dict[int, int]  # ordem do passo → dia útil planejado
    dia_util: int                 # dia útil de hoje
    total_dias: int               # dia útil do último passo


def posicao_na_cadencia(card_cadence, passos: Iterable, hoje: Union[date, datetime],
                        modo: Optional[str] = None) -> PosicaoCadencia:
    """
    Onde a cadência está. `card_cadence` precisa de `started_at`; cada passo, de
    `order` e `day_offset`. `modo` vazio usa MODO_DAY_OFFSET.
    """
    modo = modo or MODO_DAY_OFFSET
    if modo not in MODOS:
        raise ValueError(f"MODO_DAY_OFFSET inválido: {modo!r}")

    ordenados = sorted(passos, key=lambda p: p.order)
    dia_do_passo: Dict[int, int] = {}
    if modo == "absoluto":
        for p in ordenados:
            dia_do_passo[p.order] = max(p.day_offset, 1)
    else:
        dia = 1
        for p in ordenados:
            dia += max(p.day_offset, 1) - 1
            dia_do_passo[p.order] = dia

    return PosicaoCadencia(
        dia_do_passo=dia_do_passo,
        dia_util=dia_util_desde(card_cadence.started_at, hoje),
        total_dias=max(dia_do_passo.values(), default=0),
    )
```

- [ ] **Step 4: Rodar e ver passar**

Run: o mesmo comando do Step 2.
Expected: `15 passed`

- [ ] **Step 5: Commit** (perguntar antes)

```bash
git add backend/app/services/playbook/cadencia_painel.py backend/tests/unit/test_painel_cadencia.py
git commit -F - <<'EOF'
feat(playbook): conta do passo e do dia util da cadencia no painel da etapa

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 3: Schemas, repository e montagem de `cadencia` + `proximo_passo`

**Files:**
- Modify: `backend/app/schemas/guia_etapa.py` (classes novas logo antes de `class GuiaEtapaResponse(GuiaEtapaDados):`)
- Create: `backend/app/repositories/painel_cadencia_repository.py`
- Modify: `backend/app/services/playbook/cadencia_painel.py` (imports no topo; função `painel_do_card` no fim)
- Test: `backend/tests/unit/test_painel_cadencia.py` (acrescentar)

- [ ] **Step 1: Escrever os testes que falham**

Acrescentar no fim de `backend/tests/unit/test_painel_cadencia.py`:

```python
from app.models.cadence import CadenceStep, CadenceTemplate, CardCadence
from app.models.card_task import CardTask
from tests.unit.test_card_pessoas import listas, _card  # noqa: F401  (fixture e helper)

_TIPOS = ["email", "call", "whatsapp", "linkedin"]


def _template(db, offsets=(1, 3, 5), nome="Cadência Outbound"):
    t = CadenceTemplate(name=nome, is_active=True)
    db.add(t)
    db.flush()
    for i, d in enumerate(offsets):
        db.add(CadenceStep(
            template_id=t.id, order=i + 1, day_offset=d, activity_type=_TIPOS[i % 4],
            title=f"Passo {i + 1}", description=f"Mensagem do passo {i + 1}", priority="normal",
        ))
    db.commit()
    db.refresh(t)
    return t


def _cadencia(db, card, template, passo=1, status="active", inicio=datetime(2026, 12, 14, 9, 0)):
    c = CardCadence(card_id=card.id, template_id=template.id, status=status,
                    current_step_order=passo, started_at=inicio)
    db.add(c)
    db.commit()
    return c


def _tarefa(db, card, titulo, vence, tipo=TaskType.CALL, cadencia=None, concluida=False, cancelada=False):
    t = CardTask(card_id=card.id, title=titulo, task_type=tipo, due_date=vence,
                 card_cadence_id=cadencia.id if cadencia else None,
                 is_completed=concluida, is_cancelled=cancelada)
    db.add(t)
    db.commit()
    return t


class TestPainelDoCard:

    def test_cadencia_ativa_monta_passos_e_manda_no_proximo_passo(self, db, listas, monkeypatch):
        monkeypatch.setattr(cp, "MODO_DAY_OFFSET", "absoluto")
        card = _card(db, listas["prospeccao"][1])
        tpl = _template(db, offsets=(1, 3, 5))
        cad = _cadencia(db, card, tpl, passo=2)
        _tarefa(db, card, "Reunião antiga", datetime(2026, 12, 10, 9, 0))  # vence antes, mas a cadência manda
        _tarefa(db, card, "Passo 1", datetime(2026, 12, 14, 9, 0), cadencia=cad, concluida=True)
        pendente = _tarefa(db, card, "Passo 2", datetime(2026, 12, 16, 9, 0), cadencia=cad)

        cadencia, proximo = cp.painel_do_card(db, card.id, "Resumo da etapa", hoje=QUA)

        assert cadencia.nome == "Cadência Outbound"
        assert (cadencia.passo_atual, cadencia.total_passos) == (2, 3)
        assert (cadencia.dia_util, cadencia.total_dias) == (3, 5)
        assert [p.situacao for p in cadencia.passos] == ["feito", "atual", "a_fazer"]
        assert [p.dia for p in cadencia.passos] == [1, 3, 5]
        assert cadencia.passos[1].canal == "Ligação"
        assert cadencia.passos[0].descricao == "Mensagem do passo 1"
        assert proximo.origem == "cadencia"
        assert proximo.texto == "Dia 3 · Ligação · Passo 2"
        assert proximo.data == pendente.due_date

    def test_sem_cadencia_usa_a_atividade_aberta_mais_proxima(self, db, listas):
        card = _card(db, listas["prospeccao"][1])
        _tarefa(db, card, "Sem data", None)
        _tarefa(db, card, "Mais tarde", datetime(2026, 12, 20, 9, 0))
        _tarefa(db, card, "Atrasada", datetime(2026, 12, 10, 9, 0), tipo=TaskType.WHATSAPP)
        _tarefa(db, card, "Já feita", datetime(2026, 12, 1, 9, 0), concluida=True)
        _tarefa(db, card, "Cancelada", datetime(2026, 12, 2, 9, 0), cancelada=True)

        cadencia, proximo = cp.painel_do_card(db, card.id, "Resumo da etapa", hoje=QUA)

        assert cadencia is None
        assert proximo.origem == "atividade"
        assert proximo.texto == "WhatsApp · Atrasada"
        assert proximo.data == datetime(2026, 12, 10, 9, 0)

    def test_cadencia_pausada_ou_concluida_nao_aparece(self, db, listas):
        card = _card(db, listas["prospeccao"][1])
        tpl = _template(db)
        _cadencia(db, card, tpl, status="completed")
        _cadencia(db, card, tpl, status="paused")

        cadencia, proximo = cp.painel_do_card(db, card.id, "Resumo da etapa", hoje=QUA)

        assert cadencia is None
        assert (proximo.origem, proximo.texto, proximo.data) == ("guia", "Resumo da etapa", None)

    def test_sem_nada_usa_o_resumo_da_etapa(self, db, listas):
        card = _card(db, listas["aquisicao"][1])
        cadencia, proximo = cp.painel_do_card(db, card.id, "Registre o que saiu da reunião.", hoje=QUA)
        assert cadencia is None
        assert proximo.origem == "guia"
        assert proximo.texto == "Registre o que saiu da reunião."

    def test_passo_atual_fora_do_template_cai_para_a_atividade(self, db, listas):
        card = _card(db, listas["prospeccao"][1])
        tpl = _template(db, offsets=(1, 3, 5))
        _cadencia(db, card, tpl, passo=9)  # template encolheu depois de iniciada
        _tarefa(db, card, "Ligar de novo", datetime(2026, 12, 20, 9, 0))

        cadencia, proximo = cp.painel_do_card(db, card.id, "Resumo", hoje=QUA)

        assert [p.situacao for p in cadencia.passos] == ["feito", "feito", "feito"]
        assert proximo.origem == "atividade"
        assert proximo.texto == "Ligação · Ligar de novo"
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_painel_cadencia.py -q -p no:cacheprovider`
Expected: FAIL — 5 testes de `TestPainelDoCard` com `AttributeError: module 'app.services.playbook.cadencia_painel' has no attribute 'painel_do_card'`; os 15 da Task 2 passam.

- [ ] **Step 3: Schemas**

Em `backend/app/schemas/guia_etapa.py`, logo **antes** de `class GuiaEtapaResponse(GuiaEtapaDados):` (os imports `datetime`, `List`, `Literal`, `Optional`, `BaseModel`, `Field` já existem desde o Pacote 1):

```python
class PassoCadenciaPainel(BaseModel):
    """Um passo do template da cadência, como aparece no painel."""
    ordem: int
    dia: int = Field(..., description="Dia útil da cadência em que o passo cai")
    canal: str = Field(..., description="Tipo de atividade em português (Ligação, E-mail…)")
    titulo: str
    descricao: Optional[str] = None
    situacao: Literal["feito", "atual", "a_fazer"]


class CadenciaPainel(BaseModel):
    """Cadência ATIVA do card (pausada, concluída ou cancelada não aparece)."""
    nome: str
    passo_atual: int
    total_passos: int
    dia_util: int = Field(..., description="Dia útil de hoje desde o início (início = 1)")
    total_dias: int
    passos: List[PassoCadenciaPainel]


class ProximoPasso(BaseModel):
    """Primeira linha do painel: cadência ativa → atividade aberta → resumo da etapa."""
    origem: Literal["cadencia", "atividade", "guia"]
    texto: str
    data: Optional[datetime] = Field(None, description="Vencimento da tarefa (UTC); vazio quando origem = guia")
```

- [ ] **Step 4: Repository**

`backend/app/repositories/painel_cadencia_repository.py`:

```python
"""
Consultas do painel da etapa (Pacote 4): cadência ativa e atividades abertas do card.
Só leitura.
"""
from typing import Optional

from sqlalchemy.orm import Session

from app.models.cadence import CardCadence
from app.models.card_task import CardTask


class PainelCadenciaRepository:

    def __init__(self, db: Session):
        self.db = db

    def cadencia_ativa(self, card_id: int) -> Optional[CardCadence]:
        """Só status 'active'. Pausada, concluída e cancelada ficam de fora do painel."""
        return (
            self.db.query(CardCadence)
            .filter(CardCadence.card_id == card_id, CardCadence.status == CardCadence.STATUS_ACTIVE)
            .order_by(CardCadence.id.desc())
            .first()
        )

    def tarefa_pendente_da_cadencia(self, card_cadence_id: int) -> Optional[CardTask]:
        """A tarefa aberta que a cadência gerou para o passo atual (a mais recente)."""
        return (
            self.db.query(CardTask)
            .filter(
                CardTask.card_cadence_id == card_cadence_id,
                CardTask.is_completed == False,  # noqa: E712
                CardTask.is_cancelled == False,  # noqa: E712
            )
            .order_by(CardTask.id.desc())
            .first()
        )

    def atividade_aberta_mais_proxima(self, card_id: int) -> Optional[CardTask]:
        """Atividade não concluída e não cancelada que vence primeiro; sem data vai para o fim."""
        return (
            self.db.query(CardTask)
            .filter(
                CardTask.card_id == card_id,
                CardTask.is_completed == False,  # noqa: E712
                CardTask.is_cancelled == False,  # noqa: E712
            )
            .order_by(CardTask.due_date.is_(None), CardTask.due_date.asc(), CardTask.id.asc())
            .first()
        )
```

- [ ] **Step 5: Montagem no módulo**

Em `backend/app/services/playbook/cadencia_painel.py`:

1. Trocar o bloco de imports:

```python
from dataclasses import dataclass
from datetime import date, datetime
from typing import Dict, Iterable, Optional, Union

from app.utils.business_days import dias_uteis_entre
```

por:

```python
from dataclasses import dataclass
from datetime import date, datetime, timezone
from typing import Dict, Iterable, Optional, Tuple, Union

from sqlalchemy.orm import Session

from app.repositories.painel_cadencia_repository import PainelCadenciaRepository
from app.schemas.guia_etapa import CadenciaPainel, PassoCadenciaPainel, ProximoPasso
from app.utils.business_days import dias_uteis_entre
```

2. No fim do arquivo:

```python
def _hoje() -> date:
    # Mesmo relógio do restante do backend (UTC), como started_at e due_date.
    return datetime.now(timezone.utc).date()


def painel_do_card(db: Session, card_id: int, resumo: str,
                   hoje: Optional[date] = None) -> Tuple[Optional[CadenciaPainel], ProximoPasso]:
    """
    (cadência ativa do card ou None, próximo passo).

    Próximo passo, nesta ordem:
    1. cadência ativa → passo atual (dia, canal, título) + vencimento da tarefa pendente;
    2. senão → atividade aberta que vence primeiro;
    3. senão → o resumo da etapa (o front mostra o atalho "Iniciar cadência").
    """
    hoje = hoje or _hoje()
    repo = PainelCadenciaRepository(db)
    cadencia: Optional[CadenciaPainel] = None
    proximo: Optional[ProximoPasso] = None

    ativa = repo.cadencia_ativa(card_id)
    if ativa is not None:
        passos = sorted(ativa.template.steps, key=lambda p: p.order)
        pos = posicao_na_cadencia(ativa, passos, hoje)
        cadencia = CadenciaPainel(
            nome=ativa.template.name,
            passo_atual=ativa.current_step_order,
            total_passos=len(passos),
            dia_util=pos.dia_util,
            total_dias=pos.total_dias,
            passos=[
                PassoCadenciaPainel(
                    ordem=p.order,
                    dia=pos.dia_do_passo[p.order],
                    canal=rotulo_canal(p.activity_type),
                    titulo=p.title,
                    descricao=p.description,
                    situacao=situacao_do_passo(p.order, ativa.current_step_order),
                )
                for p in passos
            ],
        )
        atual = next((p for p in cadencia.passos if p.ordem == ativa.current_step_order), None)
        if atual is not None:
            pendente = repo.tarefa_pendente_da_cadencia(ativa.id)
            proximo = ProximoPasso(
                origem="cadencia",
                texto=f"Dia {atual.dia} · {atual.canal} · {atual.titulo}",
                data=pendente.due_date if pendente else None,
            )

    if proximo is None:
        tarefa = repo.atividade_aberta_mais_proxima(card_id)
        if tarefa is not None:
            proximo = ProximoPasso(
                origem="atividade",
                texto=f"{rotulo_canal(tarefa.task_type)} · {tarefa.title}",
                data=tarefa.due_date,
            )

    if proximo is None:
        proximo = ProximoPasso(origem="guia", texto=resumo, data=None)

    return cadencia, proximo
```

- [ ] **Step 6: Rodar e ver passar**

Run: o mesmo comando do Step 2.
Expected: `20 passed`

- [ ] **Step 7: Commit** (perguntar antes)

```bash
git add backend/app/schemas/guia_etapa.py backend/app/repositories/painel_cadencia_repository.py backend/app/services/playbook/cadencia_painel.py backend/tests/unit/test_painel_cadencia.py
git commit -F - <<'EOF'
feat(playbook): cadencia ativa e proximo passo do card no painel da etapa

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 4: Ligar no `GuiaEtapaService` e no endpoint do card

**Files:**
- Modify: `backend/app/schemas/guia_etapa.py` (`GuiaEtapaResponse`, logo depois de `    updated_at: Optional[datetime] = None`)
- Modify: `backend/app/services/guia_etapa_service.py` (import; `guia_do_card`)
- Test: `backend/tests/unit/test_painel_cadencia.py` (acrescentar)

- [ ] **Step 1: Escrever os testes que falham**

Acrescentar no fim de `backend/tests/unit/test_painel_cadencia.py`:

```python
from fastapi.testclient import TestClient

from app.services.guia_etapa_service import GuiaEtapaService


class TestGuiaComCadencia:

    def test_guia_do_card_traz_cadencia_e_proximo_passo(self, db, listas):
        card = _card(db, listas["prospeccao"][1])
        tpl = _template(db, offsets=(1, 3))
        _cadencia(db, card, tpl, passo=1)

        guia = GuiaEtapaService(db).guia_do_card(card)

        assert guia.cadencia.nome == "Cadência Outbound"
        assert guia.cadencia.total_passos == 2
        assert guia.proximo_passo.origem == "cadencia"
        assert guia.proximo_passo.data is None  # nenhuma tarefa pendente ligada

    def test_sem_cadencia_proximo_passo_e_o_resumo(self, db, listas):
        lista = listas["prospeccao"][1]
        card = _card(db, lista)
        svc = GuiaEtapaService(db)

        guia = svc.guia_do_card(card)
        assert guia.cadencia is None
        assert guia.proximo_passo.origem == "guia"
        assert guia.proximo_passo.texto == guia.resumo

        # Configurações › Playbook (sem card) não monta cadência nem próximo passo
        da_lista = svc.guia_da_lista(lista)
        assert da_lista.cadencia is None and da_lista.proximo_passo is None


class TestEndpointCadencia:

    def test_cadencia_so_quando_ativa(self, client: TestClient, admin_headers, db, listas):
        card = _card(db, listas["prospeccao"][1])
        tpl = _template(db, offsets=(1, 3, 5))
        cad = _cadencia(db, card, tpl, passo=1)
        _tarefa(db, card, "Passo 1", datetime(2026, 12, 14, 12, 0), tipo=TaskType.EMAIL, cadencia=cad)

        corpo = client.get(f"/api/v1/cards/{card.id}/guia-etapa", headers=admin_headers).json()
        assert corpo["cadencia"]["nome"] == "Cadência Outbound"
        assert [p["situacao"] for p in corpo["cadencia"]["passos"]] == ["atual", "a_fazer", "a_fazer"]
        assert corpo["proximo_passo"]["origem"] == "cadencia"
        assert corpo["proximo_passo"]["texto"] == "Dia 1 · E-mail · Passo 1"
        assert corpo["proximo_passo"]["data"].startswith("2026-12-14T12:00")

        cad.status = "paused"
        db.commit()

        corpo = client.get(f"/api/v1/cards/{card.id}/guia-etapa", headers=admin_headers).json()
        assert corpo["cadencia"] is None
        assert corpo["proximo_passo"]["origem"] == "atividade"
        assert corpo["proximo_passo"]["texto"] == "E-mail · Passo 1"
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_painel_cadencia.py -q -p no:cacheprovider -k "TestGuiaComCadencia or TestEndpointCadencia"`
Expected: FAIL — `AttributeError: 'GuiaEtapaResponse' object has no attribute 'cadencia'` (e `KeyError: 'cadencia'` no teste do endpoint).

- [ ] **Step 3: Campos na resposta**

Em `backend/app/schemas/guia_etapa.py`, dentro de `GuiaEtapaResponse`, logo depois de `    updated_at: Optional[datetime] = None` (e de qualquer campo que o Pacote 2 tenha posto ali):

```python
    # Pacote 4: só no painel do card (Configurações › Playbook não monta)
    cadencia: Optional[CadenciaPainel] = None
    proximo_passo: Optional[ProximoPasso] = None
```

- [ ] **Step 4: Preencher no service**

Em `backend/app/services/guia_etapa_service.py`:

1. Logo depois de `from app.services.playbook.conteudo_padrao import GUIAS_PADRAO, normalizar_nome_etapa`:

```python
from app.services.playbook.cadencia_painel import painel_do_card
```

2. Em `guia_do_card`, logo depois de `guia.extras = filtrar_extras(guia.extras, card.acquisition_channel)` (e do que o Pacote 2 tenha acrescentado ali), antes do `return guia`:

```python
        guia.cadencia, guia.proximo_passo = painel_do_card(self.db, card.id, guia.resumo)
```

- [ ] **Step 5: Rodar e ver passar**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_painel_cadencia.py -q -p no:cacheprovider`
Expected: `23 passed`

- [ ] **Step 6: Rodar a suíte do painel (não quebrou os Pacotes 1 e 2)**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_guia_etapa.py -q -p no:cacheprovider`
Expected: todos passam.

- [ ] **Step 7: Commit** (perguntar antes)

```bash
git add backend/app/schemas/guia_etapa.py backend/app/services/guia_etapa_service.py backend/tests/unit/test_painel_cadencia.py
git commit -F - <<'EOF'
feat(playbook): guia-etapa do card devolve cadencia e proximo passo

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 5: Próximo passo e cadência no painel (frontend)

**Files:**
- Modify: `frontend/src/services/guiaEtapaService.ts`
- Create: `frontend/src/components/cardDetails/PainelEtapaCadencia.tsx`
- Modify: `frontend/src/components/cardDetails/PainelEtapa.tsx`

- [ ] **Step 1: Tipos**

Em `frontend/src/services/guiaEtapaService.ts`:

1. Logo antes de `export interface GuiaEtapa extends GuiaEtapaDados {`:

```ts
export type SituacaoPasso = "feito" | "atual" | "a_fazer";

export interface PassoCadenciaPainel {
  ordem: number;
  dia: number;
  canal: string;
  titulo: string;
  descricao: string | null;
  situacao: SituacaoPasso;
}

export interface CadenciaPainel {
  nome: string;
  passo_atual: number;
  total_passos: number;
  dia_util: number;
  total_dias: number;
  passos: PassoCadenciaPainel[];
}

export interface ProximoPasso {
  origem: "cadencia" | "atividade" | "guia";
  texto: string;
  data: string | null;
}
```

2. Dentro de `GuiaEtapa`, logo depois de `updated_at: string | null;` (opcionais: a pré-visualização de Configurações usa `GuiaEtapaDados` e não tem esses campos):

```ts
  cadencia?: CadenciaPainel | null;
  proximo_passo?: ProximoPasso | null;
```

- [ ] **Step 2: Peças novas do painel**

`frontend/src/components/cardDetails/PainelEtapaCadencia.tsx`:

```tsx
import { useState } from "react";
import { CalendarClock, ChevronDown, ChevronUp, Copy, ListOrdered, Play } from "lucide-react";
import type { CadenciaPainel, ProximoPasso, SituacaoPasso } from "../../services/guiaEtapaService";
import { formatBrazilDateTime } from "../../utils/timezone";
import { showError, showSuccess } from "../../utils/toast";

/** Painel → CadenceSection: rolar até a seção e abrir o modal "Iniciar Cadência". */
export const EVENTO_INICIAR_CADENCIA = "cadencia:iniciar";
/** CadenceSection → Painel: a cadência mudou (iniciou, pausou, retomou, cancelou). */
export const EVENTO_CADENCIA_MUDOU = "cadencia:mudou";

async function copiarTexto(texto: string) {
  try {
    await navigator.clipboard.writeText(texto);
    showSuccess("Copiado");
  } catch {
    showError("Não foi possível copiar");
  }
}

const SITUACAO: Record<SituacaoPasso, { rotulo: string; classe: string }> = {
  feito: { rotulo: "Feito", classe: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
  atual: { rotulo: "Atual", classe: "bg-blue-500/15 text-blue-600 dark:text-blue-400" },
  a_fazer: { rotulo: "A fazer", classe: "bg-slate-500/15 text-slate-500 dark:text-slate-400" },
};

interface LinhaProximoPassoProps {
  proximo: ProximoPasso;
  onIniciarCadencia?: () => void;
}

/** Primeira linha do painel. Com origem "guia" o resumo já aparece logo abaixo: aqui fica só o atalho. */
export function LinhaProximoPasso({ proximo, onIniciarCadencia }: LinhaProximoPassoProps) {
  if (proximo.origem === "guia") {
    if (!onIniciarCadencia) return null;
    return (
      <div className="flex flex-wrap items-center gap-2 border-b border-blue-200 px-4 py-2 text-sm dark:border-blue-900/60">
        <span className="text-slate-600 dark:text-slate-300">Sem cadência nem atividade aberta neste card.</span>
        <button
          onClick={onIniciarCadencia}
          className="flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
        >
          <Play size={12} /> Iniciar cadência
        </button>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-3 border-b border-blue-200 px-4 py-2 dark:border-blue-900/60">
      <CalendarClock size={18} className="mt-0.5 flex-shrink-0 text-blue-500" />
      <p className="min-w-0 flex-1 text-sm text-slate-700 dark:text-slate-200">
        <span className="font-semibold">Próximo passo:</span> {proximo.texto}
        {proximo.data && (
          <span className="text-slate-500 dark:text-slate-400"> · {formatBrazilDateTime(proximo.data)}</span>
        )}
      </p>
    </div>
  );
}

/** Linha "Cadência X · passo N de M · dia útil D de T"; aberta, a sequência dos passos. */
export function BlocoCadencia({ cadencia }: { cadencia: CadenciaPainel }) {
  const [aberto, setAberto] = useState(false);
  return (
    <div className="border-b border-blue-200 dark:border-blue-900/60">
      <button onClick={() => setAberto(!aberto)} className="flex w-full items-center gap-3 px-4 py-2 text-left">
        <ListOrdered size={18} className="flex-shrink-0 text-emerald-500" />
        <span className="min-w-0 flex-1 text-sm text-slate-700 dark:text-slate-200">
          Cadência <span className="font-semibold">{cadencia.nome}</span> · passo {cadencia.passo_atual} de{" "}
          {cadencia.total_passos} · dia útil {cadencia.dia_util} de {cadencia.total_dias}
        </span>
        <span className="flex flex-shrink-0 items-center gap-1 text-xs text-blue-600 dark:text-blue-400">
          {aberto ? <>Ocultar passos <ChevronUp size={14} /></> : <>Ver passos <ChevronDown size={14} /></>}
        </span>
      </button>

      {aberto && (
        <ol className="space-y-2 px-4 pb-3">
          {cadencia.passos.map((passo) => (
            <li
              key={passo.ordem}
              className={`rounded-md border p-2 ${
                passo.situacao === "atual"
                  ? "border-blue-300 bg-white dark:border-blue-800 dark:bg-slate-900/60"
                  : "border-gray-200 bg-white/70 dark:border-slate-700 dark:bg-slate-900/40"
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${SITUACAO[passo.situacao].classe}`}>
                  {SITUACAO[passo.situacao].rotulo}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Dia {passo.dia} · {passo.canal}
                </span>
                <span className="min-w-0 flex-1 text-sm font-medium text-slate-800 dark:text-slate-100">{passo.titulo}</span>
                {passo.descricao && (
                  <button
                    onClick={() => copiarTexto(passo.descricao ?? "")}
                    className="flex items-center gap-1 rounded border border-gray-200 px-2 py-0.5 text-xs text-slate-600 hover:bg-gray-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <Copy size={12} /> Copiar
                  </button>
                )}
              </div>
              {passo.descricao && (
                <p className="mt-1 whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">{passo.descricao}</p>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
```

**Se a decisão da Task 1 foi (C) "só passo X de N"**, trocar no `BlocoCadencia` as duas linhas

```tsx
          Cadência <span className="font-semibold">{cadencia.nome}</span> · passo {cadencia.passo_atual} de{" "}
          {cadencia.total_passos} · dia útil {cadencia.dia_util} de {cadencia.total_dias}
```

por

```tsx
          Cadência <span className="font-semibold">{cadencia.nome}</span> · passo {cadencia.passo_atual} de{" "}
          {cadencia.total_passos}
```

e, na lista, `Dia {passo.dia} · {passo.canal}` por `{passo.canal}`.

- [ ] **Step 3: Encaixar no `PainelEtapaView`**

Em `frontend/src/components/cardDetails/PainelEtapa.tsx`:

1. Imports — acrescentar `CadenciaPainel` e `ProximoPasso` ao import de `../../services/guiaEtapaService` (no Pacote 1 a linha é `import guiaEtapaService, { GuiaEtapaDados } from "../../services/guiaEtapaService";`; manter o que o Pacote 2 tenha acrescentado), ficando, no caso do Pacote 1:

```tsx
import guiaEtapaService, { CadenciaPainel, GuiaEtapaDados, ProximoPasso } from "../../services/guiaEtapaService";
import { BlocoCadencia, EVENTO_CADENCIA_MUDOU, EVENTO_INICIAR_CADENCIA, LinhaProximoPasso } from "./PainelEtapaCadencia";
```

2. Em `interface PainelEtapaViewProps`, trocar:

```tsx
  aberto: boolean;
  onAlternar: () => void;
}
```

por:

```tsx
  aberto: boolean;
  onAlternar: () => void;
  /** Pacote 4: só no card (a pré-visualização de Configurações não passa). */
  cadencia?: CadenciaPainel | null;
  proximoPasso?: ProximoPasso | null;
  onIniciarCadencia?: () => void;
}
```

3. Acrescentar `cadencia, proximoPasso, onIniciarCadencia` à desestruturação de `PainelEtapaView`. No Pacote 1:

```tsx
export function PainelEtapaView({ etapa, guia, aberto, onAlternar }: PainelEtapaViewProps) {
```

vira:

```tsx
export function PainelEtapaView({ etapa, guia, aberto, onAlternar, cadencia, proximoPasso, onIniciarCadencia }: PainelEtapaViewProps) {
```

4. Logo depois da `<div>` de fora do painel:

```tsx
    <div className="rounded-lg border border-blue-200 bg-blue-50/60 dark:border-blue-900/60 dark:bg-blue-950/30">
```

inserir (antes do `<button onClick={onAlternar} …>`):

```tsx
      {proximoPasso && (
        <LinhaProximoPasso proximo={proximoPasso} onIniciarCadencia={cadencia ? undefined : onIniciarCadencia} />
      )}
      {cadencia && <BlocoCadencia cadencia={cadencia} />}
```

- [ ] **Step 4: Container `PainelEtapa` — recarregar e atalho**

Ainda em `PainelEtapa.tsx`:

1. Em `interface PainelEtapaProps`, logo depois de `  userCreatedAt?: string;`:

```tsx
  /** Muda quando as atividades do card mudam (concluir tarefa avança a cadência). */
  versao?: string;
  /** false para quem só lê o card: sem atalho "Iniciar cadência". */
  podeIniciarCadencia?: boolean;
```

2. Acrescentar `versao, podeIniciarCadencia = false` à desestruturação. No Pacote 1:

```tsx
export default function PainelEtapa({ cardId, listId, userId, userCreatedAt }: PainelEtapaProps) {
```

vira:

```tsx
export default function PainelEtapa({ cardId, listId, userId, userCreatedAt, versao, podeIniciarCadencia = false }: PainelEtapaProps) {
```

3. Logo depois de `const [aberto, setAberto] = useState(() => abertoInicial(userId, userCreatedAt));`:

```tsx
  // A CadenceSection avisa quando inicia/pausa/retoma/cancela: o painel busca de novo.
  const [recarga, setRecarga] = useState(0);
  useEffect(() => {
    const aoMudar = () => setRecarga((n) => n + 1);
    window.addEventListener(EVENTO_CADENCIA_MUDOU, aoMudar);
    return () => window.removeEventListener(EVENTO_CADENCIA_MUDOU, aoMudar);
  }, []);
```

4. No `useEffect` que chama `guiaEtapaService.doCard(cardId)`, trocar as dependências `}, [cardId, listId]);` por:

```tsx
  }, [cardId, listId, versao, recarga]);
```

(se o Pacote 2 acrescentou dependências, manter as dele e somar `versao, recarga`).

5. Logo depois da função `alternar` (antes do `return (` do container):

```tsx
  const irParaCadencia = () => {
    document.getElementById("secao-cadencia")?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.dispatchEvent(new CustomEvent(EVENTO_INICIAR_CADENCIA));
  };
```

6. Na chamada `<PainelEtapaView … />` do container (no Pacote 1: `<PainelEtapaView etapa={guia.etapa} guia={guia} aberto={aberto} onAlternar={alternar} />`), acrescentar as props:

```tsx
        cadencia={guia.cadencia ?? null}
        proximoPasso={guia.proximo_passo ?? null}
        onIniciarCadencia={podeIniciarCadencia ? irParaCadencia : undefined}
```

ficando, no caso do Pacote 1:

```tsx
      <PainelEtapaView
        etapa={guia.etapa}
        guia={guia}
        aberto={aberto}
        onAlternar={alternar}
        cadencia={guia.cadencia ?? null}
        proximoPasso={guia.proximo_passo ?? null}
        onIniciarCadencia={podeIniciarCadencia ? irParaCadencia : undefined}
      />
```

- [ ] **Step 5: Type-check**

Run: `cd frontend && npm run type-check`
Expected: sem erros.

- [ ] **Step 6: Commit** (perguntar antes)

```bash
git add frontend/src/services/guiaEtapaService.ts frontend/src/components/cardDetails/PainelEtapaCadencia.tsx frontend/src/components/cardDetails/PainelEtapa.tsx
git commit -F - <<'EOF'
feat(playbook): proximo passo e sequencia da cadencia no painel da etapa

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 6: Atalho "Iniciar cadência" e recarga do painel

**Files:**
- Modify: `frontend/src/components/cardDetails/CadenceSection.tsx`
- Modify: `frontend/src/pages/CardDetails.tsx` (montagem do `PainelEtapa` feita no Pacote 1, logo depois de `<div className="px-6 pb-6 pt-0 sm:min-h-full">`)

A `CadenceSection` fica na coluna esquerda (`CardDetails.tsx:1150`, `<CadenceSection cardId={card.id} readOnly={isReadOnly} onUpdate={loadCardData} />`) e o painel na coluna direita. Em vez de puxar o estado da cadência para o `CardDetails`, o atalho rola até a seção (por `id`) e dispara um evento que a própria seção escuta para abrir o modal que ela já tem.

- [ ] **Step 1: `CadenceSection` — id, escuta do atalho e aviso ao painel**

Em `frontend/src/components/cardDetails/CadenceSection.tsx`:

1. Logo depois de `import { useConfirm } from "../../contexts/ConfirmContext";`:

```tsx
import { EVENTO_CADENCIA_MUDOU, EVENTO_INICIAR_CADENCIA } from "./PainelEtapaCadencia";

/** Avisa o painel da etapa (Playbook) para buscar de novo a cadência. */
const avisarPainel = () => window.dispatchEvent(new CustomEvent(EVENTO_CADENCIA_MUDOU));
```

2. Logo antes de `  // ── Actions ─────────────────────────────────────────────────────────────────` (depois de `openStartModal`):

```tsx
  // Atalho "Iniciar cadência" do painel da etapa: abre a seção e o modal.
  useEffect(() => {
    const aoPedirInicio = () => {
      setIsExpanded(true);
      if (!readOnly) openStartModal();
    };
    window.addEventListener(EVENTO_INICIAR_CADENCIA, aoPedirInicio);
    return () => window.removeEventListener(EVENTO_INICIAR_CADENCIA, aoPedirInicio);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardId, readOnly]);
```

3. Avisar o painel depois de cada ação que muda a cadência — acrescentar `avisarPainel();` logo depois de cada uma destas linhas:
   - `      showSuccess("Cadência iniciada!");`
   - `      showSuccess("Cadência pausada. A próxima atividade não será criada automaticamente.");`
   - `      showSuccess("Cadência retomada! A próxima atividade foi criada.");`
   - `      showSuccess("Cadência cancelada.");`

4. Dar `id` à `<div>` de fora da seção. Trocar:

```tsx
    <div className="rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800/50">
```

por:

```tsx
    <div id="secao-cadencia" className="rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800/50">
```

- [ ] **Step 2: `CardDetails` — props novas do painel**

Em `frontend/src/pages/CardDetails.tsx`, na montagem do `PainelEtapa` feita pelo Pacote 1, trocar:

```tsx
                userCreatedAt={currentUser?.created_at}
              />
```

por:

```tsx
                userCreatedAt={currentUser?.created_at}
                versao={(card.pending_tasks || []).map((t) => t.id).join(",")}
                podeIniciarCadencia={!isReadOnly}
              />
```

(`card.pending_tasks` é `any[]` em `frontend/src/types/index.ts:171` e é recarregado por `loadCardData` quando uma atividade é concluída; `isReadOnly` está em `CardDetails.tsx:644`.)

- [ ] **Step 3: Type-check**

Run: `cd frontend && npm run type-check`
Expected: sem erros.

- [ ] **Step 4: Commit** (perguntar antes)

```bash
git add frontend/src/components/cardDetails/CadenceSection.tsx frontend/src/pages/CardDetails.tsx
git commit -F - <<'EOF'
feat(playbook): atalho Iniciar cadencia no painel e recarga ao mudar a cadencia

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 7: Release

**Files:** `CHANGELOG.md`, `frontend/src/components/common/ChangelogModal.tsx`, `frontend/src/layouts/MainLayout.tsx`

- [ ] **Step 1: Versão**

Usar a próxima versão livre depois dos Pacotes 1–3 (conferir o topo de `CHANGELOG.md`; se os Pacotes 1, 2 e 3 saíram como 1.11.43–1.11.45, esta é **1.11.46**). Atualizar os 3 lugares:

`CHANGELOG.md`, acima da última versão:
```markdown
## [1.11.46] — dd/mm/aaaa

### Adicionado
- **Painel da etapa — próximo passo e cadência:** a primeira linha do painel mostra o próximo
  passo do card (o passo atual da cadência, com a data da tarefa; sem cadência, a atividade
  aberta que vence primeiro). Com cadência ativa, uma linha mostra "Cadência X · passo N de M ·
  dia útil D de T" e, aberta, a sequência dos passos (feito, atual, a fazer) com botão Copiar na
  descrição. Sem cadência nem atividade aberta, atalho "Iniciar cadência".
```
`ChangelogModal.tsx`, no topo do array `CHANGELOG`:
```tsx
  {
    version: "1.11.46",
    date: "dd/mm/aaaa",
    entries: [
      { type: "feature", text: "Painel da etapa: próximo passo do card e a sequência da cadência ativa (passo, dia útil e botão Copiar)." },
      { type: "feature", text: "Painel da etapa: atalho \"Iniciar cadência\" quando o card não tem cadência nem atividade aberta." },
    ],
  },
```
`MainLayout.tsx`: `HSGrowth CRM v1.11.45` → `HSGrowth CRM v1.11.46`.

- [ ] **Step 2: Verificação final**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_painel_cadencia.py tests/unit/test_guia_etapa.py -q -p no:cacheprovider`
Expected: todos passam.
Run: `cd frontend && npm run type-check` → sem erros.

- [ ] **Step 3: Commit** (perguntar antes)

```bash
git add CHANGELOG.md frontend/src/components/common/ChangelogModal.tsx frontend/src/layouts/MainLayout.tsx
git commit -F - <<'EOF'
chore(release): v1.11.46

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

## Deploy (feito pelo usuário)

**Sem migration** neste pacote (só leitura de `cadence_templates`, `cadence_steps`, `card_cadences` e `card_tasks`, que já existem).

1. Push da branch + PR para a `main`; merge pelo usuário.
2. **Homo:** deploy da API → deploy do front (CACHEBUST).
3. Teste no homo (Claude pelo Chrome; iniciar/pausar cadência só num card de teste):
   - card de Prospecção com cadência ativa: linha "Cadência … · passo … · dia útil …", passos com Feito/Atual/A fazer, Copiar na descrição, "Próximo passo" com a data da tarefa;
   - concluir a tarefa do passo atual: o painel avança para o passo seguinte sem recarregar a página;
   - pausar a cadência: a linha da cadência some e o próximo passo vira a atividade aberta;
   - card sem cadência e sem atividade: atalho "Iniciar cadência" rola até a seção Cadência e abre o modal; com viewer, o atalho não aparece;
   - Configurações › Playbook: a pré-visualização continua igual (sem cadência nem próximo passo).
4. **Produção:** mesma ordem (API → front).

---

## Self-review

**Cobertura da spec (Pacote 4):**

| Spec | Onde |
|---|---|
| 4.1 linha recolhida "Cadência X · passo N de M · dia útil D de T" | Task 5 (`BlocoCadencia`), dados da Task 3 |
| 4.1 sequência completa com feito/atual/a fazer e Copiar na descrição | Task 2 (`situacao_do_passo`), Task 3, Task 5 |
| 4.1 próximo passo: cadência → atividade → resumo + "Iniciar cadência" | Task 3 (`painel_do_card`), Task 5 (`LinhaProximoPasso`), Task 6 (atalho) |
| 4.1 só cadência **ativa** | `PainelCadenciaRepository.cadencia_ativa`; testes de pausada/concluída (Task 3) e endpoint (Task 4) |
| 4.2 dia útil e "de N" | Task 2 (`dia_util_desde`, `posicao_na_cadencia` com os dois modos) |
| 4.2 / Pontos em aberto 4: medir antes de decidir | Task 1 (script + PARADA) |
| 4.3 campos `cadencia` e `proximo_passo` no `GET /cards/{id}/guia-etapa` | Task 4 |
| 4.3 testes de situação, dia útil e ordem do próximo passo | Tasks 2, 3 e 4 (23 testes) |

**Consistência de nomes:** `MODO_DAY_OFFSET`, `posicao_na_cadencia`, `dia_util_desde`, `situacao_do_passo`, `rotulo_canal`, `painel_do_card` (módulo `cadencia_painel`); `PainelCadenciaRepository` (`cadencia_ativa`, `tarefa_pendente_da_cadencia`, `atividade_aberta_mais_proxima`); schemas `PassoCadenciaPainel`, `CadenciaPainel`, `ProximoPasso`; campos JSON `cadencia`, `proximo_passo`, `passos[].situacao` em `feito|atual|a_fazer`; eventos `cadencia:iniciar` / `cadencia:mudou` só pelas constantes de `PainelEtapaCadencia.tsx`; `id="secao-cadencia"`.

**Campos reais conferidos:** `CardTask.due_date`, `task_type` (`TaskType`), `title`, `is_completed`, `is_cancelled`, `card_cadence_id` (`backend/app/models/card_task.py:61-80,147`); `CardCadence.status`/`STATUS_ACTIVE`/`current_step_order`/`started_at`/`template` (`backend/app/models/cadence.py:70-87`); `CadenceTemplate.steps` ordenado por `order` (linha 32).

**Riscos e limites:**
- Dependência do Pacote 2 (`dias_uteis_entre`): contrato travado por teste; se divergir, só `dia_util_desde` muda.
- Âncoras de `PainelEtapa.tsx`, `guia_etapa.py` e `guia_etapa_service.py` vêm do plano do Pacote 1; o Pacote 2 mexe nos mesmos arquivos — acrescentar, não substituir.
- "Hoje" em UTC, como `started_at`/`due_date`: das 21h às 24h (Brasília) o dia útil pode adiantar um.
- `versao` depende de `pending_tasks` mudar ao concluir tarefa; conferido no teste do homo (Deploy, item 3).
- Não muda o agendamento das tarefas da cadência (observação da Task 1, decisão separada).
