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
