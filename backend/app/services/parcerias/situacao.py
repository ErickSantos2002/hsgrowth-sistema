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
    Só conta para quem já aceitou os termos (Potencial/Convidado não guardam evidência).
    Bloqueado/Perdido não mudam de situação, mas a evidência fica guardada para a volta.
    Quem chama faz o commit.
    """
    p = op.partner
    if p is None or p.activation_evidence or not p.terms_accepted_at or p.stage in ("potencial", "convidado"):
        return
    p.activation_evidence = evidencia
    p.activated_at = datetime.utcnow()
    p.activation_opportunity_id = op.id
    if p.stage == "ativo":
        p.stage = "ativado"
        atividades.registrar_evento(db, user, f"Parceiro ativado ({EVIDENCIAS[evidencia]})",
                                    partner_id=p.id, tipo="card_won")
