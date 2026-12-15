"""
Importa todos os modelos para facilitar a descoberta pelo Alembic.
Importante: todos os modelos devem ser importados aqui para que o
Alembic possa detectá-los no autogenerate.
"""
from app.db.base import Base

# Modelos base
from app.models.role import Role
from app.models.user import User
from app.models.client import Client
from app.models.person import Person
from app.models.lead import Lead
from app.models.integration_client import IntegrationClient
from app.models.board import Board
from app.models.list import List
from app.models.field_definition import FieldDefinition
from app.models.card import Card
from app.models.card_field_value import CardFieldValue
from app.models.card_note import CardNote
from app.models.attachment import Attachment

# Modelos de auditoria e atividades
from app.models.activity import Activity
from app.models.audit_log import AuditLog
from app.models.card_task import CardTask
from app.models.recording_share import RecordingShare
from app.models.meeting_recording import MeetingRecording
from app.models.meeting_assist_request import MeetingAssistRequest
from app.models.meeting_evaluation import MeetingEvaluation, MeetingEvaluationItem

# Modelos de produtos
from app.models.product import Product
from app.models.card_product import CardProduct

# Modelos de gamificação
from app.models.gamification_point import GamificationPoint
from app.models.gamification_badge import GamificationBadge
from app.models.user_badge import UserBadge
from app.models.gamification_ranking import GamificationRanking
from app.models.gamification_action_points import GamificationActionPoints

# Modelos de automações
from app.models.automation import Automation
from app.models.automation_execution import AutomationExecution

# Modelos de transferências
from app.models.card_transfer import CardTransfer
from app.models.transfer_approval import TransferApproval

# Modelos de notificações
from app.models.notification import Notification

# Modelos de API4COM (VOIP)
from app.models.api4com import API4ComConfig, UserExtension, CallLog

# Modelos de relatórios customizados
from app.models.custom_report import CustomReport

# Configurações de notificação por usuário
from app.models.user_notification_setting import UserNotificationSetting

# Histórico de movimentação de cards entre listas
from app.models.card_list_history import CardListHistory

# Avaliações de ligações geradas pelo agente de IA
from app.models.call_evaluation import CallEvaluation

# Cadências de atividades (disparo em lote)
from app.models.cadencia import Cadencia, CadenciaItem

# Sistema de cadência por lead individual
from app.models.cadence import CadenceTemplate, CadenceStep, CardCadence

# Templates de e-mail
from app.models.email_template import EmailTemplate

# Modelos de Serviços (tabelas independentes das de Vendas)
from app.models.service_board import ServiceBoard
from app.models.service_list import ServiceList
from app.models.service_card import ServiceCard
from app.models.service_card_product import ServiceCardProduct
from app.models.service_card_activity import ServiceCardActivity

# Catálogo de Serviços (tipos de serviço) + vínculo com o card
from app.models.service import Service  # noqa
from app.models.service_card_service import ServiceCardService  # noqa

# Modelos de Propostas Comerciais (módulo de Serviço)
from app.models.proposal import Proposal, ProposalItem  # noqa
from app.models.proposal_service_card import ProposalServiceCard  # noqa
from app.models.proposal_version import ProposalVersion  # noqa

# Modelos de integração com sistemas externos
from app.models.external_client_ref import ExternalClientRef  # noqa
from app.models.service_product import ServiceProduct  # noqa

# Bolinha "concluído" pessoal nos cards (Vendas e Serviço)
from app.models.card_check import CardCheck  # noqa
from app.models.card_person import CardPerson  # noqa

# Programa de Parceiros (tabelas independentes de Vendas e de Serviço)
from app.models.partner import Partner, PartnerTeamMember  # noqa
from app.models.partner_opportunity import PartnerOpportunity, PartnerOpportunityProduct  # noqa
from app.models.partner_activity import PartnerActivity  # noqa
from app.models.partner_terms import PartnerTerms, PartnerTermsAcceptance  # noqa
from app.models.partner_commission import PartnerCommission, PartnerCommissionConfig, PartnerCalibration  # noqa
from app.models.cnpj_rules_config import CnpjRulesConfig  # noqa
from app.models.cnpj_consulta import CnpjConsulta  # noqa
from app.models.cnpj_release_request import CnpjReleaseRequest  # noqa
from app.models.user_access_token import UserAccessToken  # noqa

# Token de agente do HS.OS: "via <bot>" no histórico (listeners before_insert).
# Registrado aqui porque este módulo é sempre importado antes de qualquer insert.
from app.core.agente import registrar_marcacao_via_agente  # noqa: E402

registrar_marcacao_via_agente(Activity, AuditLog, ServiceCardActivity)

# Lista de todos os modelos (útil para imports)
__all__ = [
    "Base",
    "Role",
    "User",
    "Client",
    "Person",
    "Lead",
    "IntegrationClient",
    "Board",
    "List",
    "FieldDefinition",
    "Card",
    "CardFieldValue",
    "CardNote",
    "Attachment",
    "Activity",
    "AuditLog",
    "CardTask",
    "RecordingShare",
    "MeetingRecording",
    "MeetingAssistRequest",
    "MeetingEvaluation",
    "MeetingEvaluationItem",
    "Product",
    "CardProduct",
    "GamificationPoint",
    "GamificationBadge",
    "UserBadge",
    "GamificationRanking",
    "GamificationActionPoints",
    "Automation",
    "AutomationExecution",
    "CardTransfer",
    "TransferApproval",
    "Notification",
    "API4ComConfig",
    "UserExtension",
    "CallLog",
    "CustomReport",
    "CardListHistory",
    "UserNotificationSetting",
    "CallEvaluation",
    "Cadencia",
    "CadenciaItem",
    "EmailTemplate",
    "ServiceBoard",
    "ServiceList",
    "ServiceCard",
    "ServiceCardProduct",
    "ServiceCardActivity",
    "Service",
    "ServiceCardService",
    "Proposal",
    "ProposalItem",
    "ProposalServiceCard",
    "ProposalVersion",
    "ExternalClientRef",
    "ServiceProduct",
    "CardCheck",
    "Partner",
    "PartnerTeamMember",
    "PartnerOpportunity",
    "PartnerOpportunityProduct",
    "PartnerActivity",
    "UserAccessToken",
]
