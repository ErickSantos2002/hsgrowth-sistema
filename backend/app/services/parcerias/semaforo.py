"""
Semáforo da Consulta de CNPJ (Parcerias, Entrega 2).

Cruza o CNPJ com os cards de Vendas (pelo cliente vinculado) e com as
oportunidades de todos os parceiros, seguindo a Aba 2 do documento:
negociação aberta e protegida (regras 1, 4 e 5), compra nos últimos 30 dias
(regra 2), perda nos últimos 90 dias (regra 6) e outra unidade da mesma
empresa (regra 8). Serviço não entra. Desde a Entrega C (Klose, 09/12/2026), o
registro aberto e parado (sem proteção) também bloqueia, com o motivo "parado":
quem quiser cadastrar pede liberação à H&S.
"""
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta, timezone
from typing import Iterable, List, Optional, Tuple

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.board import Board
from app.models.card import Card
from app.models.card_list_history import CardListHistory
from app.models.card_note import CardNote
from app.models.card_task import CardTask
from app.models.client import Client
from app.models.list import List as Lista
from app.models.partner_activity import PartnerActivity
from app.models.partner_opportunity import PartnerOpportunity
from app.services.parcerias.etapas import ETAPAS_OPORTUNIDADE, nome_da_etapa
from app.services.parcerias.regras_cnpj import PADRAO, Regras
from app.services.parcerias.regras_cnpj import regras as regras_do_banco

# Os prazos (proteção, compra recente, perda recente) vêm da configuração
# (regras_cnpj, tabela cnpj_rules_config); 0 dias desliga a regra.

# Entre vermelhos, a mensagem segue esta ordem.
ORDEM_VERMELHOS = ("em_negociacao", "compra_recente", "perdida_recente", "parado")
MOTIVOS = {
    "livre": "Livre",
    "em_negociacao": "Em negociação",
    "compra_recente": "Compra recente",
    "perdida_recente": "Perdida há pouco",
    "parado": "Parado",
    "outra_unidade": "Outra unidade",
}


def _naive(dt: datetime) -> datetime:
    """Anotações gravam com fuso; o resto do banco é UTC sem fuso."""
    if dt.tzinfo is not None:
        return dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


def protegido(agora: datetime, prazos: Iterable[Optional[datetime]],
              movimentos: Iterable[Optional[datetime]], dias: int = PADRAO.protecao) -> bool:
    """
    Aberto e protegido: tem atividade em aberto que não está atrasada há mais
    de N dias (agendada para daqui a 2 meses protege) ou teve movimento nos
    últimos N dias. Atividade em aberto sem data não conta. N = 0 desliga.
    """
    if dias <= 0:
        return False
    limite = agora - timedelta(days=dias)
    if any(p is not None and _naive(p) >= limite for p in prazos):
        return True
    return any(m is not None and _naive(m) >= limite for m in movimentos)


def data_de_queda(prazos: Iterable[Optional[datetime]], movimentos: Iterable[Optional[datetime]],
                  dias: int = PADRAO.protecao) -> Optional[datetime]:
    """
    Quando a proteção cai (a mesma regra de `protegido`, olhando para a frente):
    a data mais recente entre as atividades em aberto e os movimentos, mais N dias.
    None = nada para proteger ou regra desligada (N = 0).
    Garantia: protegido(agora, ...) == (agora <= data_de_queda(...)).
    """
    if dias <= 0:
        return None
    datas = [_naive(d) for d in list(prazos) + list(movimentos) if d is not None]
    if not datas:
        return None
    return max(datas) + timedelta(days=dias)


def motivo_do_registro(agora: datetime, aberto: bool, protegido_: bool = False,
                       ganho_em: Optional[datetime] = None,
                       perdido_em: Optional[datetime] = None,
                       regras: Regras = PADRAO) -> Optional[Tuple[str, Optional[date]]]:
    """O que o registro bloqueia (motivo e data em que libera), ou None se não bloqueia."""
    if aberto:
        if protegido_:
            return ("em_negociacao", None)
        # Aberto e parado (Klose, 09/12/2026): bloqueia até a H&S liberar. Proteção 0 = regra desligada.
        return ("parado", None) if regras.protecao > 0 else None
    if ganho_em is not None:
        libera = _naive(ganho_em) + timedelta(days=regras.compra)
        return ("compra_recente", libera.date()) if libera > agora else None
    if perdido_em is not None:
        libera = _naive(perdido_em) + timedelta(days=regras.perda)
        return ("perdida_recente", libera.date()) if libera > agora else None
    return None


@dataclass
class Registro:
    """Um card de Vendas ou uma oportunidade que bloqueia o CNPJ (ou a raiz)."""
    tipo: str  # card | oportunidade
    id: int
    titulo: str
    onde: str
    responsavel: Optional[str]
    cnpj: str
    motivo: str
    libera_em: Optional[date]
    parceiro_id: Optional[int]
    parceiro: Optional[str]
    desde: datetime
    # Card de Vendas: responsável e SDR (o card do próprio vendedor não o bloqueia).
    donos: Tuple[int, ...] = ()
    # Último movimento (atividade, anotação, troca de etapa ou criação): "sem movimentação desde".
    ultimo_movimento: Optional[datetime] = None


@dataclass
class Situacao:
    resultado: str  # verde | amarelo | vermelho
    motivo: str
    libera_em: Optional[date]
    frase: str
    registros: List[Registro] = field(default_factory=list)


def _frase(motivo: str, libera_em: Optional[date]) -> str:
    data = libera_em.strftime("%d/%m/%Y") if libera_em else ""
    return {
        "livre": "Pode cadastrar.",
        "em_negociacao": "Esta empresa já está em negociação.",
        "compra_recente": f"Cliente com compra recente. Disponível a partir de {data}.",
        "perdida_recente": f"Negociação encerrada há pouco. Disponível a partir de {data}.",
        "parado": "Existe um registro parado com esta empresa. Para cadastrar, peça liberação à H&S.",
        "outra_unidade": "Outra unidade desta empresa já está com a H&S ou com um parceiro. O cadastro entra para análise da H&S.",
    }[motivo]


def juntar(cnpj: str, registros: List[Registro]) -> Situacao:
    """O pior caso vence: mesmo CNPJ = vermelho; só outra unidade = amarelo."""
    mesmos = [r for r in registros if r.cnpj == cnpj]
    if mesmos:
        motivo = min((r.motivo for r in mesmos), key=ORDEM_VERMELHOS.index)
        datas = [r.libera_em for r in mesmos if r.libera_em]
        libera = None if motivo in ("em_negociacao", "parado") or not datas else max(datas)
        return Situacao("vermelho", motivo, libera, _frase(motivo, libera), registros)
    if registros:
        return Situacao("amarelo", "outra_unidade", None, _frase("outra_unidade", None), registros)
    return Situacao("verde", "livre", None, _frase("livre", None), [])


def _mais_recente(datas) -> Optional[datetime]:
    datas = [_naive(d) for d in datas if d is not None]
    return max(datas) if datas else None


# ─── Consultas no banco ──────────────────────────────────────────────────────

def _cnpj_sql(col):
    """Documento sem máscara e em maiúsculas (CNPJ com letras), em SQL portável (Postgres e SQLite)."""
    expr = func.upper(col)
    for ch in (".", "/", "-", " "):
        expr = func.replace(expr, ch, "")
    return expr


def _cards(db: Session, raiz: str, agora: datetime, regras: Regras = PADRAO) -> List[Registro]:
    doc = _cnpj_sql(Client.document)
    linhas = (
        db.query(Card, doc, Lista.name, Board.name)
        .join(Client, Card.client_id == Client.id)
        .join(Lista, Card.list_id == Lista.id)
        .join(Board, Lista.board_id == Board.id)
        .filter(
            Card.is_deleted.is_(False),
            Client.is_deleted.is_(False),
            func.length(doc) == 14,
            doc.like(f"{raiz}%"),
        )
        .all()
    )
    if not linhas:
        return []
    ids = [card.id for card, *_ in linhas]

    prazos, movimentos = {}, {}
    for t in db.query(CardTask).filter(CardTask.card_id.in_(ids)).all():
        if not t.is_completed and not t.is_cancelled:
            prazos.setdefault(t.card_id, []).append(t.due_date)
        movimentos.setdefault(t.card_id, []).extend([t.created_at, t.completed_at])
    for card_id, quando in (
        db.query(CardNote.card_id, func.max(CardNote.created_at))
        .filter(CardNote.card_id.in_(ids)).group_by(CardNote.card_id).all()
    ):
        movimentos.setdefault(card_id, []).append(quando)
    for card_id, quando in (
        db.query(CardListHistory.card_id, func.max(CardListHistory.entered_at))
        .filter(CardListHistory.card_id.in_(ids)).group_by(CardListHistory.card_id).all()
    ):
        movimentos.setdefault(card_id, []).append(quando)

    registros = []
    for card, documento, lista, board in linhas:
        aberto = card.is_won == 0
        resultado = motivo_do_registro(
            agora,
            aberto=aberto,
            protegido_=aberto and protegido(
                agora, prazos.get(card.id, []), movimentos.get(card.id, []) + [card.created_at],
                dias=regras.protecao,
            ),
            ganho_em=card.closed_at if card.is_won == 1 else None,
            perdido_em=card.closed_at if card.is_won == -1 else None,
            regras=regras,
        )
        if resultado:
            registros.append(Registro(
                tipo="card", id=card.id, titulo=card.title, onde=f"{board} · {lista}",
                responsavel=card.assigned_to.name if card.assigned_to else None,
                cnpj=documento, motivo=resultado[0], libera_em=resultado[1],
                parceiro_id=None, parceiro=None, desde=card.created_at,
                donos=tuple(i for i in (card.assigned_to_id, card.sdr_id) if i),
                ultimo_movimento=_mais_recente(movimentos.get(card.id, []) + [card.created_at]),
            ))
    return registros


def _oportunidades(db: Session, raiz: str, agora: datetime,
                   ignorar: Optional[int] = None, regras: Regras = PADRAO) -> List[Registro]:
    q = db.query(PartnerOpportunity).filter(
        PartnerOpportunity.is_deleted.is_(False),
        PartnerOpportunity.eligibility_status != "rejeitada",
        PartnerOpportunity.cnpj.like(f"{raiz}%"),
    )
    if ignorar is not None:
        q = q.filter(PartnerOpportunity.id != ignorar)
    ops = q.all()
    if not ops:
        return []

    prazos = {}
    for a in db.query(PartnerActivity).filter(
        PartnerActivity.opportunity_id.in_([o.id for o in ops]),
        PartnerActivity.category == "atividade",
        PartnerActivity.is_completed.is_(False),
    ).all():
        prazos.setdefault(a.opportunity_id, []).append(a.due_date)

    registros = []
    for o in ops:
        aberto = o.stage not in ("ganho", "perdido")
        resultado = motivo_do_registro(
            agora,
            aberto=aberto,
            protegido_=aberto and protegido(agora, prazos.get(o.id, []), [o.last_activity_at, o.created_at],
                                            dias=regras.protecao),
            ganho_em=o.won_at if o.stage == "ganho" else None,
            perdido_em=o.lost_at if o.stage == "perdido" else None,
            regras=regras,
        )
        if resultado:
            nome = o.partner.name if o.partner else ""
            registros.append(Registro(
                tipo="oportunidade", id=o.id, titulo=o.title,
                onde=f"Parceiro {nome} · {nome_da_etapa(ETAPAS_OPORTUNIDADE, o.stage)}",
                responsavel=o.seller.name if o.seller else None,
                cnpj=o.cnpj, motivo=resultado[0], libera_em=resultado[1],
                parceiro_id=o.partner_id, parceiro=nome, desde=o.created_at,
                ultimo_movimento=_mais_recente([o.last_activity_at, o.created_at]),
            ))
    return registros


def situacao(db: Session, cnpj: str, ignorar_oportunidade_id: Optional[int] = None,
             agora: Optional[datetime] = None, regras: Optional[Regras] = None) -> Situacao:
    """A cor do CNPJ (14 dígitos) contra Vendas e todos os parceiros."""
    agora = agora or datetime.utcnow()
    regras = regras or regras_do_banco(db)
    raiz = cnpj[:8]
    registros = _cards(db, raiz, agora, regras) + _oportunidades(db, raiz, agora, ignorar_oportunidade_id, regras)
    return juntar(cnpj, registros)


def protecao_de_parceiro(db: Session, cnpj: str, agora: Optional[datetime] = None,
                         regras: Optional[Regras] = None,
                         motivos: Tuple[str, ...] = ("em_negociacao",)) -> List[Registro]:
    """
    Oportunidades de parceiro abertas com exatamente este CNPJ. Padrão: só em negociação
    (faixa amarela no card de Vendas). A trava de Vendas pede também as paradas.
    Oportunidade ganha ou perdida não segura o vendedor.
    """
    agora = agora or datetime.utcnow()
    regras = regras or regras_do_banco(db)
    return [r for r in _oportunidades(db, cnpj[:8], agora, regras=regras)
            if r.cnpj == cnpj and r.motivo in motivos]


def protecao_de_vendas(db: Session, cnpj: str, user_id: int, ignorar_card_id: Optional[int] = None,
                       agora: Optional[datetime] = None, regras: Optional[Regras] = None) -> List[Registro]:
    """
    Cards de Vendas de OUTRO vendedor que seguram exatamente este CNPJ (negociação,
    compra recente, perda recente ou parado). O card de origem (vincular, reabrir, clonar)
    não conta, nem o card em que o usuário é o responsável ou o SDR, nem o card cujos
    donos são todos da dupla do card de origem (quem já trabalhava o card junto).
    """
    agora = agora or datetime.utcnow()
    regras = regras or regras_do_banco(db)
    dupla = {user_id}
    if ignorar_card_id:
        origem = db.query(Card.assigned_to_id, Card.sdr_id).filter(Card.id == ignorar_card_id).first()
        if origem:
            dupla.update(i for i in origem if i)
    return sorted(
        (r for r in _cards(db, cnpj[:8], agora, regras)
         if r.cnpj == cnpj and r.id != ignorar_card_id and user_id not in r.donos
         and not (r.donos and set(r.donos) <= dupla)),
        key=lambda r: r.desde,
    )
