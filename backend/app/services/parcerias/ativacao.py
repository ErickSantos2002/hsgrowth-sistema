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
