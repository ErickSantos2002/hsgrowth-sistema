"""
Endpoints de ServiceBoards (Boards de Serviços).
Completamente independentes dos boards de vendas.
"""
import asyncio
import json
from typing import Any, List, Optional
from fastapi import APIRouter, BackgroundTasks, Depends, Query, Path, HTTPException, Request, status, UploadFile, File
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy.orm import Session

from app.api.deps import get_db, get_current_active_user, require_manager_or_admin, require_not_viewer, require_role, require_service_access, via_agente, MSG_AGENTE_403
from app.core import realtime
from app.services.service_board_service import ServiceBoardService, deal_value_by_card
from app.schemas.service_board import (
    ServiceBoardCreate, ServiceBoardUpdate, ServiceBoardResponse,
    ServiceBoardListResponse, ServiceBoardDuplicateRequest,
    ServiceListCreate, ServiceListUpdate, ServiceListResponse, ServiceListMoveRequest,
    ServiceCardCreate, ServiceCardUpdate, ServiceCardResponse,
    ServiceCardListResponse, ServiceCardMoveRequest,
    ServiceCardProductCreate, ServiceCardProductUpdate,
    ServiceCardProductResponse, ServiceCardProductSummary,
    PullDevicesRequest, RelatedDevicesCard,
    ServiceCardActivityCreate, ServiceCardActivityUpdate,
    ServiceCardActivityResponse, ServiceCardActivityComplete,
)
from app.schemas.service import (
    ServiceCardServiceCreate, ServiceCardServiceUpdate,
    ServiceCardServiceResponse, ServiceCardServiceSummary,
)
from app.models.user import User
from app.models.audit_log import AuditLog
from app.models.service_board import ServiceBoard

router = APIRouter()

# Router SEM a dependency global require_service_access (aplicada ao `router` no
# include_router). O stream SSE é autenticado pelo TICKET (query param), pois o
# EventSource do navegador não envia header Authorization — uma dependency de
# sessão daria 401. O acesso é garantido na emissão do ticket (POST /stream-ticket,
# esse sim protegido). Ver app/api/v1/__init__.py.
stream_router = APIRouter()


# ─── Boards ───────────────────────────────────────────────────────────────────

@router.get("", response_model=ServiceBoardListResponse)
async def list_service_boards(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    is_deleted: Optional[bool] = Query(None),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    return svc.list_boards(page=page, page_size=page_size, is_deleted=is_deleted)


@router.get("/{board_id}", response_model=ServiceBoardResponse)
async def get_service_board(
    board_id: int = Path(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    board = svc.get_board(board_id)
    lists_count = svc.repo.count_lists_by_board(board_id)
    cards_count = svc.repo.count_cards_by_board(board_id)
    return ServiceBoardResponse(
        id=board.id,
        name=board.name,
        description=board.description,
        color=board.color,
        icon=board.icon,
        is_deleted=board.is_deleted,
        created_at=board.created_at,
        updated_at=board.updated_at,
        lists_count=lists_count,
        cards_count=cards_count,
    )


@router.post("/{board_id}/stream-ticket", summary="Ticket efemero p/ o stream do board (Servicos)")
async def service_stream_ticket(
    board_id: int = Path(...),
    current_user: User = Depends(require_service_access()),
    db: Session = Depends(get_db),
):
    # require_service_access() garante o gate do modulo (admin/gerente/servico).
    # O ticket so e emitido para quem tem acesso; o /stream confia no ticket
    # (EventSource nao manda Authorization header).
    if not db.query(ServiceBoard.id).filter(ServiceBoard.id == board_id).first():
        raise HTTPException(status_code=404, detail="Board de servico nao encontrado")
    return {"ticket": realtime.create_stream_ticket(current_user.email, "service", board_id)}


@stream_router.get("/{board_id}/stream", summary="Stream SSE de movimentos de card (Servicos)")
async def service_board_stream(
    board_id: int = Path(...),
    ticket: str = Query(...),
    db: Session = Depends(get_db),
):
    payload = realtime.decode_stream_ticket(ticket)
    if not payload or payload.get("board_scope") != "service" or payload.get("board_id") != board_id:
        raise HTTPException(status_code=401, detail="Ticket invalido")
    if not db.query(ServiceBoard.id).filter(ServiceBoard.id == board_id).first():
        raise HTTPException(status_code=404, detail="Board de servico nao encontrado")

    key = realtime.channel_key("service", board_id)

    async def gen():
        q = realtime.subscribe(key)
        try:
            yield ": connected\n\n"
            while True:
                try:
                    event = await asyncio.wait_for(q.get(), timeout=20)
                    yield f"data: {json.dumps(event, ensure_ascii=False)}\n\n"
                except asyncio.TimeoutError:
                    yield ": ping\n\n"
        finally:
            realtime.unsubscribe(key, q)

    return StreamingResponse(
        gen(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@router.post("", response_model=ServiceBoardResponse, status_code=201)
async def create_service_board(
    data: ServiceBoardCreate,
    current_user: User = Depends(require_not_viewer()),
    db: Session = Depends(get_db),
) -> Any:
    if current_user.role.name.lower() not in ["admin", "manager"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Apenas administradores e gerentes podem criar boards")
    svc = ServiceBoardService(db)
    board = svc.create_board(data, current_user)
    return ServiceBoardResponse(
        id=board.id,
        name=board.name,
        description=board.description,
        color=board.color,
        icon=board.icon,
        is_deleted=board.is_deleted,
        created_at=board.created_at,
        updated_at=board.updated_at,
    )


@router.put("/{board_id}", response_model=ServiceBoardResponse)
async def update_service_board(
    board_id: int = Path(...),
    data: ServiceBoardUpdate = ...,
    current_user: User = Depends(require_not_viewer()),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    board = svc.update_board(board_id, data, current_user)
    return ServiceBoardResponse(
        id=board.id,
        name=board.name,
        description=board.description,
        color=board.color,
        icon=board.icon,
        is_deleted=board.is_deleted,
        created_at=board.created_at,
        updated_at=board.updated_at,
    )


@router.delete("/{board_id}")
async def delete_service_board(
    board_id: int = Path(...),
    current_user: User = Depends(require_not_viewer()),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    svc.delete_board(board_id, current_user)
    return {"message": "Board de serviços deletado com sucesso"}


@router.post("/{board_id}/duplicate", response_model=ServiceBoardResponse, status_code=201)
async def duplicate_service_board(
    board_id: int = Path(...),
    data: ServiceBoardDuplicateRequest = ...,
    current_user: User = Depends(require_not_viewer()),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    board = svc.duplicate_board(board_id, data.new_name, data.copy_lists, current_user)
    return ServiceBoardResponse(
        id=board.id,
        name=board.name,
        description=board.description,
        color=board.color,
        icon=board.icon,
        is_deleted=board.is_deleted,
        created_at=board.created_at,
        updated_at=board.updated_at,
    )


# ─── Lists ────────────────────────────────────────────────────────────────────

@router.get("/{board_id}/lists", response_model=List[ServiceListResponse])
async def list_service_lists(
    board_id: int = Path(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    return svc.list_lists(board_id)


@router.post("/{board_id}/lists", response_model=ServiceListResponse, status_code=201)
async def create_service_list(
    board_id: int = Path(...),
    data: ServiceListCreate = ...,
    current_user: User = Depends(require_not_viewer()),
    db: Session = Depends(get_db),
) -> Any:
    if current_user.role.name.lower() not in ["admin", "manager"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Apenas administradores e gerentes podem criar listas")
    svc = ServiceBoardService(db)
    list_data = ServiceListCreate(
        board_id=board_id,
        name=data.name,
        color=data.color,
        position=data.position,
        is_done_stage=data.is_done_stage,
        is_lost_stage=data.is_lost_stage,
        is_entry_stage=data.is_entry_stage,
    )
    lst = svc.create_list(list_data, current_user)
    return ServiceListResponse(
        id=lst.id,
        board_id=lst.board_id,
        name=lst.name,
        color=lst.color,
        position=lst.position,
        is_done_stage=lst.is_done_stage,
        is_lost_stage=lst.is_lost_stage,
        is_entry_stage=lst.is_entry_stage,
        created_at=lst.created_at,
        updated_at=lst.updated_at,
    )


@router.put("/{board_id}/lists/{list_id}", response_model=ServiceListResponse)
async def update_service_list(
    board_id: int = Path(...),
    list_id: int = Path(...),
    data: ServiceListUpdate = ...,
    current_user: User = Depends(require_manager_or_admin()),  # editar lista: só admin e gerente
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    lst = svc.update_list(list_id, data, current_user)
    return ServiceListResponse(
        id=lst.id,
        board_id=lst.board_id,
        name=lst.name,
        color=lst.color,
        position=lst.position,
        is_done_stage=lst.is_done_stage,
        is_lost_stage=lst.is_lost_stage,
        is_entry_stage=lst.is_entry_stage,
        created_at=lst.created_at,
        updated_at=lst.updated_at,
    )


@router.delete("/{board_id}/lists/{list_id}/checks")
async def desmarcar_concluidos_da_lista_servico(
    board_id: int = Path(...),
    list_id: int = Path(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Tira a bolinha "concluído" do usuário logado de todos os cards da lista.
    Só mexe nas marcações de quem chamou — as dos colegas ficam."""
    from app.services.card_check_service import CardCheckService

    lst = ServiceBoardService(db).get_list(list_id)
    if lst.board_id != board_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lista não encontrada neste board")
    removidas = CardCheckService(db).desmarcar_lista(current_user.id, "service_card_id", list_id)
    return {"removed": removidas}


@router.delete("/{board_id}/lists/{list_id}")
async def delete_service_list(
    board_id: int = Path(...),
    list_id: int = Path(...),
    current_user: User = Depends(require_manager_or_admin()),  # excluir lista: só admin e gerente
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    svc.delete_list(list_id, current_user)
    return {"message": "Lista de serviços deletada com sucesso"}


@router.put("/{board_id}/lists/{list_id}/move", response_model=ServiceListResponse)
async def move_service_list(
    board_id: int = Path(...),
    list_id: int = Path(...),
    data: ServiceListMoveRequest = ...,
    current_user: User = Depends(require_not_viewer()),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    lst = svc.move_list(list_id, data.new_position, current_user)
    return ServiceListResponse(
        id=lst.id,
        board_id=lst.board_id,
        name=lst.name,
        color=lst.color,
        position=lst.position,
        is_done_stage=lst.is_done_stage,
        is_lost_stage=lst.is_lost_stage,
        is_entry_stage=lst.is_entry_stage,
        created_at=lst.created_at,
        updated_at=lst.updated_at,
    )


# ─── Cards ────────────────────────────────────────────────────────────────────

@router.get("/{board_id}/cards", response_model=ServiceCardListResponse)
async def list_service_cards(
    board_id: int = Path(...),
    page: int = Query(1, ge=1),
    page_size: int = Query(200, ge=1, le=500),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    return svc.list_cards(board_id, page=page, page_size=page_size, user_id=current_user.id)


def _card_value(db, card) -> float:
    """Valor do negócio = soma dos serviços do card − desconto global + frete.
    Mesmo cálculo usado no card do kanban (deal_value_by_card)."""
    return deal_value_by_card(db, [card.id]).get(card.id, 0.0)


@router.post("/{board_id}/cards", response_model=ServiceCardResponse, status_code=201)
async def create_service_card(
    board_id: int = Path(...),
    data: ServiceCardCreate = ...,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    card = svc.create_card(data, current_user, board_id=board_id)
    return ServiceCardResponse(
        id=card.id,
        list_id=card.list_id,
        title=card.title,
        description=card.description,
        assigned_to_id=card.assigned_to_id,
        due_date=card.due_date,
        contact_info=card.contact_info,
        payment_info=card.payment_info,
        business_info=card.business_info,
        global_discount=float(card.global_discount or 0),
        global_discount_type=card.global_discount_type or "value",
        shipping=float(card.shipping or 0),
        value=_card_value(db, card),
        client_id=card.client_id,
        person_id=card.person_id,
        client_name=card.client.name if card.client else None,
        person_name=card.person.name if card.person else None,
        position=float(card.position or 0),
        is_deleted=card.is_deleted,
        created_at=card.created_at,
        updated_at=card.updated_at,
    )


@router.post("/{board_id}/cards/{card_id}/clone", response_model=ServiceCardResponse, status_code=201)
async def clone_service_card(
    board_id: int = Path(...),
    card_id: int = Path(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Clona um card de serviço com Resumo, Cliente, Contato, Produtos e Serviços
    já preenchidos (sem o histórico nem a origem externa)."""
    svc = ServiceBoardService(db)
    svc.get_card_in_board(board_id, card_id)  # card de outro quadro -> 404
    card = svc.clone_card(card_id, current_user)
    return ServiceCardResponse(
        id=card.id,
        list_id=card.list_id,
        title=card.title,
        description=card.description,
        assigned_to_id=card.assigned_to_id,
        due_date=card.due_date,
        contact_info=card.contact_info,
        payment_info=card.payment_info,
        business_info=card.business_info,
        global_discount=float(card.global_discount or 0),
        global_discount_type=card.global_discount_type or "value",
        shipping=float(card.shipping or 0),
        value=_card_value(db, card),
        client_id=card.client_id,
        person_id=card.person_id,
        client_name=card.client.name if card.client else None,
        person_name=card.person.name if card.person else None,
        position=float(card.position or 0),
        is_deleted=card.is_deleted,
        created_at=card.created_at,
        updated_at=card.updated_at,
    )


@router.get("/{board_id}/cards/{card_id}", response_model=ServiceCardResponse)
async def get_service_card(
    board_id: int = Path(...),
    card_id: int = Path(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    from app.models.service_list import ServiceList
    from app.services.card_check_service import CardCheckService, situacao_lista_servico

    svc = ServiceBoardService(db)
    card = svc.get_card_in_board(board_id, card_id)
    # Bolinha "concluído" do usuário logado (mesma regra do board)
    lista = db.get(ServiceList, card.list_id)
    checked = card.id in CardCheckService(db).ids_validos(
        current_user.id, "service_card_id",
        {card.id: (lista.board_id if lista else 0, situacao_lista_servico(lista))},
    )
    return ServiceCardResponse(
        id=card.id,
        list_id=card.list_id,
        title=card.title,
        description=card.description,
        assigned_to_id=card.assigned_to_id,
        due_date=card.due_date,
        contact_info=card.contact_info,
        payment_info=card.payment_info,
        business_info=card.business_info,
        global_discount=float(card.global_discount or 0),
        global_discount_type=card.global_discount_type or "value",
        shipping=float(card.shipping or 0),
        value=_card_value(db, card),
        client_id=card.client_id,
        person_id=card.person_id,
        client_name=card.client.name if card.client else None,
        person_name=card.person.name if card.person else None,
        position=float(card.position or 0),
        is_deleted=card.is_deleted,
        created_at=card.created_at,
        updated_at=card.updated_at,
        checked_by_me=checked,
        # Origem externa (ex.: gestorhs.os): o Guardi decide por ela se o Ganho avisa o GestorHS
        external_source=card.external_source,
        external_id=card.external_id,
    )


# Campos do PUT do card que o token de agente não pode mandar (403).
CAMPOS_PROIBIDOS_AGENTE_PUT = frozenset({"list_id", "position", "is_deleted", "assigned_to_id"})


@router.put("/{board_id}/cards/{card_id}", response_model=ServiceCardResponse)
def update_service_card(  # def (não async): chamada síncrona ao GestorHS não pode travar o event loop
    board_id: int = Path(...),
    card_id: int = Path(...),
    data: ServiceCardUpdate = ...,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    # Token de agente (Guardi) não move, não reordena, não apaga nem troca o
    # responsável por aqui: mover é pelo PUT .../move, que aplica as regras de etapa.
    if via_agente(current_user) and data.model_fields_set & CAMPOS_PROIBIDOS_AGENTE_PUT:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=MSG_AGENTE_403)
    svc = ServiceBoardService(db)
    svc.get_card_in_board(board_id, card_id)  # card de outro quadro -> 404
    card = svc.update_card(card_id, data, current_user)
    return ServiceCardResponse(
        id=card.id,
        list_id=card.list_id,
        title=card.title,
        description=card.description,
        assigned_to_id=card.assigned_to_id,
        due_date=card.due_date,
        contact_info=card.contact_info,
        payment_info=card.payment_info,
        business_info=card.business_info,
        global_discount=float(card.global_discount or 0),
        global_discount_type=card.global_discount_type or "value",
        shipping=float(card.shipping or 0),
        value=_card_value(db, card),
        client_id=card.client_id,
        person_id=card.person_id,
        client_name=card.client.name if card.client else None,
        person_name=card.person.name if card.person else None,
        position=float(card.position or 0),
        is_deleted=card.is_deleted,
        created_at=card.created_at,
        updated_at=card.updated_at,
        external_source=card.external_source,
        external_id=card.external_id,
    )


@router.delete("/{board_id}/cards/{card_id}")
async def delete_service_card(
    board_id: int = Path(...),
    card_id: int = Path(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    svc.get_card_in_board(board_id, card_id)  # card de outro quadro -> 404
    svc.delete_card(card_id, current_user)
    return {"message": "Card de serviços deletado com sucesso"}


@router.put("/{board_id}/cards/{card_id}/move", response_model=ServiceCardResponse)
async def move_service_card(
    background_tasks: BackgroundTasks,
    board_id: int = Path(...),
    card_id: int = Path(...),
    data: ServiceCardMoveRequest = ...,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    svc.get_card_in_board(board_id, card_id)  # card de outro quadro -> 404
    # O agente só move dentro do mesmo quadro (o move_card não confere o quadro do destino).
    if via_agente(current_user):
        from app.models.service_list import ServiceList
        destino = db.query(ServiceList).filter(ServiceList.id == data.list_id).first()
        if destino is None or destino.board_id != board_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=MSG_AGENTE_403)
    # `background_tasks` leva o aviso de Ganho ao GestorHS para depois da resposta,
    # sem segurar o usuário e sem depender de worker Celery (ver move_card).
    card = svc.move_card(card_id, data.list_id, data.position, current_user,
                         background_tasks=background_tasks)

    realtime.publish_card_moved(
        "service", board_id, card.id, card.list_id, float(card.position or 0)
    )

    return _resposta_card_movido(db, card)


@router.post("/{board_id}/cards/{card_id}/reopen-won", response_model=ServiceCardResponse)
async def reopen_won_service_card(
    request: Request,
    board_id: int = Path(...),
    card_id: int = Path(...),
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
) -> Any:
    """Reverte um Ganho dado por engano (exclusivo de admin), igual ao de Vendas.

    O card volta para a etapa ativa em que estava antes do Ganho. Não desfaz o
    que o Ganho já fez (atividades concluídas, aviso ao GestorHS em cards de OS).
    """
    svc = ServiceBoardService(db)
    card = svc.reopen_won_card(board_id, card_id, current_user)

    db.add(AuditLog(
        user_id=current_user.id,
        action="UPDATE",
        entity_type="ServiceCard",
        entity_id=card_id,
        description=f"Ganho revertido: card de serviço #{card_id} voltou para etapa ativa",
        ip_address=request.client.host if request.client else "unknown",
        user_agent=request.headers.get("user-agent", "unknown"),
    ))
    db.commit()

    realtime.publish_card_moved(
        "service", board_id, card.id, card.list_id, float(card.position or 0)
    )
    return _resposta_card_movido(db, card)


def _resposta_card_movido(db: Session, card) -> ServiceCardResponse:
    return ServiceCardResponse(
        id=card.id,
        list_id=card.list_id,
        title=card.title,
        description=card.description,
        assigned_to_id=card.assigned_to_id,
        due_date=card.due_date,
        contact_info=card.contact_info,
        payment_info=card.payment_info,
        business_info=card.business_info,
        global_discount=float(card.global_discount or 0),
        global_discount_type=card.global_discount_type or "value",
        shipping=float(card.shipping or 0),
        value=_card_value(db, card),
        client_id=card.client_id,
        person_id=card.person_id,
        client_name=card.client.name if card.client else None,
        person_name=card.person.name if card.person else None,
        position=float(card.position or 0),
        is_deleted=card.is_deleted,
        created_at=card.created_at,
        updated_at=card.updated_at,
        external_source=card.external_source,
        external_id=card.external_id,
    )


@router.put("/{board_id}/cards/{card_id}/check")
async def marcar_service_card_concluido(
    board_id: int = Path(...),
    card_id: int = Path(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Marca o card como concluído só para o usuário logado (organização pessoal)."""
    from app.models.service_list import ServiceList
    from app.services.card_check_service import CardCheckService, situacao_lista_servico

    card = ServiceBoardService(db).get_card_in_board(board_id, card_id)
    lista = db.get(ServiceList, card.list_id)  # pelo list_id atual, não pela relação em cache
    CardCheckService(db).marcar(
        current_user.id, "service_card_id", card.id,
        board_id=board_id, situacao=situacao_lista_servico(lista),
    )
    return {"checked": True}


@router.delete("/{board_id}/cards/{card_id}/check")
async def desmarcar_service_card_concluido(
    board_id: int = Path(...),
    card_id: int = Path(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Tira a marcação de concluído do usuário logado."""
    from app.services.card_check_service import CardCheckService

    card = ServiceBoardService(db).get_card_in_board(board_id, card_id)
    CardCheckService(db).desmarcar(current_user.id, "service_card_id", card.id)
    return {"checked": False}


# ─── Card Products ──────────────────────────────────────────────────────────────

@router.get("/{board_id}/cards/{card_id}/products", response_model=ServiceCardProductSummary)
async def list_service_card_products(
    board_id: int = Path(...),
    card_id: int = Path(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    svc.get_card_in_board(board_id, card_id)  # card de outro quadro -> 404
    return svc.get_card_products(card_id)


@router.post("/{board_id}/cards/{card_id}/products", response_model=ServiceCardProductResponse)
async def add_service_card_product(
    board_id: int = Path(...),
    card_id: int = Path(...),
    data: ServiceCardProductCreate = ...,
    current_user: User = Depends(require_not_viewer()),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    svc.get_card_in_board(board_id, card_id)  # card de outro quadro -> 404
    return svc.add_card_product(card_id, data, current_user)


@router.put("/{board_id}/cards/{card_id}/products/{item_id}", response_model=ServiceCardProductResponse)
async def update_service_card_product(
    board_id: int = Path(...),
    card_id: int = Path(...),
    item_id: int = Path(...),
    data: ServiceCardProductUpdate = ...,
    current_user: User = Depends(require_not_viewer()),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    svc.get_card_in_board(board_id, card_id)  # card de outro quadro -> 404
    return svc.update_card_product(card_id, item_id, data, current_user)


@router.delete("/{board_id}/cards/{card_id}/products/{item_id}")
async def remove_service_card_product(
    board_id: int = Path(...),
    card_id: int = Path(...),
    item_id: int = Path(...),
    current_user: User = Depends(require_not_viewer()),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    svc.get_card_in_board(board_id, card_id)  # card de outro quadro -> 404
    return svc.remove_card_product(card_id, item_id, current_user)


@router.get("/{board_id}/cards/{card_id}/related-devices", response_model=List[RelatedDevicesCard])
async def list_related_devices(
    board_id: int = Path(...),
    card_id: int = Path(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    """Outros cards em aberto do mesmo CNPJ e board, com seus aparelhos."""
    return ServiceBoardService(db).list_related_devices(board_id, card_id)


@router.post("/{board_id}/cards/{card_id}/pull-devices")
async def pull_devices(
    board_id: int = Path(...),
    card_id: int = Path(...),
    data: PullDevicesRequest = ...,
    current_user: User = Depends(require_not_viewer()),
    db: Session = Depends(get_db),
) -> Any:
    """Puxa aparelhos de outro card do mesmo CNPJ para este card (card_id = destino)."""
    return ServiceBoardService(db).pull_devices(board_id, card_id, data, current_user)


# ─── Card Services (mirror de Card Products, sem aparelhos) ───────────────────────

@router.get("/{board_id}/cards/{card_id}/services", response_model=ServiceCardServiceSummary)
async def list_service_card_services(
    board_id: int = Path(...),
    card_id: int = Path(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    svc.get_card_in_board(board_id, card_id)  # card de outro quadro -> 404
    return svc.get_card_services(card_id)


@router.post("/{board_id}/cards/{card_id}/services", response_model=ServiceCardServiceResponse)
async def add_service_card_service(
    board_id: int = Path(...),
    card_id: int = Path(...),
    data: ServiceCardServiceCreate = ...,
    current_user: User = Depends(require_not_viewer()),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    svc.get_card_in_board(board_id, card_id)  # card de outro quadro -> 404
    return svc.add_card_service(card_id, data, current_user)


@router.put("/{board_id}/cards/{card_id}/services/{item_id}", response_model=ServiceCardServiceResponse)
async def update_service_card_service(
    board_id: int = Path(...),
    card_id: int = Path(...),
    item_id: int = Path(...),
    data: ServiceCardServiceUpdate = ...,
    current_user: User = Depends(require_not_viewer()),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    svc.get_card_in_board(board_id, card_id)  # card de outro quadro -> 404
    return svc.update_card_service(card_id, item_id, data, current_user)


@router.delete("/{board_id}/cards/{card_id}/services/{item_id}")
async def remove_service_card_service(
    board_id: int = Path(...),
    card_id: int = Path(...),
    item_id: int = Path(...),
    current_user: User = Depends(require_not_viewer()),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    svc.get_card_in_board(board_id, card_id)  # card de outro quadro -> 404
    return svc.remove_card_service(card_id, item_id, current_user)


# ─── Card Activities (Atividade / Anotação / Arquivo / Alteração) ────────────────

@router.get("/{board_id}/cards/{card_id}/activities", response_model=List[ServiceCardActivityResponse])
async def list_service_card_activities(
    board_id: int = Path(...),
    card_id: int = Path(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    return svc.list_activities(board_id, card_id)


@router.post("/{board_id}/cards/{card_id}/activities", response_model=ServiceCardActivityResponse)
async def create_service_card_activity(
    board_id: int = Path(...),
    card_id: int = Path(...),
    data: ServiceCardActivityCreate = ...,
    current_user: User = Depends(require_not_viewer()),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    return svc.create_activity(board_id, card_id, data, current_user)


@router.put("/{board_id}/cards/{card_id}/activities/{activity_id}", response_model=ServiceCardActivityResponse)
async def update_service_card_activity(
    board_id: int = Path(...),
    card_id: int = Path(...),
    activity_id: int = Path(...),
    data: ServiceCardActivityUpdate = ...,
    current_user: User = Depends(require_not_viewer()),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    return svc.update_activity(board_id, card_id, activity_id, data, current_user)


@router.patch("/{board_id}/cards/{card_id}/activities/{activity_id}/complete", response_model=ServiceCardActivityResponse)
async def complete_service_card_activity(
    board_id: int = Path(...),
    card_id: int = Path(...),
    activity_id: int = Path(...),
    data: ServiceCardActivityComplete = ...,
    current_user: User = Depends(require_not_viewer()),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    return svc.complete_activity(board_id, card_id, activity_id, data.is_completed, current_user, data.is_valid)


@router.delete("/{board_id}/cards/{card_id}/activities/{activity_id}")
async def delete_service_card_activity(
    board_id: int = Path(...),
    card_id: int = Path(...),
    activity_id: int = Path(...),
    current_user: User = Depends(require_not_viewer()),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    return svc.delete_activity(board_id, card_id, activity_id, current_user)


@router.post("/{board_id}/cards/{card_id}/activities/files", response_model=ServiceCardActivityResponse)
async def upload_service_card_file(
    board_id: int = Path(...),
    card_id: int = Path(...),
    file: UploadFile = File(...),
    slot: Optional[str] = Query(None, description="Slot do documento no Resumo: proposta|os|oc"),
    current_user: User = Depends(require_not_viewer()),
    db: Session = Depends(get_db),
) -> Any:
    svc = ServiceBoardService(db)
    return await svc.upload_file(board_id, card_id, file, current_user, slot=slot)


@router.get("/{board_id}/cards/{card_id}/activities/files/{activity_id}/download")
async def download_service_card_file(
    board_id: int = Path(...),
    card_id: int = Path(...),
    activity_id: int = Path(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    svc = ServiceBoardService(db)
    path, filename, mime = svc.get_file_for_download(board_id, card_id, activity_id)
    return FileResponse(path=str(path), filename=filename, media_type=mime)
