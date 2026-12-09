# Parcerias (Klose) — Entrega A: pacote rápido — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** listas fechadas (UF, Setor→Segmento, Tipo, Origem, Região, Setores em que atua), preenchimento da empresa pelo CNPJ, CNPJ obrigatório no Novo Parceiro e contadores clicáveis na aba Oportunidades.

**Architecture:** as listas vivem num módulo Python puro (`app/services/parcerias/listas.py`), usado pelos schemas e services, e num espelho TS (`frontend/src/constants/listasParcerias.ts`). Nenhuma coluna nova: multisseleção vira texto separado por `,` (UFs) ou ` | ` (setores). A busca de CNPJ reaproveita `cnpj_lookup_service` numa rota de Parcerias.

**Tech Stack:** FastAPI + Pydantic v2 + SQLAlchemy (testes em SQLite), React 19 + TS + Tailwind.

**Spec:** `docs/superpowers/specs/2026-12-09-parcerias-ajustes-klose-design.md` (seção Entrega A).

---

## Regras para quem executa

- Português em código, comentários, mensagens e UI. Commits sem acento, `feat(parcerias): ...`, terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; use `git commit -F - <<'EOF'`.
- **Perguntar ao usuário antes de cada commit** ("posso commitar?"), salvo se ele liberar.
- Testes: `docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest <arquivos> -q -p no:cacheprovider` (o container aponta para o banco de PRODUÇÃO, mas os testes usam SQLite em memória; **nunca** rodar `alembic upgrade` nem scripts nele).
- Front: `cd frontend && npm run type-check && npm run build` (o ESLint local está quebrado).
- Sem migration nesta entrega.

## Arquivos

| Arquivo | Papel |
|---|---|
| Criar `backend/app/services/parcerias/listas.py` | UFs, setores, segmentos por setor, tipos, origens; funções de validação |
| Criar `backend/app/services/parcerias/cnae_setor.py` | CNAE → Setor sugerido |
| Modificar `backend/app/schemas/parcerias.py` | validações de UF, segmento e campos do parceiro; schema `DadosCnpjResponse` |
| Modificar `backend/app/services/parcerias/oportunidades.py` | segmento coerente com o setor na edição |
| Modificar `backend/app/services/parcerias/parceiros.py` | CNPJ obrigatório; origem automática |
| Modificar `backend/app/services/parcerias/indicacoes.py` | origem "Indicação de hunter" |
| Modificar `backend/app/api/v1/endpoints/parcerias.py` | `GET /parcerias/cnpj/{cnpj}/dados` |
| Criar `backend/tests/unit/test_parcerias_listas.py` | testes das listas e validações |
| Criar `backend/tests/unit/test_parcerias_dados_cnpj.py` | testes do CNAE→Setor e da rota |
| Modificar testes antigos (Task 4) | `test_parcerias_aquisicao.py`, `test_parcerias_atividades.py`, `test_parcerias_hunter_situacoes.py`, `test_parcerias_validacao.py`, `test_parcerias_revisao_final.py` |
| Criar `frontend/src/constants/listasParcerias.ts` | espelho das listas |
| Criar `frontend/src/components/parcerias/MultiSelecao.tsx` | dropdown com checkboxes |
| Modificar `frontend/src/services/parceriasService.ts` | `dadosDoCnpj` |
| Modificar `frontend/src/components/parcerias/NovaOportunidadeModal.tsx` | UF, Segmento, preenchimento |
| Modificar `frontend/src/pages/parcerias/OportunidadeDetalhe.tsx` | UF, Segmento |
| Modificar `frontend/src/components/parcerias/NovoParceiroModal.tsx` | listas, CNPJ obrigatório, Responsável H&S, nome pelo CNPJ |
| Modificar `frontend/src/pages/parcerias/ParceiroDetalhe.tsx` | listas; aba Oportunidades clicável |
| Modificar `frontend/src/components/parcerias/campos.ts` | tirar dicas dos campos que viraram lista |

---

### Task 1: Módulo de listas (backend)

**Files:**
- Create: `backend/app/services/parcerias/listas.py`
- Test: `backend/tests/unit/test_parcerias_listas.py`

- [ ] **Step 1: Teste que falha**

```python
"""Listas fechadas de Parcerias (Klose, item 3 e 4)."""
import pytest

from app.services.parcerias import listas


def test_ufs_sao_27():
    assert len(listas.UFS) == 27 and "SC" in listas.UFS


def test_todo_setor_tem_segmentos_e_termina_em_outro():
    for setor in listas.SETORES:
        assert listas.SEGMENTOS[setor][-1] == "Outro"


def test_segmento_precisa_ser_do_setor():
    listas.conferir_segmento("Frigoríficos", "Aves")
    listas.conferir_segmento("Frigoríficos", None)
    with pytest.raises(ValueError, match="Segmento"):
        listas.conferir_segmento("Frigoríficos", "Transporte de cargas")


def test_ufs_multiplas_normalizam():
    assert listas.normalizar_ufs(" sc,PR, rs ,sc") == "PR,RS,SC"
    assert listas.normalizar_ufs("") is None
    with pytest.raises(ValueError, match="UF"):
        listas.normalizar_ufs("SC,XX")


def test_setores_multiplos_normalizam():
    assert listas.normalizar_setores("Mineração | Frigoríficos") == "Frigoríficos | Mineração"
    with pytest.raises(ValueError, match="Setor"):
        listas.normalizar_setores("Transporte")


def test_opcao_unica():
    assert listas.opcao("Integrador", listas.TIPOS_DE_PARCEIRO, "Tipo de parceiro") == "Integrador"
    assert listas.opcao("  ", listas.TIPOS_DE_PARCEIRO, "Tipo de parceiro") is None
    with pytest.raises(ValueError, match="Tipo de parceiro"):
        listas.opcao("teste", listas.TIPOS_DE_PARCEIRO, "Tipo de parceiro")
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_parcerias_listas.py -q -p no:cacheprovider`
Expected: FAIL (`ImportError: cannot import name 'listas'`).

- [ ] **Step 3: Implementar**

`backend/app/services/parcerias/listas.py`:

```python
"""
Listas fechadas de Parcerias (feedback da Klose, 09/12/2026).

Espelho no front: frontend/src/constants/listasParcerias.ts — mudar os dois juntos.
Multisseleção vira texto: UFs separadas por "," e setores por " | " (os nomes de
setor têm vírgula e barra).
"""
from typing import Dict, Optional, Tuple

UFS: Tuple[str, ...] = (
    "AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA",
    "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO",
)

# A lista de Setor de Vendas (frontend/src/constants/blueprintOptions.ts, SECTORS).
SEGMENTOS: Dict[str, Tuple[str, ...]] = {
    "Indústria (manufatura em geral)": ("Metalmecânica", "Plásticos e borracha", "Têxtil e confecção",
                                        "Móveis e madeira", "Eletroeletrônicos", "Máquinas e equipamentos", "Outro"),
    "Indústrias de Transformação": ("Cerâmica e vidro", "Cimento e concreto", "Embalagens",
                                    "Higiene e limpeza", "Farmacêutica", "Outro"),
    "Alimentos e Bebidas": ("Laticínios", "Bebidas", "Panificação e massas", "Conservas", "Rações", "Outro"),
    "Frigoríficos": ("Bovinos", "Aves", "Suínos", "Pescados", "Outro"),
    "Agroindústria / Agronegócio": ("Produção de grãos", "Hortifrúti", "Pecuária", "Florestal",
                                    "Insumos agrícolas", "Outro"),
    "Processadoras de Grãos": ("Esmagamento de soja", "Moinho de trigo", "Arroz e feijão",
                               "Milho e derivados", "Armazéns e silos", "Outro"),
    "Usinas de Açúcar / Etanol": ("Açúcar", "Etanol", "Bioenergia / cogeração", "Outro"),
    "Componentes Automotivos": ("Autopeças", "Montadora", "Pneus", "Implementos rodoviários", "Outro"),
    "Logística e Transporte": ("Transporte de cargas", "Produtos perigosos / combustíveis",
                               "Transporte de passageiros / fretamento", "Armazenagem / CD",
                               "Operador logístico", "Outro"),
    "Construção Civil": ("Obras residenciais", "Infraestrutura / obras pesadas", "Incorporação",
                         "Pavimentação", "Outro"),
    "Mineração": ("Minério de ferro", "Agregados (brita e areia)", "Calcário", "Metais preciosos", "Carvão", "Outro"),
    "Óleo e Gás / Energia": ("Distribuição de combustíveis", "Postos de combustível", "Geração de energia",
                             "Transmissão e distribuição elétrica", "Petróleo e gás", "Outro"),
    "Química / Petroquímica": ("Fertilizantes", "Tintas e vernizes", "Defensivos agrícolas",
                               "Gases industriais", "Outro"),
    "Papel e Celulose": ("Celulose", "Papel", "Embalagens de papelão", "Outro"),
    "Metalurgia / Siderurgia": ("Siderurgia", "Fundição", "Laminação", "Galvanização", "Outro"),
    "Portos e Terminais": ("Porto público", "Terminal privado", "Granéis", "Contêineres", "Outro"),
    "Saneamento / Utilidades Públicas": ("Água e esgoto", "Coleta de resíduos", "Gás canalizado", "Outro"),
    "Serviços Industriais / Facilities": ("Limpeza e conservação", "Segurança patrimonial",
                                          "Manutenção industrial", "Terceirização de mão de obra", "Outro"),
    "Cooperativas / Associações Produtivas": ("Cooperativa agrícola", "Cooperativa de transporte",
                                              "Associação industrial", "Outro"),
    "Outros": ("Outro",),
}
SETORES: Tuple[str, ...] = tuple(SEGMENTOS)

TIPOS_DE_PARCEIRO: Tuple[str, ...] = (
    "Revenda de controle de acesso/catracas", "Integrador", "Consultoria de SST",
    "Distribuidor de EPI", "Representante comercial", "Outro",
)
ORIGEM_HUNTER = "Indicação de hunter"
ORIGENS: Tuple[str, ...] = (ORIGEM_HUNTER, "Prospecção H&S", "Evento", "Site", "LinkedIn", "Outro")

SEP_UFS = ","
SEP_SETORES = " | "


def _limpo(valor: Optional[str]) -> Optional[str]:
    return (valor or "").strip() or None


def opcao(valor: Optional[str], opcoes: Tuple[str, ...], rotulo: str) -> Optional[str]:
    """Uma opção da lista (ou vazio)."""
    valor = _limpo(valor)
    if valor is not None and valor not in opcoes:
        raise ValueError(f"{rotulo}: escolha uma opção da lista.")
    return valor


def conferir_segmento(setor: Optional[str], segmento: Optional[str]) -> None:
    """O segmento tem de ser um dos segmentos do setor escolhido."""
    segmento = _limpo(segmento)
    if segmento is None:
        return
    if segmento not in SEGMENTOS.get(setor or "", ()):
        raise ValueError("Segmento: escolha um segmento do setor da empresa.")


def segmento_vale(setor: Optional[str], segmento: Optional[str]) -> bool:
    try:
        conferir_segmento(setor, segmento)
        return True
    except ValueError:
        return False


def normalizar_ufs(valor: Optional[str]) -> Optional[str]:
    """'sc, PR' → 'PR,SC' (sem repetir, em ordem)."""
    itens = {u.strip().upper() for u in (valor or "").split(SEP_UFS) if u.strip()}
    if not itens:
        return None
    invalidas = sorted(itens - set(UFS))
    if invalidas:
        raise ValueError(f"UF inválida: {', '.join(invalidas)}.")
    return SEP_UFS.join(sorted(itens))


def normalizar_setores(valor: Optional[str]) -> Optional[str]:
    """'Mineração | Frigoríficos' → 'Frigoríficos | Mineração' (na ordem da lista)."""
    itens = {s.strip() for s in (valor or "").split(SEP_SETORES.strip()) if s.strip()}
    if not itens:
        return None
    invalidos = sorted(itens - set(SETORES))
    if invalidos:
        raise ValueError(f"Setor inválido: {', '.join(invalidos)}.")
    return SEP_SETORES.join(s for s in SETORES if s in itens)
```

- [ ] **Step 4: Rodar e ver passar**

Run: o mesmo comando do Step 2. Expected: 6 passed.

- [ ] **Step 5: Commit** (perguntar antes)

```bash
git add backend/app/services/parcerias/listas.py backend/tests/unit/test_parcerias_listas.py
git commit -F - <<'EOF'
feat(parcerias): listas fechadas de UF, setor/segmento, tipo e origem

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 2: Oportunidade — UF da lista e Segmento do setor (backend)

**Files:**
- Modify: `backend/app/schemas/parcerias.py` (`_uf_opcional` ~L105; `OportunidadeCreate` ~L408-461)
- Modify: `backend/app/services/parcerias/oportunidades.py` (`atualizar` ~L167-215)
- Test: `backend/tests/unit/test_parcerias_listas.py`

- [ ] **Step 1: Testes que falham** (acrescentar ao arquivo)

```python
from tests.unit.apoio_parcerias import headers, oportunidade, parceiro, usuario

URL = "/api/v1/parcerias/oportunidades"
NOVA = {
    "title": "Etilômetros", "deal_type": "Nova Venda", "sector": "Frigoríficos",
    "relationship_type": "Prospect", "context": "Frota", "cnpj": "11222333000181",
    "company_name": "Empresa A", "company_city": "Chapecó", "company_state": "SC",
    "contact_name": "Ana Souza", "contact_email": "ana@empresa.com", "contact_phone": "(49) 98888-7777",
}


def test_uf_fora_da_lista_e_recusada(client, db, admin_headers):
    p = parceiro(db)
    r = client.post(URL, json={**NOVA, "partner_id": p.id, "company_state": "XX"}, headers=admin_headers)
    assert r.status_code == 422


def test_segmento_do_setor_e_aceito_e_de_outro_setor_nao(client, db, admin_headers):
    p = parceiro(db)
    ok = client.post(URL, json={**NOVA, "partner_id": p.id, "company_segment": "Aves"}, headers=admin_headers)
    assert ok.status_code == 201, ok.text
    assert ok.json()["company_segment"] == "Aves"
    ruim = client.post(URL, json={**NOVA, "partner_id": p.id, "cnpj": "11444777000161",
                                  "company_segment": "Transporte de cargas"}, headers=admin_headers)
    assert ruim.status_code == 422


def test_trocar_o_setor_limpa_segmento_que_nao_serve(client, db, admin_headers):
    op = oportunidade(db, parceiro(db), sector="Frigoríficos", company_segment="Aves")
    r = client.put(f"{URL}/{op.id}", json={"sector": "Mineração"}, headers=admin_headers)
    assert r.status_code == 200, r.text
    assert r.json()["company_segment"] is None


def test_segmento_antigo_em_texto_continua_ate_mexer(client, db, admin_headers):
    op = oportunidade(db, parceiro(db), company_segment="texto antigo")
    r = client.put(f"{URL}/{op.id}", json={"title": "Novo título"}, headers=admin_headers)
    assert r.status_code == 200
    assert r.json()["company_segment"] == "texto antigo"
    assert client.put(f"{URL}/{op.id}", json={"company_segment": "outro texto"},
                      headers=admin_headers).status_code == 422
```

- [ ] **Step 2: Rodar e ver falhar.** Expected: os 4 testes novos falham (UF "XX" e segmento passam hoje).

- [ ] **Step 3: Implementar**

Em `backend/app/schemas/parcerias.py`, no topo junto dos imports de `app.services.parcerias.cnpj`:

```python
from app.services.parcerias import listas
```

Trocar `_uf_opcional` por:

```python
def _uf_opcional(valor: Optional[str]) -> Optional[str]:
    valor = (valor or "").strip().upper()
    if not valor:
        return None
    if not re.fullmatch(r"[A-Z]{2}", valor):
        raise ValueError("UF com 2 letras")
    if valor not in listas.UFS:
        raise ValueError("UF inválida")
    return valor
```

No fim de `OportunidadeCreate` (depois de `_validar_uf`):

```python
    @model_validator(mode="after")
    def _segmento_do_setor(self):
        listas.conferir_segmento(self.sector, self.company_segment)
        return self
```

Em `backend/app/services/parcerias/oportunidades.py`, no import do pacote acrescentar `listas`:

```python
from app.services.parcerias import acesso, atividades, clientes, comissoes, listas, semaforo
```

Em `atualizar`, logo depois do laço `for campo, nome in OBRIGATORIOS.items(): ...`:

```python
    # Segmento depende do setor: escolhido agora, tem de ser do setor final;
    # trocar o setor apaga o segmento que não serve mais. Texto antigo fica até mexerem.
    setor_final = campos.get("sector", op.sector)
    if "company_segment" in campos:
        try:
            listas.conferir_segmento(setor_final, campos["company_segment"])
        except ValueError as erro:
            raise _422(str(erro))
    elif "sector" in campos and campos["sector"] != op.sector \
            and not listas.segmento_vale(setor_final, op.company_segment):
        campos["company_segment"] = None
```

- [ ] **Step 4: Rodar** `tests/unit/test_parcerias_listas.py tests/unit/test_parcerias_validacao.py tests/unit/test_parcerias_oportunidades.py`. Expected: tudo passa (o teste "sp" → "SP" continua valendo).

- [ ] **Step 5: Commit** (perguntar antes) — `feat(parcerias): UF da lista e segmento dependente do setor na oportunidade`.

---

### Task 3: Parceiro — Tipo, Origem, Região e Setores em que atua (backend)

**Files:**
- Modify: `backend/app/schemas/parcerias.py` (`ParceiroCreate` ~L138-173)
- Modify: `backend/app/services/parcerias/parceiros.py` (`criar` ~L49-60)
- Modify: `backend/app/services/parcerias/indicacoes.py` (`indicar` ~L43-66)
- Test: `backend/tests/unit/test_parcerias_listas.py`

- [ ] **Step 1: Testes que falham**

```python
from app.services.parcerias.listas import ORIGEM_HUNTER

URL_P = "/api/v1/parcerias/parceiros"


def test_campos_do_parceiro_so_aceitam_a_lista(client, db, admin_headers):
    p = parceiro(db)
    ok = client.put(f"{URL_P}/{p.id}", json={
        "partner_type": "Integrador", "origin": "Evento",
        "region": "sc,pr", "segment": "Mineração | Frigoríficos",
    }, headers=admin_headers)
    assert ok.status_code == 200, ok.text
    assert ok.json()["region"] == "PR,SC"
    assert ok.json()["segment"] == "Frigoríficos | Mineração"
    for campo, valor in (("partner_type", "teste"), ("origin", "sgfsaffsf"),
                         ("region", "dbgdsgdsg"), ("segment", "sgfsafsagf")):
        assert client.put(f"{URL_P}/{p.id}", json={campo: valor}, headers=admin_headers).status_code == 422, campo


def test_empresa_indicada_por_hunter_ganha_a_origem(client, db, admin_headers):
    from tests.unit.apoio_parcerias import hunter
    h, _ = hunter(db)
    r = client.post(URL_P, json={"name": "Dmap", "cnpj": "11222333000181", "indicated_by_partner_id": h.id},
                    headers=admin_headers)
    assert r.status_code == 201, r.text
    assert r.json()["origin"] == ORIGEM_HUNTER
```

- [ ] **Step 2: Rodar e ver falhar.** Expected: FAIL (hoje aceita qualquer texto; origem fica vazia).

- [ ] **Step 3: Implementar**

Em `ParceiroCreate`, depois de `_pix_em_branco`:

```python
    @field_validator("partner_type")
    @classmethod
    def _tipo_da_lista(cls, valor):
        return listas.opcao(valor, listas.TIPOS_DE_PARCEIRO, "Tipo de parceiro")

    @field_validator("origin")
    @classmethod
    def _origem_da_lista(cls, valor):
        return listas.opcao(valor, listas.ORIGENS, "Origem do parceiro")

    @field_validator("region")
    @classmethod
    def _ufs_da_lista(cls, valor):
        return listas.normalizar_ufs(valor)

    @field_validator("segment")
    @classmethod
    def _setores_da_lista(cls, valor):
        return listas.normalizar_setores(valor)
```

Em `parceiros.criar`, antes de `p = Partner(**dados.model_dump(), ...)`:

```python
    if dados.indicated_by_partner_id and not dados.origin:
        dados = dados.model_copy(update={"origin": listas.ORIGEM_HUNTER})
```

(importar `listas` em `parceiros.py`: `from app.services.parcerias import listas` junto dos outros imports do pacote.)

Em `indicacoes.indicar`, no `Partner(...)`, acrescentar `origin=listas.ORIGEM_HUNTER,` (e o import `from app.services.parcerias import listas`).

- [ ] **Step 4: Rodar** `tests/unit/test_parcerias_listas.py tests/unit/test_parcerias_hunter_indicacao.py`. Expected: passa.

- [ ] **Step 5: Commit** (perguntar antes) — `feat(parcerias): tipo, origem, regiao e setores do parceiro em lista`.

---

### Task 4: CNPJ obrigatório no cadastro da empresa e ajuste dos testes antigos (backend)

**Files:**
- Modify: `backend/app/services/parcerias/parceiros.py` (`criar`)
- Modify: `backend/tests/unit/test_parcerias_aquisicao.py:33-35,78,104-108`, `test_parcerias_atividades.py:68`, `test_parcerias_hunter_situacoes.py:35`, `test_parcerias_validacao.py:16,45,52`, `test_parcerias_revisao_final.py:82-85`
- Test: `backend/tests/unit/test_parcerias_listas.py`

- [ ] **Step 1: Teste que falha**

```python
def test_empresa_sem_cnpj_nao_e_cadastrada(client, admin_headers):
    r = client.post(URL_P, json={"name": "Dmap"}, headers=admin_headers)
    assert r.status_code == 422
    assert "CNPJ" in r.json()["detail"]
```

- [ ] **Step 2: Rodar e ver falhar** (hoje dá 201).

- [ ] **Step 3: Implementar** — em `parceiros.criar`, logo depois de `acesso.exigir_gestao(user)`:

```python
    if not dados.cnpj:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Informe o CNPJ da empresa.")
```

(garantir `from fastapi import HTTPException, status` no topo do arquivo.)

- [ ] **Step 4: Ajustar os testes antigos que cadastram empresa sem CNPJ ou com texto livre**

CNPJs válidos de apoio (dígitos conferidos): `11222333000181`, `11444777000161`, `33444555000181`, `55666777000181`.

- `test_parcerias_aquisicao.py:78` → `json={"name": "Dmap", "cnpj": "11222333000181"}`.
- `test_parcerias_aquisicao.py:33-35` → trocar `"segment": "Transporte"` por `"segment": "Logística e Transporte"` e o assert para `== "Logística e Transporte"`.
- `test_parcerias_aquisicao.py:104-108` → `"region": "SP"` continua válido (nada a mudar); conferir.
- `test_parcerias_atividades.py:68` → `json={"name": "Dmap", "cnpj": "11222333000181"}`.
- `test_parcerias_hunter_situacoes.py:35` → idem.
- `test_parcerias_validacao.py:16,45,52` (os que esperam 201 ou leem o corpo) → acrescentar `"cnpj": "11222333000181"`; os que esperam 422 por telefone/e-mail continuam 422 sem mudar.
- `test_parcerias_revisao_final.py:82-85` → `"region": "Sul"` vira `"region": "PR,RS,SC"` e o assert final `p.region == "PR,RS,SC"`.

- [ ] **Step 5: Rodar todos os testes de Parcerias**

Run: `docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit -k "parcerias or liberacoes or cnpj" -q -p no:cacheprovider`
Expected: tudo passa. Se aparecer outro teste cadastrando empresa sem CNPJ, acrescentar um dos CNPJs acima (um diferente por empresa no mesmo teste, porque o CNPJ é único no Programa).

- [ ] **Step 6: Commit** (perguntar antes) — `feat(parcerias): CNPJ obrigatorio no cadastro da empresa parceira`.

---

### Task 5: Dados da empresa pelo CNPJ com Setor sugerido (backend)

**Files:**
- Create: `backend/app/services/parcerias/cnae_setor.py`
- Modify: `backend/app/schemas/parcerias.py` (novo `DadosCnpjResponse`, perto de `ConsultaCnpjResponse` ~L706)
- Modify: `backend/app/api/v1/endpoints/parcerias.py`
- Test: `backend/tests/unit/test_parcerias_dados_cnpj.py`

- [ ] **Step 1: Testes que falham**

```python
"""Preencher a empresa pelo CNPJ (Klose, item 6)."""
from app.services import cnpj_lookup_service
from app.services.parcerias.cnae_setor import setor_do_cnae
from tests.unit.apoio_parcerias import headers, parceiro, usuario

URL = "/api/v1/parcerias/cnpj"


def test_cnae_vira_setor():
    assert setor_do_cnae(4930202) == "Logística e Transporte"
    assert setor_do_cnae("1012-1/01") == "Frigoríficos"
    assert setor_do_cnae("1071600") == "Usinas de Açúcar / Etanol"
    assert setor_do_cnae("0710301") == "Mineração"
    assert setor_do_cnae("5231101") == "Portos e Terminais"
    assert setor_do_cnae("6201501") is None
    assert setor_do_cnae(None) is None


def test_parceiro_busca_os_dados(client, db, monkeypatch):
    async def falso(cnpj, fontes=None):
        return {"razao_social": "TRANSPORTES SUL LTDA", "nome_fantasia": "Sul", "municipio": "CHAPECO",
                "uf": "SC", "cnae_fiscal": 4930202, "cnae_fiscal_descricao": "Transporte rodoviário",
                "fonte": "BrasilAPI"}
    monkeypatch.setattr(cnpj_lookup_service, "consultar_cnpj", falso)
    h = headers(usuario(db, "partner", "dono@dmap.com", parceiro(db)))

    r = client.get(f"{URL}/11.222.333/0001-81/dados", headers=h)

    assert r.status_code == 200, r.text
    assert r.json() == {"cnpj": "11222333000181", "razao_social": "TRANSPORTES SUL LTDA",
                        "nome_fantasia": "Sul", "cidade": "CHAPECO", "uf": "SC", "cnae": "4930202",
                        "cnae_descricao": "Transporte rodoviário", "setor_sugerido": "Logística e Transporte",
                        "fonte": "BrasilAPI"}


def test_cnpj_nao_encontrado_da_404(client, db, admin_headers, monkeypatch):
    async def falso(cnpj, fontes=None):
        raise cnpj_lookup_service.CnpjNaoEncontrado()
    monkeypatch.setattr(cnpj_lookup_service, "consultar_cnpj", falso)

    assert client.get(f"{URL}/11222333000181/dados", headers=admin_headers).status_code == 404
```

- [ ] **Step 2: Rodar e ver falhar.**

- [ ] **Step 3: Implementar**

`backend/app/services/parcerias/cnae_setor.py`:

```python
"""
Setor sugerido a partir do CNAE principal (Receita). É só sugestão: o parceiro troca.
Vale o prefixo mais longo da tabela (4, 3 ou 2 dígitos do código de 7).
"""
from typing import Optional, Union

PREFIXOS = {
    # 4 dígitos
    "5231": "Portos e Terminais", "5232": "Portos e Terminais", "1931": "Usinas de Açúcar / Etanol",
    # 3 dígitos
    "101": "Frigoríficos", "102": "Frigoríficos", "106": "Processadoras de Grãos",
    "107": "Usinas de Açúcar / Etanol",
    # 2 dígitos (divisão)
    "01": "Agroindústria / Agronegócio", "02": "Agroindústria / Agronegócio", "03": "Agroindústria / Agronegócio",
    "05": "Mineração", "06": "Óleo e Gás / Energia", "07": "Mineração", "08": "Mineração", "09": "Mineração",
    "10": "Alimentos e Bebidas", "11": "Alimentos e Bebidas",
    "12": "Indústrias de Transformação", "18": "Indústrias de Transformação", "23": "Indústrias de Transformação",
    "13": "Indústria (manufatura em geral)", "14": "Indústria (manufatura em geral)",
    "15": "Indústria (manufatura em geral)", "16": "Indústria (manufatura em geral)",
    "22": "Indústria (manufatura em geral)", "25": "Indústria (manufatura em geral)",
    "26": "Indústria (manufatura em geral)", "27": "Indústria (manufatura em geral)",
    "28": "Indústria (manufatura em geral)", "30": "Indústria (manufatura em geral)",
    "31": "Indústria (manufatura em geral)", "32": "Indústria (manufatura em geral)",
    "33": "Indústria (manufatura em geral)",
    "17": "Papel e Celulose", "19": "Óleo e Gás / Energia", "20": "Química / Petroquímica",
    "21": "Química / Petroquímica", "24": "Metalurgia / Siderurgia", "29": "Componentes Automotivos",
    "35": "Óleo e Gás / Energia",
    "36": "Saneamento / Utilidades Públicas", "37": "Saneamento / Utilidades Públicas",
    "38": "Saneamento / Utilidades Públicas", "39": "Saneamento / Utilidades Públicas",
    "41": "Construção Civil", "42": "Construção Civil", "43": "Construção Civil",
    "49": "Logística e Transporte", "50": "Logística e Transporte", "51": "Logística e Transporte",
    "52": "Logística e Transporte", "53": "Logística e Transporte",
    "78": "Serviços Industriais / Facilities", "80": "Serviços Industriais / Facilities",
    "81": "Serviços Industriais / Facilities",
}


def codigo_cnae(cnae: Union[str, int, None]) -> Optional[str]:
    """'1012-1/01' ou 1012101 → '1012101' (7 dígitos)."""
    digitos = "".join(c for c in str(cnae or "") if c.isdigit())
    return digitos.zfill(7) if digitos else None


def setor_do_cnae(cnae: Union[str, int, None]) -> Optional[str]:
    codigo = codigo_cnae(cnae)
    if not codigo:
        return None
    for tamanho in (4, 3, 2):
        setor = PREFIXOS.get(codigo[:tamanho])
        if setor:
            return setor
    return None
```

Schema (em `backend/app/schemas/parcerias.py`, perto de `ConsultaCnpjResponse`):

```python
class DadosCnpjResponse(BaseModel):
    """Dados públicos do CNPJ para preencher a empresa (não conta no limite de consultas)."""
    cnpj: str
    razao_social: Optional[str] = None
    nome_fantasia: Optional[str] = None
    cidade: Optional[str] = None
    uf: Optional[str] = None
    cnae: Optional[str] = None
    cnae_descricao: Optional[str] = None
    setor_sugerido: Optional[str] = None
    fonte: Optional[str] = None
```

Rota em `backend/app/api/v1/endpoints/parcerias.py` (junto das rotas de oportunidade; importar `DadosCnpjResponse`, `cnpj_lookup_service`, `normalizar_cnpj` de `app.services.parcerias.cnpj` e `cnae_setor`):

```python
@router.get("/cnpj/{cnpj}/dados", response_model=DadosCnpjResponse)
async def dados_do_cnpj(cnpj: str, current_user: User = Depends(get_current_active_user)):
    """Busca na Receita (BrasilAPI e reservas) para preencher a empresa. O parceiro não acessa /clients."""
    numero = normalizar_cnpj(cnpj)
    if len(numero) != 14:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "CNPJ inválido.")
    try:
        d = await cnpj_lookup_service.consultar_cnpj(numero)
    except cnpj_lookup_service.CnpjNaoEncontrado:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "CNPJ não encontrado na Receita.")
    except cnpj_lookup_service.ConsultaIndisponivel:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Consulta da Receita fora do ar. Preencha à mão.")
    uf = (d.get("uf") or "").strip().upper() or None
    return DadosCnpjResponse(
        cnpj=numero, razao_social=d.get("razao_social"), nome_fantasia=d.get("nome_fantasia") or None,
        cidade=d.get("municipio"), uf=uf, cnae=cnae_setor.codigo_cnae(d.get("cnae_fiscal")),
        cnae_descricao=d.get("cnae_fiscal_descricao"), setor_sugerido=cnae_setor.setor_do_cnae(d.get("cnae_fiscal")),
        fonte=d.get("fonte"),
    )
```

Importante: chamar `cnpj_lookup_service.consultar_cnpj` pelo módulo (não `from ... import consultar_cnpj`), para o monkeypatch do teste funcionar.

- [ ] **Step 4: Rodar** `tests/unit/test_parcerias_dados_cnpj.py tests/unit/test_cnpj_lookup.py`. Expected: passa.

- [ ] **Step 5: Commit** (perguntar antes) — `feat(parcerias): dados da empresa pelo CNPJ com setor sugerido pelo CNAE`.

---

### Task 6: Listas e multisseleção no front

**Files:**
- Create: `frontend/src/constants/listasParcerias.ts`
- Create: `frontend/src/components/parcerias/MultiSelecao.tsx`
- Modify: `frontend/src/services/parceriasService.ts`
- Modify: `frontend/src/components/parcerias/campos.ts` (DICA: tirar `partner_type`, `origin`, `segment`, `region`, `company_segment`, `company_state`)

- [ ] **Step 1: Constantes** — `frontend/src/constants/listasParcerias.ts`:

```ts
/**
 * Listas fechadas de Parcerias (feedback da Klose, 09/12/2026).
 * Espelho de backend/app/services/parcerias/listas.py — mudar os dois juntos.
 */
export const UFS: { sigla: string; nome: string }[] = [
  { sigla: "AC", nome: "Acre" }, { sigla: "AL", nome: "Alagoas" }, { sigla: "AM", nome: "Amazonas" },
  { sigla: "AP", nome: "Amapá" }, { sigla: "BA", nome: "Bahia" }, { sigla: "CE", nome: "Ceará" },
  { sigla: "DF", nome: "Distrito Federal" }, { sigla: "ES", nome: "Espírito Santo" }, { sigla: "GO", nome: "Goiás" },
  { sigla: "MA", nome: "Maranhão" }, { sigla: "MG", nome: "Minas Gerais" }, { sigla: "MS", nome: "Mato Grosso do Sul" },
  { sigla: "MT", nome: "Mato Grosso" }, { sigla: "PA", nome: "Pará" }, { sigla: "PB", nome: "Paraíba" },
  { sigla: "PE", nome: "Pernambuco" }, { sigla: "PI", nome: "Piauí" }, { sigla: "PR", nome: "Paraná" },
  { sigla: "RJ", nome: "Rio de Janeiro" }, { sigla: "RN", nome: "Rio Grande do Norte" }, { sigla: "RO", nome: "Rondônia" },
  { sigla: "RR", nome: "Roraima" }, { sigla: "RS", nome: "Rio Grande do Sul" }, { sigla: "SC", nome: "Santa Catarina" },
  { sigla: "SE", nome: "Sergipe" }, { sigla: "SP", nome: "São Paulo" }, { sigla: "TO", nome: "Tocantins" },
];

export const SEGMENTOS_POR_SETOR: Record<string, string[]> = {
  "Indústria (manufatura em geral)": ["Metalmecânica", "Plásticos e borracha", "Têxtil e confecção", "Móveis e madeira", "Eletroeletrônicos", "Máquinas e equipamentos", "Outro"],
  "Indústrias de Transformação": ["Cerâmica e vidro", "Cimento e concreto", "Embalagens", "Higiene e limpeza", "Farmacêutica", "Outro"],
  "Alimentos e Bebidas": ["Laticínios", "Bebidas", "Panificação e massas", "Conservas", "Rações", "Outro"],
  "Frigoríficos": ["Bovinos", "Aves", "Suínos", "Pescados", "Outro"],
  "Agroindústria / Agronegócio": ["Produção de grãos", "Hortifrúti", "Pecuária", "Florestal", "Insumos agrícolas", "Outro"],
  "Processadoras de Grãos": ["Esmagamento de soja", "Moinho de trigo", "Arroz e feijão", "Milho e derivados", "Armazéns e silos", "Outro"],
  "Usinas de Açúcar / Etanol": ["Açúcar", "Etanol", "Bioenergia / cogeração", "Outro"],
  "Componentes Automotivos": ["Autopeças", "Montadora", "Pneus", "Implementos rodoviários", "Outro"],
  "Logística e Transporte": ["Transporte de cargas", "Produtos perigosos / combustíveis", "Transporte de passageiros / fretamento", "Armazenagem / CD", "Operador logístico", "Outro"],
  "Construção Civil": ["Obras residenciais", "Infraestrutura / obras pesadas", "Incorporação", "Pavimentação", "Outro"],
  "Mineração": ["Minério de ferro", "Agregados (brita e areia)", "Calcário", "Metais preciosos", "Carvão", "Outro"],
  "Óleo e Gás / Energia": ["Distribuição de combustíveis", "Postos de combustível", "Geração de energia", "Transmissão e distribuição elétrica", "Petróleo e gás", "Outro"],
  "Química / Petroquímica": ["Fertilizantes", "Tintas e vernizes", "Defensivos agrícolas", "Gases industriais", "Outro"],
  "Papel e Celulose": ["Celulose", "Papel", "Embalagens de papelão", "Outro"],
  "Metalurgia / Siderurgia": ["Siderurgia", "Fundição", "Laminação", "Galvanização", "Outro"],
  "Portos e Terminais": ["Porto público", "Terminal privado", "Granéis", "Contêineres", "Outro"],
  "Saneamento / Utilidades Públicas": ["Água e esgoto", "Coleta de resíduos", "Gás canalizado", "Outro"],
  "Serviços Industriais / Facilities": ["Limpeza e conservação", "Segurança patrimonial", "Manutenção industrial", "Terceirização de mão de obra", "Outro"],
  "Cooperativas / Associações Produtivas": ["Cooperativa agrícola", "Cooperativa de transporte", "Associação industrial", "Outro"],
  "Outros": ["Outro"],
};

export const TIPOS_DE_PARCEIRO = [
  "Revenda de controle de acesso/catracas", "Integrador", "Consultoria de SST",
  "Distribuidor de EPI", "Representante comercial", "Outro",
];
export const ORIGENS_DO_PARCEIRO = ["Indicação de hunter", "Prospecção H&S", "Evento", "Site", "LinkedIn", "Outro"];

export const SEP_UFS = ",";
export const SEP_SETORES = " | ";

/** "PR,SC" → ["PR","SC"]. */
export const separar = (valor: string | null | undefined, sep: string) =>
  (valor ?? "").split(sep.trim()).map((v) => v.trim()).filter(Boolean);

/**
 * Opções de um SelectMenu a partir de uma lista; um valor antigo fora da lista
 * aparece como "(antigo)" até alguém trocar.
 */
export const opcoesComAntigo = (lista: string[], atual?: string | null) => [
  ...(atual && !lista.includes(atual) ? [{ value: atual, label: `${atual} (antigo)` }] : []),
  ...lista.map((v) => ({ value: v, label: v })),
];

export const opcoesDeUf = (atual?: string | null) => [
  ...(atual && !UFS.some((u) => u.sigla === atual) ? [{ value: atual, label: `${atual} (antigo)` }] : []),
  ...UFS.map((u) => ({ value: u.sigla, label: `${u.sigla} — ${u.nome}` })),
];
```

- [ ] **Step 2: Componente de multisseleção** — `frontend/src/components/parcerias/MultiSelecao.tsx` (mesmo visual do `ProductMultiSelect` de `pages/ServiceKanban.tsx`):

```tsx
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

interface Props {
  valores: string[];
  opcoes: { value: string; label: string }[];
  onChange: (valores: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
}

/** Dropdown com caixinhas: escolhe várias opções (Região, Setores em que atua). */
export default function MultiSelecao({ valores, opcoes, onChange, placeholder = "Escolha", disabled }: Props) {
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fora = (e: MouseEvent) => {
      if (caixa.current && !caixa.current.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, []);

  const alternar = (v: string) =>
    onChange(valores.includes(v) ? valores.filter((x) => x !== v) : [...valores, v]);
  const rotulo = valores.length === 0 ? placeholder
    : valores.length <= 3 ? valores.join(", ") : `${valores.length} selecionados`;

  return (
    <div ref={caixa} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setAberto(!aberto)}
        className="flex w-full items-center justify-between rounded-lg border border-gray-200 bg-white px-3 py-2 text-left text-sm text-slate-900 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800/50 dark:text-white"
      >
        <span className={`truncate ${valores.length ? "" : "text-slate-400"}`}>{rotulo}</span>
        <ChevronDown size={16} className="flex-shrink-0 text-slate-400" />
      </button>
      {aberto && !disabled && (
        <div className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-800">
          {valores.length > 0 && (
            <button type="button" onClick={() => onChange([])}
              className="w-full px-3 py-1.5 text-left text-xs text-slate-500 hover:bg-gray-100 dark:hover:bg-slate-700/50">
              Limpar
            </button>
          )}
          {opcoes.map((o) => (
            <button key={o.value} type="button" onClick={() => alternar(o.value)}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-slate-900 hover:bg-gray-100 dark:text-white dark:hover:bg-slate-700/50">
              <span className={`flex h-4 w-4 items-center justify-center rounded border ${valores.includes(o.value) ? "border-emerald-500 bg-emerald-500 text-white" : "border-gray-300 dark:border-slate-600"}`}>
                {valores.includes(o.value) && <Check size={12} />}
              </span>
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Serviço** — em `frontend/src/services/parceriasService.ts`, perto de `consultarCnpj` (~L678):

```ts
export interface DadosCnpj {
  cnpj: string;
  razao_social: string | null;
  nome_fantasia: string | null;
  cidade: string | null;
  uf: string | null;
  cnae: string | null;
  cnae_descricao: string | null;
  setor_sugerido: string | null;
  fonte: string | null;
}
```

e, dentro do objeto do serviço:

```ts
  /** Dados públicos do CNPJ (Receita) para preencher a empresa. Não conta no limite de consultas. */
  async dadosDoCnpj(cnpj: string) {
    return (await api.get<DadosCnpj>(`${BASE}/cnpj/${limparDocumento(cnpj)}/dados`)).data;
  },
```

(importar `limparDocumento` de `../utils/formatters` se ainda não estiver importado.)

- [ ] **Step 4:** em `campos.ts`, remover de `DICA` as chaves `partner_type`, `origin`, `segment`, `region`, `company_segment` e `company_state` (viraram lista; placeholder não se aplica).

- [ ] **Step 5:** `cd frontend && npm run type-check`. Expected: sem erros.

- [ ] **Step 6: Commit** (perguntar antes) — `feat(parcerias): listas e multisselecao no front`.

---

### Task 7: Oportunidade no front — UF, Segmento e preenchimento pelo CNPJ

**Files:**
- Modify: `frontend/src/components/parcerias/NovaOportunidadeModal.tsx`
- Modify: `frontend/src/pages/parcerias/OportunidadeDetalhe.tsx` (~L328-330 Setor; ~L381 Segmento; ~L383 UF)

- [ ] **Step 1: NovaOportunidadeModal**

Imports:

```ts
import { SEGMENTOS_POR_SETOR, opcoesComAntigo, opcoesDeUf } from "../../constants/listasParcerias";
```

`VAZIO` ganha `company_segment: ""`.

Trocar `consultar` por (preenche só o que está vazio; falha na Receita não atrapalha):

```ts
  const consultar = async () => {
    setConsultando(true);
    try {
      const c = await parceriasService.consultarCnpj(form.cnpj ?? "");
      setConsulta(c);
      if (c.resultado !== "vermelho" || gestao) {
        parceriasService.dadosDoCnpj(form.cnpj ?? "").then((d) => setForm((f) => ({
          ...f,
          company_name: f.company_name || d.razao_social || "",
          company_city: f.company_city || d.cidade || "",
          company_state: f.company_state || d.uf || "",
          sector: f.sector || d.setor_sugerido || "",
        }))).catch(() => undefined);
      }
    } catch (e) {
      setConsulta(null);
      showError(mensagemDeErro(e, "Erro ao consultar o CNPJ."));
    } finally {
      setConsultando(false);
    }
  };
```

Setor (trocar limpa o segmento) e Segmento novo, no lugar do bloco "Setor da empresa" (L164-166):

```tsx
        <FormField label="Setor da empresa" required>
          <SelectMenu value={form.sector ?? ""} placeholder="Escolha" options={opcoes(SECTORS)}
            onChange={(v) => setForm({ ...form, sector: v, company_segment: "" })} />
        </FormField>
        <FormField label="Segmento">
          <SelectMenu value={form.company_segment ?? ""} placeholder={form.sector ? "Escolha" : "Escolha o setor antes"}
            disabled={!form.sector}
            options={[{ value: "", label: "Nenhum" }, ...opcoesComAntigo(SEGMENTOS_POR_SETOR[form.sector ?? ""] ?? [])]}
            onChange={(v) => setForm({ ...form, company_segment: v })} />
        </FormField>
```

UF (L175):

```tsx
        <FormField label="UF" required error={erros.company_state}>
          <SelectMenu value={form.company_state ?? ""} placeholder="Escolha" options={opcoesDeUf()}
            onChange={(v) => setForm({ ...form, company_state: v })} />
        </FormField>
```

Ajustar o `subtitle` do modal para: "Consulte o CNPJ primeiro: a empresa é preenchida pela Receita. Entra em Novo Lead com a elegibilidade Em análise."

- [ ] **Step 2: OportunidadeDetalhe**

Imports iguais. Setor (L328-330): `onChange={(v) => setForm({ ...form, sector: v, company_segment: "" })}`.
Segmento (L381):

```tsx
              <FormField label="Segmento">
                <SelectMenu value={form.company_segment ?? ""} disabled={!podeEditar || !form.sector}
                  placeholder={form.sector ? "Escolha" : "Escolha o setor antes"}
                  options={[{ value: "", label: "Nenhum" },
                    ...opcoesComAntigo(SEGMENTOS_POR_SETOR[form.sector ?? ""] ?? [], op?.company_segment)]}
                  onChange={(v) => setForm({ ...form, company_segment: v })} />
              </FormField>
```

UF (L383):

```tsx
              <FormField label="UF" required error={erroDe("company_state")}>
                <SelectMenu value={form.company_state ?? ""} disabled={!podeEditar} placeholder="Escolha"
                  options={opcoesDeUf(op?.company_state)} onChange={(v) => setForm({ ...form, company_state: v })} />
              </FormField>
```

Observação: o Salvar da oportunidade manda só o que mudou? Conferir em `salvar` (OportunidadeDetalhe). Se mandar o form inteiro, um segmento antigo em texto voltaria ao backend e seria recusado: nesse caso, mandar `company_segment` só quando `form.company_segment !== (op.company_segment ?? "")`.

- [ ] **Step 3:** `npm run type-check && npm run build`. Expected: sem erros.

- [ ] **Step 4: Commit** (perguntar antes) — `feat(parcerias): UF e segmento em lista na oportunidade e empresa preenchida pelo CNPJ`.

---

### Task 8: Parceiro no front — listas, CNPJ obrigatório, Responsável H&S, aba Oportunidades

**Files:**
- Modify: `frontend/src/components/parcerias/NovoParceiroModal.tsx`
- Modify: `frontend/src/pages/parcerias/ParceiroDetalhe.tsx`

- [ ] **Step 1: Componente dos 4 campos de lista** — criar dentro de `frontend/src/components/parcerias/CamposDeListaDoParceiro.tsx` para usar nos dois lugares:

```tsx
import { FormField, SelectMenu } from "../common";
import { SECTORS } from "../../constants/blueprintOptions";
import {
  ORIGENS_DO_PARCEIRO, SEP_SETORES, SEP_UFS, TIPOS_DE_PARCEIRO, UFS, opcoesComAntigo, separar,
} from "../../constants/listasParcerias";
import type { Parceiro, ParceiroForm } from "../../services/parceriasService";
import MultiSelecao from "./MultiSelecao";

interface Props {
  form: ParceiroForm;
  setForm: (f: ParceiroForm) => void;
  /** O parceiro salvo (para mostrar valor antigo fora da lista). */
  salvo?: Parceiro | null;
  disabled?: boolean;
}

/** Tipo, Origem, Região (UFs) e Setores em que atua — listas fechadas (Klose, item 4). */
export default function CamposDeListaDoParceiro({ form, setForm, salvo, disabled }: Props) {
  const antigo = (lista: string[], valor?: string | null) =>
    valor && separar(valor, ",").some((v) => !lista.includes(v)) ? valor : null;
  const regiaoAntiga = antigo(UFS.map((u) => u.sigla), salvo?.region);
  const setoresAntigos = salvo?.segment && separar(salvo.segment, SEP_SETORES).some((s) => !SECTORS.includes(s))
    ? salvo.segment : null;
  return (
    <>
      <FormField label="Tipo de parceiro">
        <SelectMenu value={form.partner_type ?? ""} disabled={disabled} placeholder="Escolha"
          options={[{ value: "", label: "Nenhum" }, ...opcoesComAntigo(TIPOS_DE_PARCEIRO, salvo?.partner_type)]}
          onChange={(v) => setForm({ ...form, partner_type: v })} />
      </FormField>
      <FormField label="Origem do parceiro">
        <SelectMenu value={form.origin ?? ""} disabled={disabled} placeholder="Escolha"
          options={[{ value: "", label: "Nenhuma" }, ...opcoesComAntigo(ORIGENS_DO_PARCEIRO, salvo?.origin)]}
          onChange={(v) => setForm({ ...form, origin: v })} />
      </FormField>
      <FormField label="Região (UFs)" hint={regiaoAntiga ? `Antes: ${regiaoAntiga}` : undefined}>
        <MultiSelecao disabled={disabled} placeholder="Escolha as UFs"
          valores={regiaoAntiga && form.region === regiaoAntiga ? [] : separar(form.region, SEP_UFS)}
          opcoes={UFS.map((u) => ({ value: u.sigla, label: `${u.sigla} — ${u.nome}` }))}
          onChange={(v) => setForm({ ...form, region: [...v].sort().join(SEP_UFS) })} />
      </FormField>
      <FormField label="Setores em que atua" hint={setoresAntigos ? `Antes: ${setoresAntigos}` : undefined}>
        <MultiSelecao disabled={disabled} placeholder="Escolha os setores"
          valores={setoresAntigos && form.segment === setoresAntigos ? [] : separar(form.segment, SEP_SETORES)}
          opcoes={SECTORS.map((s) => ({ value: s, label: s }))}
          onChange={(v) => setForm({ ...form, segment: SECTORS.filter((s) => v.includes(s)).join(SEP_SETORES) })} />
      </FormField>
    </>
  );
}
```

- [ ] **Step 2: NovoParceiroModal**
  - Trocar os `Input` de `partner_type` (L154), `origin` (L162), `segment` (L163) e `region` (L164) por `<CamposDeListaDoParceiro form={form} setForm={setForm} />` (no lugar do primeiro; remover os outros três).
  - CNPJ obrigatório: `<FormField label="CNPJ" required error={erros.cnpj}>` e `podeSalvar` da empresa passa a exigir `cnpjValido(form.cnpj ?? "")` (importar de `./campos`).
  - Nome pelo CNPJ: no `Input` do CNPJ, `onBlur={preencherPeloCnpj}` com:

```ts
  const preencherPeloCnpj = () => {
    if (!cnpjValido(form.cnpj ?? "") || form.name?.trim()) return;
    parceriasService.dadosDoCnpj(form.cnpj ?? "")
      .then((d) => setForm((f) => ({ ...f, name: f.name?.trim() ? f.name : d.razao_social ?? "" })))
      .catch(() => undefined);
  };
```

  - Responsável H&S (opcional): estado `const [usuariosHs, setUsuariosHs] = useState<{ value: string; label: string }[]>([]);`; no `useEffect` de abertura, carregar igual a `ParceiroDetalhe` (L87-97):

```ts
    userService.listActive().then((usuarios) => setUsuariosHs([
      { value: "", label: "Nenhum" },
      ...usuarios.filter((u) => PERFIS_RESPONSAVEL_HS.includes(u.role))
        .map((u) => ({ value: String(u.id), label: u.name })),
    ])).catch(() => setUsuariosHs([{ value: "", label: "Nenhum" }]));
```

  e o campo, depois de "Indicado por":

```tsx
            <FormField label="Responsável H&S" hint="Opcional. Quem treina e faz o onboarding.">
              <SelectMenu value={form.hs_owner_id ? String(form.hs_owner_id) : ""} placeholder="Nenhum"
                options={usuariosHs} onChange={(v) => setForm({ ...form, hs_owner_id: v ? Number(v) : null })} />
            </FormField>
```

  (`VAZIO` ganha `hs_owner_id: null`; importar `userService` e `PERFIS_RESPONSAVEL_HS`.)
  - Texto do rodapé: "O card entra em Potencial. CNPJ é obrigatório. O login do dono da empresa é criado depois, no card."

- [ ] **Step 3: ParceiroDetalhe — Dados do parceiro**
  - Tirar `partner_type`, `origin`, `segment`, `region` de `CAMPOS_TEXTO` (L25-35).
  - Depois do `.map` de `CAMPOS_TEXTO` em "Dados do parceiro" (L330-337), acrescentar `<CamposDeListaDoParceiro form={form} setForm={setForm} salvo={parceiro} disabled={!podeEditar} />`.

- [ ] **Step 4: ParceiroDetalhe — aba Oportunidades clicável**
  - Estados: `const [etapaAberta, setEtapaAberta] = useState<string | null>(null);` e `const [ops, setOps] = useState<Oportunidade[] | null>(null);` (importar `Oportunidade` e `Link` de `react-router-dom`).
  - Ao clicar num contador: `setEtapaAberta(etapaAberta === e.codigo ? null : e.codigo)` e, se `ops === null`, `parceriasService.listarOportunidades(id).then(setOps)`.
  - Trocar o `<div key={e.codigo} ...>` do contador por `<button type="button" key={e.codigo} onClick={() => abrirEtapa(e.codigo)} disabled={n === 0} className={... + (etapaAberta === e.codigo ? " ring-2 ring-emerald-500" : "")}>`.
  - Rótulo sem corte: trocar `truncate` por `leading-tight` no `<p>` do nome da etapa.
  - Abaixo da grade:

```tsx
          {etapaAberta && (
            <div className="rounded-lg border border-gray-200 dark:border-slate-700/50">
              {ops === null ? <p className="p-3 text-sm text-slate-400">Carregando…</p> : (
                ops.filter((o) => o.stage === etapaAberta).map((o) => (
                  <Link key={o.id} to={`/parcerias/oportunidades/${o.id}`}
                    className="flex items-center justify-between gap-3 border-b border-gray-100 px-3 py-2 text-sm last:border-b-0 hover:bg-gray-50 dark:border-slate-700/50 dark:hover:bg-slate-800/50">
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-slate-900 dark:text-white">{o.title}</span>
                      <span className="block truncate text-xs text-slate-500">{o.company_name}{o.seller_name ? ` · ${o.seller_name}` : ""}</span>
                    </span>
                    <span className="flex-shrink-0 text-slate-700 dark:text-slate-300">
                      {Number(o.total_value ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </span>
                  </Link>
                ))
              )}
            </div>
          )}
```

  (confirmar no tipo `Oportunidade` de `parceriasService.ts` os nomes `seller_name` e `total_value`; o backend os devolve em `oportunidades_out`.)

- [ ] **Step 5:** `npm run type-check && npm run build`. Expected: sem erros.

- [ ] **Step 6: Commit** (perguntar antes) — `feat(parcerias): campos do parceiro em lista, CNPJ obrigatorio e aba Oportunidades clicavel`.

---

### Task 9: Verificação e release

- [ ] **Step 1:** suíte de Parcerias: `docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit -k "parcerias or liberacoes or cnpj" -q -p no:cacheprovider`. Expected: tudo passa.
- [ ] **Step 2:** front `npm run type-check && npm run build`.
- [ ] **Step 3: Versão** — a próxima livre no `CHANGELOG.md` no momento (hoje a última é 1.11.39; se a feature de vários contatos sair antes, esta vira a seguinte). Três lugares: `CHANGELOG.md` (entre `## [Não lançado]` e a última versão), `frontend/src/components/common/ChangelogModal.tsx` (item no topo, mesmo formato) e rodapé de `frontend/src/layouts/MainLayout.tsx`.

Texto do CHANGELOG:

```markdown
## [1.11.XX] - dd/mm/aaaa

### Alterado
- **Parcerias — listas fechadas (feedback da Klose):** UF da oportunidade em lista; Segmento passa a depender do Setor; no parceiro, Tipo, Origem, Região (UFs, várias) e Setores em que atua (vários) viram listas. Empresa indicada por hunter recebe a origem "Indicação de hunter" sozinha.
- **Novo Parceiro:** CNPJ obrigatório e validado; Responsável H&S (opcional) já no cadastro.

### Adicionado
- **Empresa preenchida pelo CNPJ:** na Nova Oportunidade, depois do Consultar, razão social, cidade, UF e um Setor sugerido pelo CNAE vêm da Receita (só nos campos vazios). No Novo Parceiro, o nome.
- **Aba Oportunidades do parceiro:** os contadores por etapa abrem a lista das oportunidades.
```

ChangelogModal (tipo `"feature"`), textos curtos:
- "Parcerias: UF, Segmento (pelo Setor), Tipo, Origem, Região e Setores em que atua agora são listas."
- "Nova Oportunidade: a empresa é preenchida pela Receita depois do Consultar."
- "Novo Parceiro: CNPJ obrigatório e Responsável H&S no cadastro."
- "Card do parceiro: os contadores da aba Oportunidades abrem a lista."

- [ ] **Step 4: Commit de release** (perguntar antes) — `chore(release): v1.11.XX`.
- [ ] **Step 5: Passar ao usuário:** sem migration; testar no homo a Nova Oportunidade com um CNPJ real (preenchimento) e o Novo Parceiro sem CNPJ (deve barrar). Avisar que os cards de teste do homo com texto livre mostram "(antigo)" até alguém trocar.
