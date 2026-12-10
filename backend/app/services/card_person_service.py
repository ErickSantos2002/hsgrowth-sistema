"""
Pessoas de contato do card de Vendas (Pessoa 1, 2, 3…) e o check de Responsável.

`cards.person_id` continua existindo como "pessoa principal", mas só esta classe
grava nele: o primeiro responsável na ordem da lista; sem responsável, a
Pessoa 1; sem ninguém, NULL. Assim o resto do sistema (proposta, webhooks,
exportação) segue lendo uma pessoa só e já pega a certa.

E-mails e convites vão para os "destinatários": os responsáveis marcados, ou a
Pessoa 1 quando ninguém está marcado.
"""
from typing import List, Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.card import Card
from app.models.card_person import CardPerson
from app.models.person import Person
from app.models.user import User
from app.repositories.activity_repository import ActivityRepository
from app.repositories.card_person_repository import CardPersonRepository

BOARD_PROSPECCAO = 6
BOARD_AQUISICAO = 7
# Board 6 por POSIÇÃO, mesma convenção de card_service._validate_stage_advancement:
# 0 Lead Novo, 1 Prospecção, 2 Conectado, 3 Reagendamento, 4 Agendado, 5 Perdido.
INDICES_PROSPECCAO_EXIGEM_RESPONSAVEL = {3, 4}

MSG_ULTIMO_RESPONSAVEL = "Marque outro responsável antes de remover este."


def email_principal(pessoa: Person) -> Optional[str]:
    """Primeiro e-mail preenchido entre principal, comercial, pessoal e alternativo."""
    for email in (pessoa.email, pessoa.email_commercial, pessoa.email_personal, pessoa.email_alternative):
        if email and email.strip():
            return email.strip()
    return None


class CardPersonService:

    def __init__(self, db: Session):
        self.db = db
        self.repo = CardPersonRepository(db)
        self.activities = ActivityRepository(db)

    # ── Leitura ──────────────────────────────────────────────────────────────

    def listar(self, card: Card) -> List[CardPerson]:
        """Pessoas do card em ordem. Card criado pelos caminhos antigos
        (create_card, importação, integração) só tem cards.person_id: essa
        pessoa entra no fim da lista, sem check, na primeira leitura."""
        vinculos = self.repo.listar(card.id)
        if card.person_id and all(v.person_id != card.person_id for v in vinculos):
            self.repo.adicionar(card.id, card.person_id, position=len(vinculos) + 1)
            self.db.commit()
            vinculos = self.repo.listar(card.id)
        return vinculos

    def destinatarios(self, card: Card) -> List[Person]:
        vinculos = self.listar(card)
        responsaveis = [v.person for v in vinculos if v.is_responsible]
        if responsaveis:
            return responsaveis
        return [vinculos[0].person] if vinculos else []

    def emails_destinatarios(self, card: Card) -> List[str]:
        """Principal, comercial e pessoal de cada destinatário, sem repetir —
        o mesmo critério que antes valia para a pessoa única."""
        emails: List[str] = []
        for pessoa in self.destinatarios(card):
            for email in (pessoa.email, pessoa.email_commercial, pessoa.email_personal):
                email = (email or "").strip()
                if email and email not in emails:
                    emails.append(email)
        return emails

    def exige_responsavel(self, card: Card) -> bool:
        """Do Agendado em diante (Reagendamento/Agendado e todo o board
        Aquisição, menos Perdido) o card não pode ficar sem responsável."""
        from app.models.list import List as ListModel

        lista = self.db.query(ListModel).filter(ListModel.id == card.list_id).first()
        if lista is None:
            return False
        if lista.board_id == BOARD_AQUISICAO:
            return not (lista.is_lost_stage or "perdido" in (lista.name or "").lower())
        if lista.board_id == BOARD_PROSPECCAO:
            ids = [
                lista_id for (lista_id,) in
                self.db.query(ListModel.id)
                .filter(ListModel.board_id == BOARD_PROSPECCAO)
                .order_by(ListModel.position.asc())
                .all()
            ]
            return lista.id in ids and ids.index(lista.id) in INDICES_PROSPECCAO_EXIGEM_RESPONSAVEL
        return False

    def pendencias_lead_novo(self, card: Card) -> List[str]:
        """Lead Novo → Prospecção: ao menos 1 pessoa no card."""
        return [] if self.listar(card) else ["contato vinculado ao negócio"]

    def pendencias_agendado(self, card: Card) -> List[str]:
        """Conectado → Agendado: ao menos 1 responsável, e cada um com nome,
        e-mail, cargo e área (o convite vai para todos os marcados)."""
        responsaveis = [v.person for v in self.listar(card) if v.is_responsible]
        if not responsaveis:
            return ["ao menos 1 contato marcado como responsável"]
        faltas: List[str] = []
        for pessoa in responsaveis:
            nome = (pessoa.name or "").strip() or f"pessoa #{pessoa.id}"
            if not (pessoa.name or "").strip():
                faltas.append(f"nome do contato ({nome})")
            if not email_principal(pessoa):
                faltas.append(f"e-mail do contato ({nome})")
            if not (pessoa.position or "").strip():
                faltas.append(f"cargo do contato ({nome})")
            if not (pessoa.area or "").strip():
                faltas.append(f"área/departamento do contato ({nome})")
        return faltas

    # ── Escrita ──────────────────────────────────────────────────────────────

    def vincular(self, card: Card, person_id: int, user: User) -> List[CardPerson]:
        pessoa = self.db.query(Person).filter(Person.id == person_id).first()
        if pessoa is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pessoa não encontrada")
        vinculos = self.listar(card)
        if any(v.person_id == person_id for v in vinculos):
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Esta pessoa já está no negócio.")

        self.repo.adicionar(card.id, person_id, position=len(vinculos) + 1, created_by_id=user.id)
        self.sincronizar_principal(card)
        self.db.commit()
        self._registrar(card, user, "person_linked", f"Pessoa '{pessoa.name}' vinculada ao card", person_id)
        return self.repo.listar(card.id)

    def desvincular(self, card: Card, person_id: int, user: User) -> List[CardPerson]:
        vinculo = self._vinculo(card, person_id)
        if vinculo.is_responsible:
            self._barrar_ultimo_responsavel(card)
        nome = vinculo.person.name

        self.repo.remover(vinculo)
        self.repo.renumerar(card.id)
        self.sincronizar_principal(card)
        self.db.commit()
        self._registrar(card, user, "person_unlinked", f"Pessoa '{nome}' desvinculada do card", person_id)
        return self.repo.listar(card.id)

    def marcar_responsavel(self, card: Card, person_id: int, valor: bool, user: User) -> List[CardPerson]:
        vinculo = self._vinculo(card, person_id)
        if vinculo.is_responsible == valor:
            return self.repo.listar(card.id)
        if not valor:
            self._barrar_ultimo_responsavel(card)

        vinculo.is_responsible = valor
        self.sincronizar_principal(card)
        self.db.commit()
        if valor:
            tipo, texto = "person_responsible_set", "marcada como responsável"
        else:
            tipo, texto = "person_responsible_unset", "desmarcada como responsável"
        self._registrar(card, user, tipo, f"Pessoa '{vinculo.person.name}' {texto}", person_id)
        return self.repo.listar(card.id)

    def mover(self, card: Card, person_id: int, direcao: str, user: User) -> List[CardPerson]:
        if direcao not in ("subir", "descer"):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Direção inválida: use 'subir' ou 'descer'.",
            )
        vinculos = self.listar(card)
        indice = next((i for i, v in enumerate(vinculos) if v.person_id == person_id), None)
        if indice is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pessoa não está neste negócio.")
        vizinho = indice - 1 if direcao == "subir" else indice + 1
        if vizinho < 0 or vizinho >= len(vinculos):
            return vinculos

        a, b = vinculos[indice], vinculos[vizinho]
        a.position, b.position = b.position, a.position
        self.sincronizar_principal(card)
        self.db.commit()
        return self.repo.listar(card.id)

    def copiar(self, origem: Card, destino: Card) -> None:
        """Deixa a lista do destino igual à da origem (ordem e checks).
        Usado ao reabrir e ao clonar card."""
        for vinculo in self.repo.listar(destino.id):
            self.repo.remover(vinculo)
        for vinculo in self.listar(origem):
            self.repo.adicionar(
                destino.id, vinculo.person_id, position=vinculo.position,
                is_responsible=vinculo.is_responsible, created_by_id=vinculo.created_by_id,
            )
        self.repo.renumerar(destino.id)
        self.sincronizar_principal(destino)
        self.db.commit()

    def remover_pessoa_de_todos(self, person_id: int) -> None:
        """Antes de excluir a pessoa do cadastro: tira dos cards e recalcula a
        principal de cada um. Não respeita o bloqueio do último responsável —
        é uma ação do cadastro de Pessoas, não do card."""
        for card_id in self.repo.cards_da_pessoa(person_id):
            vinculo = self.repo.buscar(card_id, person_id)
            self.repo.remover(vinculo)
            self.repo.renumerar(card_id)
            card = self.db.query(Card).filter(Card.id == card_id).first()
            if card is not None:
                self.sincronizar_principal(card)
        self.db.commit()

    def sincronizar_principal(self, card: Card) -> None:
        """cards.person_id = primeiro responsável; sem responsável, Pessoa 1."""
        self.db.flush()
        vinculos = self.repo.listar(card.id)
        principal = next((v for v in vinculos if v.is_responsible), None)
        if principal is None and vinculos:
            principal = vinculos[0]
        card.person_id = principal.person_id if principal else None
        self.db.flush()

    # ── Internos ─────────────────────────────────────────────────────────────

    def _vinculo(self, card: Card, person_id: int) -> CardPerson:
        self.listar(card)
        vinculo = self.repo.buscar(card.id, person_id)
        if vinculo is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pessoa não está neste negócio.")
        return vinculo

    def _barrar_ultimo_responsavel(self, card: Card) -> None:
        responsaveis = [v for v in self.repo.listar(card.id) if v.is_responsible]
        if len(responsaveis) <= 1 and self.exige_responsavel(card):
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=MSG_ULTIMO_RESPONSAVEL)

    def _registrar(self, card: Card, user: User, tipo: str, descricao: str, person_id: int) -> None:
        self.activities.create(
            card_id=card.id,
            user_id=user.id,
            activity_type=tipo,
            description=descricao,
            activity_metadata={"person_id": person_id},
        )
