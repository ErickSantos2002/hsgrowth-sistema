"""
Convite de reunião e lembretes falam com os responsáveis do card (ou a
Pessoa 1, se ninguém estiver marcado).
"""
from datetime import datetime

from app.models.card_task import CardTask
from app.models.person import Person
from app.services.card_person_service import CardPersonService
from app.services.notificacoes.lembrete_reuniao import convidados_do_convite
from app.services.reunioes.convidados import sugerir_convidados


def _pessoa(db, nome, **campos):
    p = Person(name=nome, **campos)
    db.add(p)
    db.commit()
    return p


def _por_email(convidados):
    return {c["email"]: (c["rotulo"], c["marcado"]) for c in convidados}


class TestSugestao:

    def test_responsaveis_marcados_e_os_outros_a_mao(self, db, test_card, test_salesperson_user):
        ana = _pessoa(db, "Ana", email="ana@acme.com", email_commercial="ana.com@acme.com")
        bia = _pessoa(db, "Bia", email="bia@acme.com")
        caio = _pessoa(db, "Caio", email_commercial="caio@acme.com")
        svc = CardPersonService(db)
        for p in (ana, bia, caio):
            svc.vincular(test_card, p.id, test_salesperson_user)
        svc.marcar_responsavel(test_card, ana.id, True, test_salesperson_user)
        svc.marcar_responsavel(test_card, caio.id, True, test_salesperson_user)

        r = _por_email(sugerir_convidados(db, test_card))

        assert r[test_salesperson_user.email] == ("Vendedor", True)
        assert r["ana@acme.com"] == ("Ana (principal)", True)
        assert r["ana.com@acme.com"] == ("Ana (comercial)", False)
        assert r["caio@acme.com"] == ("Caio (comercial)", True)
        assert r["bia@acme.com"] == ("Bia (principal)", False)

    def test_sem_responsavel_marca_a_pessoa_1(self, db, test_card, test_salesperson_user):
        ana = _pessoa(db, "Ana", email="ana@acme.com")
        bia = _pessoa(db, "Bia", email="bia@acme.com")
        svc = CardPersonService(db)
        svc.vincular(test_card, ana.id, test_salesperson_user)
        svc.vincular(test_card, bia.id, test_salesperson_user)

        r = _por_email(sugerir_convidados(db, test_card))
        assert r["ana@acme.com"] == ("Ana (principal)", True)
        assert r["bia@acme.com"] == ("Bia (principal)", False)


class TestLembreteSemLista:

    def test_reuniao_antiga_usa_os_responsaveis(
        self, db, test_card, test_salesperson_user, test_admin_user, monkeypatch
    ):
        from app.core.config import settings
        monkeypatch.setattr(settings, "DAILY_DEV_MODE", False)  # trava de homologação cortaria os externos

        ana = _pessoa(db, "Ana", email="ana@acme.com")
        bia = _pessoa(db, "Bia", email="bia@acme.com")
        svc = CardPersonService(db)
        svc.vincular(test_card, ana.id, test_salesperson_user)
        svc.vincular(test_card, bia.id, test_salesperson_user)
        svc.marcar_responsavel(test_card, bia.id, True, test_salesperson_user)

        task = CardTask(
            card_id=test_card.id, title="Reunião", task_type="meeting",
            assigned_to_id=test_salesperson_user.id, due_date=datetime(2026, 12, 10, 14, 0),
            invited_emails=None,
        )
        db.add(task)
        db.commit()

        emails = convidados_do_convite(db, task, test_admin_user)
        assert "bia@acme.com" in emails
        assert "ana@acme.com" not in emails
