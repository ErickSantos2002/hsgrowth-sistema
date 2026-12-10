"""
Quem o sistema sugere para receber o convite da reunião.

Os endereços vêm de três cadastros — o vendedor, a pessoa de contato e a
empresa —, e o vendedor decide quais usar. Antes a lista era montada em
silêncio e ninguém via quem ia receber.

Vêm marcados o vendedor e o e-mail principal de cada responsável do card (ou da
Pessoa 1, se ninguém estiver marcado). Os outros e-mails dessas pessoas e os das
demais pessoas do card ficam à mão, desmarcados.
"""
from typing import List

from sqlalchemy.orm import Session

from app.models.card import Card


def sugerir_convidados(db: Session, card: Card) -> List[dict]:
    """
    Returns:
        Lista de `{email, rotulo, marcado}`, sem endereços repetidos, na ordem
        em que a tela deve mostrar.
    """
    candidatos = []

    if card.assigned_to and card.assigned_to.email:
        candidatos.append((card.assigned_to.email, "Vendedor", True))

    from app.services.card_person_service import CardPersonService, email_principal

    pessoas_do_card = CardPersonService(db)
    vinculos = pessoas_do_card.listar(card)
    destinatarios = {p.id for p in pessoas_do_card.destinatarios(card)}

    for vinculo in vinculos:
        pessoa = vinculo.person
        if pessoa.id not in destinatarios:
            continue
        principal = email_principal(pessoa)
        for email, tipo in (
            (pessoa.email, "principal"),
            (pessoa.email_commercial, "comercial"),
            (pessoa.email_personal, "pessoal"),
        ):
            candidatos.append((email, f"{pessoa.name} ({tipo})", bool(email) and email.strip() == principal))

    for vinculo in vinculos:
        pessoa = vinculo.person
        if pessoa.id in destinatarios:
            continue
        principal = email_principal(pessoa)
        if principal:
            rotulo = next(
                (f"{pessoa.name} ({tipo})" for email, tipo in (
                    (pessoa.email, "principal"),
                    (pessoa.email_commercial, "comercial"),
                    (pessoa.email_personal, "pessoal"),
                    (pessoa.email_alternative, "alternativo"),
                ) if email and email.strip() == principal),
                f"{pessoa.name}",
            )
            candidatos.append((principal, rotulo, False))

    if card.client and card.client.email:
        candidatos.append((card.client.email, "Empresa", False))

    convidados: List[dict] = []
    vistos = set()
    for email, rotulo, marcado in candidatos:
        endereco = (email or "").strip()
        if not endereco or endereco.lower() in vistos:
            continue
        vistos.add(endereco.lower())
        convidados.append({"email": endereco, "rotulo": rotulo, "marcado": marcado})

    return convidados
