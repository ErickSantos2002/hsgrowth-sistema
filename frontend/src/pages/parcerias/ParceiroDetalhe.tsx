import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, Ban, BadgeCheck, Building2, CheckCircle2, ClipboardCheck, FileSignature, KeyRound, RotateCcw, ShieldCheck, ThumbsDown, Trello, UserCheck, UserX, Users, XCircle,
} from "lucide-react";
import { Button, FormField, Input, LoadingSpinner, SelectMenu } from "../../components/common";
import ExpandableSection from "../../components/cardDetails/ExpandableSection";
import AbasDoCard from "../../components/parcerias/AbasDoCard";
import ContratoDoParceiro from "../../components/parcerias/ContratoDoParceiro";
import EtapasParceria from "../../components/parcerias/EtapasParceria";
import PerderParceiroModal from "../../components/parcerias/PerderParceiroModal";
import CamposDeListaDoParceiro from "../../components/parcerias/CamposDeListaDoParceiro";
import { errosDoForm, paraTela, propsDeTexto } from "../../components/parcerias/campos";
import FormularioDeAcesso, { type DadosDoAcesso } from "../../components/acessos/FormularioDeAcesso";
import StatusDoAcesso from "../../components/acessos/StatusDoAcesso";
import AcoesDoConvite from "../../components/acessos/AcoesDoConvite";
import { useConfirm } from "../../contexts/ConfirmContext";
import { useAuth } from "../../hooks/useAuth";
import { podeSair, useAvisoAoSair } from "../../hooks/useAvisoAoSair";
import { showError, showSuccess, showWarning } from "../../utils/toast";
import { maskCPF } from "../../utils/formatters";
import userService from "../../services/userService";
import { EVIDENCIA_LABEL, PERFIS_DO_PARCEIRO, PERFIS_GESTAO, PERFIS_QUE_EDITAM, PERFIS_RESPONSAVEL_HS, QUALIFICACAO_OPCOES } from "../../constants/parcerias";
import parceriasService, {
  Acesso, Etapa, Hunter, Membro, Oportunidade, Parceiro, ParceiroForm, mensagemDeErro,
} from "../../services/parceriasService";

const CAMPOS_TEXTO: { nome: keyof ParceiroForm; label: string }[] = [
  { nome: "name", label: "Parceiro / empresa" },
  { nome: "cnpj", label: "CNPJ" },
  { nome: "main_contact_name", label: "Nome do contato principal" },
  { nome: "main_contact_phone", label: "Telefone do contato" },
  { nome: "main_contact_email", label: "E-mail do contato" },
];

/** O parceiro como fica no formulário (CNPJ e telefone com máscara, vazio como ""). */
const formDoParceiro = (p: Parceiro): ParceiroForm => ({
  name: p.name, cnpj: paraTela("cnpj", p.cnpj), main_contact_name: p.main_contact_name ?? "",
  main_contact_phone: paraTela("main_contact_phone", p.main_contact_phone), main_contact_email: p.main_contact_email ?? "",
  partner_type: p.partner_type ?? "", origin: p.origin ?? "", segment: p.segment ?? "", region: p.region ?? "",
  hs_owner_id: p.hs_owner_id ?? null, qualification_status: p.qualification_status ?? null,
  onboarding_date: p.onboarding_date ?? "", pix_key: p.pix_key ?? "", indicated_by_partner_id: p.indicated_by_partner_id ?? null,
});

export default function ParceiroDetalhe() {
  const { partnerId } = useParams();
  const id = Number(partnerId);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { confirm } = useConfirm();
  const gestao = PERFIS_GESTAO.includes(user?.role ?? "");
  // Dono do card: o parceiro (ou o vendedor dele) olhando o card da própria empresa.
  const meuCard = !!user?.partner_id && user.partner_id === id;
  // Empresa/hunter olhando o card de outra (a unidade que indicou): só leitura, sem Equipe, Acessos nem contrato.
  const externoAlheio = PERFIS_DO_PARCEIRO.includes(user?.role ?? "") && !meuCard;
  const podeEditar = PERFIS_QUE_EDITAM.includes(user?.role ?? "") && !externoAlheio;
  // Equipe e Acessos: só no card do próprio login ou da gestão (o vendedor da equipe nunca lê a equipe).
  const podeLerEquipe = !externoAlheio && user?.role !== "partner_member";
  // Login do vendedor (dar acesso, reenviar, desativar): só o dono do parceiro e a gestão.
  const podeGerirLogin = gestao || user?.role === "partner";

  const [parceiro, setParceiro] = useState<Parceiro | null>(null);
  const [form, setForm] = useState<ParceiroForm>({});
  const [etapas, setEtapas] = useState<Etapa[]>([]);
  const [etapasOp, setEtapasOp] = useState<Etapa[]>([]);
  const [equipe, setEquipe] = useState<Membro[]>([]);
  const [acessos, setAcessos] = useState<Acesso[]>([]);
  const [hunters, setHunters] = useState<Hunter[]>([]);
  const [usuariosHs, setUsuariosHs] = useState<{ value: string; label: string }[]>([]);
  const [novoMembro, setNovoMembro] = useState({ name: "", email: "", phone: "" });
  const [darAcessoA, setDarAcessoA] = useState<number | null>(null);
  // Formulário de adicionar na Equipe: vendedor (padrão) ou responsável da empresa (só a gestão).
  const [novoTipo, setNovoTipo] = useState<"vendedor" | "responsavel">("vendedor");
  // Aba Oportunidades: o contador clicado abre a lista daquela etapa (carregada uma vez só).
  const [etapaAberta, setEtapaAberta] = useState<string | null>(null);
  const [ops, setOps] = useState<Oportunidade[] | null>(null);
  // Perdido do parceiro (só a gestão): modal com o motivo.
  const [perdendo, setPerdendo] = useState(false);
  const [motivosPerda, setMotivosPerda] = useState<string[]>([]);

  const preencher = (p: Parceiro) => {
    setParceiro(p);
    setForm(formDoParceiro(p));
  };

  const carregar = useCallback(async () => {
    try {
      const [p, e] = await Promise.all([parceriasService.buscarParceiro(id), parceriasService.etapas()]);
      preencher(p);
      setEtapas(e.aquisicao);
      setEtapasOp(e.oportunidades);
      setMotivosPerda(e.motivos_perda_parceiro ?? []);
      // Hunter não tem equipe; a empresa indicadora recebe 404 em /equipe e /acessos da unidade.
      if (podeLerEquipe && p.kind !== "hunter") setEquipe(await parceriasService.listarEquipe(id));
      if (gestao && p.kind !== "hunter") {
        setHunters(await parceriasService.listarHunters());
        setAcessos(await parceriasService.listarAcessos(id));
        const usuarios = await userService.listActive();
        // Sem responsável: o parceiro que não precisa de treinamento fica só com a gestão.
        setUsuariosHs([
          { value: "", label: "Nenhum" },
          ...usuarios
            .filter((u) => PERFIS_RESPONSAVEL_HS.includes(u.role))
            .map((u) => ({ value: String(u.id), label: u.name })),
        ]);
      }
    } catch (err) {
      showError(mensagemDeErro(err, "Erro ao carregar o parceiro."));
      navigate("/parcerias/aquisicao");
    }
  }, [id, gestao, podeLerEquipe, navigate]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  // Campos que mudaram em relação ao salvo. Desfazer a edição na mão volta a "limpo".
  const salvo = parceiro ? (formDoParceiro(parceiro) as Record<string, unknown>) : null;
  const alterados = salvo ? Object.entries(form).filter(([k, v]) => v !== salvo[k]) : [];
  const sujo = podeEditar && alterados.length > 0;
  useAvisoAoSair(sujo);

  if (!parceiro) return <LoadingSpinner />;

  const ativo = parceiro.stage === "ativo";
  const ativado = parceiro.stage === "ativado";
  const bloqueado = parceiro.stage === "bloqueado";
  const perdido = parceiro.stage === "perdido";
  const ehHunterCard = parceiro.kind === "hunter";
  // Equipe e Acessos só existem para empresa, vistos pelo dono ou pela gestão.
  const mostraEquipe = podeLerEquipe && !ehHunterCard;
  // A chave PIX é da gestão e do dono; os outros nem a veem.
  const veChavePix = gestao || meuCard || user?.role === "finance"; // vendedor H&S não vê PIX nem CPF

  const salvar = async () => {
    // Manda só o que mudou: um dado antigo fora da regra (ex.: telefone curto,
    // de antes da validação) não pode travar o Salvar.
    try {
      const dados = Object.fromEntries(
        alterados.map(([k, v]) => [k, typeof v === "string" && v.trim() === "" ? null : v])
      ) as ParceiroForm;
      preencher(await parceriasService.atualizarParceiro(id, dados));
      showSuccess("Parceiro salvo.");
    } catch (err) {
      showError(mensagemDeErro(err, "Erro ao salvar o parceiro."));
    }
  };

  const abrirEtapa = (codigo: string) => {
    setEtapaAberta(etapaAberta === codigo ? null : codigo);
    if (ops === null) {
      parceriasService.listarOportunidades(id).then(setOps).catch((err) => {
        showError(mensagemDeErro(err, "Erro ao carregar as oportunidades."));
        setEtapaAberta(null);
      });
    }
  };

  const alternarBloqueio = async () => {
    const ok = await confirm({
      title: bloqueado ? "Desbloquear parceiro" : "Bloquear parceiro",
      message: bloqueado
        ? "O acesso do dono volta a funcionar; os vendedores só voltam se o cadastro deles estiver ativo."
        : "Os acessos desta empresa e da equipe dela serão desativados.",
      confirmText: bloqueado ? "Desbloquear" : "Bloquear",
      isDanger: !bloqueado,
    });
    if (!ok) return;
    try {
      preencher(bloqueado ? await parceriasService.desbloquear(id) : await parceriasService.bloquear(id));
      showSuccess(bloqueado ? "Parceiro desbloqueado." : "Parceiro bloqueado.");
    } catch (err) {
      showError(mensagemDeErro(err, bloqueado ? "Erro ao desbloquear o parceiro." : "Erro ao bloquear o parceiro."));
    }
  };

  const perder = async (motivo: string, detalhe: string) => {
    try {
      preencher(await parceriasService.perderParceiro(id, motivo, detalhe));
      setPerdendo(false);
      showSuccess("Parceiro marcado como Perdido.");
    } catch (err) {
      showError(mensagemDeErro(err, "Erro ao marcar o parceiro como Perdido."));
    }
  };

  const reabrir = async () => {
    const ok = await confirm({
      title: "Reabrir parceiro",
      message: "O parceiro volta para a situação em que estava pelo que já aconteceu (Potencial, Convidado, Ativo ou Ativado).",
      confirmText: "Reabrir",
    });
    if (!ok) return;
    try {
      preencher(await parceriasService.reabrirParceiro(id));
      showSuccess("Parceiro reaberto.");
    } catch (err) {
      showError(mensagemDeErro(err, "Erro ao reabrir o parceiro."));
    }
  };

  const adicionarMembro = async () => {
    try {
      await parceriasService.criarMembro(id, {
        name: novoMembro.name.trim(),
        email: novoMembro.email.trim() || undefined,
        phone: novoMembro.phone.trim() || undefined,
      });
      setNovoMembro({ name: "", email: "", phone: "" });
      setEquipe(await parceriasService.listarEquipe(id));
    } catch (err) {
      showError(mensagemDeErro(err, "Erro ao cadastrar o vendedor."));
    }
  };

  const alternarMembro = async (m: Membro) => {
    if (m.is_active && m.user_id) {
      const ok = await confirm({
        title: "Desativar vendedor",
        message: "O acesso dele ao CRM também será desativado.",
        confirmText: "Desativar",
        isDanger: true,
      });
      if (!ok) return;
    }
    try {
      await parceriasService.atualizarMembro(id, m.id, { is_active: !m.is_active });
      setEquipe(await parceriasService.listarEquipe(id));
    } catch (err) {
      showError(mensagemDeErro(err, "Erro ao alterar o vendedor."));
    }
  };

  const criarAcesso = async (dados: DadosDoAcesso) => {
    try {
      const r = await parceriasService.criarAcesso(id, {
        name: dados.name ?? "", email: dados.email ?? "", modo: dados.modo, password: dados.password,
      });
      setAcessos(await parceriasService.listarAcessos(id));
      if (dados.modo === "senha") showSuccess("Acesso criado. Passe o e-mail e a senha ao parceiro; ele troca a senha no 1º login.");
      else if (r.email_enviado) showSuccess("Acesso criado. Convite enviado por e-mail.");
      else showWarning("Acesso criado, mas não conseguimos enviar o e-mail. Use Copiar link.");
    } catch (err) {
      showError(mensagemDeErro(err, "Erro ao criar o acesso."));
      throw err;
    }
  };

  const darAcessoAoMembro = async (m: Membro, dados: DadosDoAcesso) => {
    try {
      const r = await parceriasService.darAcessoAoMembro(id, m.id, { modo: dados.modo, password: dados.password });
      setDarAcessoA(null);
      setEquipe(await parceriasService.listarEquipe(id));
      if (dados.modo === "senha") showSuccess("Acesso criado. Passe a senha ao vendedor; ele troca no 1º login.");
      else if (r.email_enviado) showSuccess("Acesso criado. Convite enviado por e-mail.");
      else showWarning("Acesso criado, mas não conseguimos enviar o e-mail. Use Copiar link.");
    } catch (err) {
      showError(mensagemDeErro(err, "Erro ao dar acesso ao vendedor."));
      throw err;
    }
  };

  const alternarAcesso = async (a: Acesso) => {
    try {
      await parceriasService.alterarAcesso(id, a.id, !a.is_active);
      setAcessos(await parceriasService.listarAcessos(id));
    } catch (err) {
      showError(mensagemDeErro(err, "Erro ao alterar o acesso."));
    }
  };

  const erros = errosDoForm(form);
  const errosMembro = errosDoForm(novoMembro);
  const temErro = (e: Record<string, string>) => Object.keys(e).length > 0;

  const linhaLista = "flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50/30 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/30";
  // Ações das linhas em botão de ícone compacto (mesmo formato do Reenviar/Copiar link do convite).
  const acaoIcone = "rounded-lg p-1.5 text-slate-900 transition-colors";
  const acaoVerde = `${acaoIcone} bg-emerald-600/20 hover:bg-emerald-600/30 dark:text-emerald-400`;
  const acaoVermelha = `${acaoIcone} bg-red-600/20 hover:bg-red-600/30 dark:text-red-400`;
  return (
    <div className="flex h-full flex-col bg-gray-50 dark:bg-gradient-to-br dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {/* Cabeçalho */}
      <div className="flex-shrink-0 border-b border-gray-200 bg-white px-6 py-4 dark:border-slate-700/50 dark:bg-slate-900/50">
        <div className="flex items-center gap-4">
          <button
            onClick={() => podeSair(sujo) && navigate("/parcerias/aquisicao")}
            className="rounded-lg p-2 transition-colors hover:bg-gray-100 dark:hover:bg-slate-800/50"
            title="Voltar para o board"
          >
            <ArrowLeft size={20} className="text-slate-500 dark:text-slate-400" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-bold text-slate-900 dark:text-white">{parceiro.name}</h1>
            {parceiro.activation_evidence && parceiro.activated_at && (
              <p className="text-sm text-emerald-600 dark:text-emerald-400">
                Ativado em {new Date(parceiro.activated_at).toLocaleDateString("pt-BR")} —{" "}
                {(EVIDENCIA_LABEL[parceiro.activation_evidence] ?? parceiro.activation_evidence).toLowerCase()}
              </p>
            )}
            {perdido && parceiro.loss_reason && (
              <p className="text-sm text-red-500 dark:text-red-400">
                Perdido{parceiro.lost_at && ` em ${new Date(parceiro.lost_at).toLocaleDateString("pt-BR")}`}: {parceiro.loss_reason}
                {parceiro.loss_detail && ` — ${parceiro.loss_detail}`}
              </p>
            )}
          </div>
          <div className="flex flex-shrink-0 items-center gap-2">
            {bloqueado ? (
              <div className="flex items-center gap-2 rounded-lg border border-red-500/50 bg-red-500/20 px-3 py-2 text-sm font-medium text-red-500 dark:text-red-400">
                <XCircle size={16} /> Parceiro Bloqueado
              </div>
            ) : perdido ? (
              <div className="flex items-center gap-2 rounded-lg border border-red-500/50 bg-red-500/20 px-3 py-2 text-sm font-medium text-red-500 dark:text-red-400">
                <ThumbsDown size={16} /> Parceiro Perdido
              </div>
            ) : ativado ? (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-500/50 bg-emerald-500/20 px-3 py-2 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 size={16} /> Parceiro Ativado
              </div>
            ) : ativo ? (
              <div
                className="flex items-center gap-2 rounded-lg border border-blue-500/50 bg-blue-500/20 px-3 py-2 text-sm font-medium text-blue-600 dark:text-blue-400"
                title="Aceitou os termos. Vira Ativado no primeiro uso do canal (oportunidade validada, proposta ou venda)."
              >
                <BadgeCheck size={16} /> Parceiro Ativo
              </div>
            ) : null}
            {gestao && perdido && (
              <button
                onClick={reabrir}
                className="flex items-center gap-2 rounded-lg bg-blue-500 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-600"
              >
                <RotateCcw size={16} /> Reabrir
              </button>
            )}
            {gestao && !perdido && !bloqueado && (
              <button
                onClick={() => setPerdendo(true)}
                className="flex items-center gap-2 rounded-lg bg-slate-500 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-600"
                title="A empresa não quis entrar ou desistiu"
              >
                <ThumbsDown size={16} /> Perdido
              </button>
            )}
            {gestao && !perdido && (
              <button
                onClick={alternarBloqueio}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-white transition-colors ${bloqueado ? "bg-blue-500 hover:bg-blue-600" : "bg-red-500 hover:bg-red-600"}`}
              >
                {bloqueado ? <ShieldCheck size={16} /> : <Ban size={16} />} {bloqueado ? "Desbloquear" : "Bloquear"}
              </button>
            )}
          </div>
        </div>
        <div className="mt-3">
          <EtapasParceria
            etapas={etapas}
            atual={parceiro.stage}
            fixas={[]}
          />
        </div>
      </div>

      {/* Conteúdo: 30/70 */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="w-full flex-shrink-0 space-y-3 overflow-y-auto border-b border-gray-200 p-4 dark:border-slate-700/50 lg:w-[30%] lg:border-b-0 lg:border-r">
          <ExpandableSection title="Programa de Parceiros" icon={<ShieldCheck size={18} />}>
            <div className="space-y-3">
              <FormField label="Tipo"><Input value={ehHunterCard ? "Hunter" : "Empresa"} disabled readOnly /></FormField>
              {/* O CNPJ fica só em "Dados do parceiro"; aqui só o CPF do hunter pessoa física. */}
              {parceiro.cpf && (
                <FormField label="CPF">
                  <Input value={maskCPF(parceiro.cpf)} disabled readOnly />
                </FormField>
              )}
              {veChavePix && (
                <FormField label="Chave PIX">
                  <Input {...propsDeTexto(form, setForm, "pix_key", !podeEditar || user?.role === "finance")} maxLength={140} placeholder="Não informada" />
                </FormField>
              )}
              {/* A empresa indicada não vê quem a indicou (o backend também não manda). */}
              {(gestao || !meuCard) && (
              <FormField label="Indicado por">
                {gestao && !ehHunterCard ? (
                  <SelectMenu flutuante
                    value={form.indicated_by_partner_id ? String(form.indicated_by_partner_id) : ""}
                    placeholder="Ninguém"
                    options={[
                      { value: "", label: "Ninguém" },
                      ...hunters
                        .filter((h) => (h.stage !== "bloqueado" && h.stage !== "perdido") || h.id === parceiro.indicated_by_partner_id)
                        .map((h) => ({ value: String(h.id), label: h.name })),
                    ]}
                    onChange={(v) => setForm({ ...form, indicated_by_partner_id: v ? Number(v) : null })}
                  />
                ) : (
                  <Input value={parceiro.indicated_by_name ?? "Ninguém"} disabled readOnly />
                )}
              </FormField>
              )}
              <FormField label="Termos aceitos em">
                <Input
                  value={parceiro.terms_accepted_at ? new Date(parceiro.terms_accepted_at).toLocaleDateString("pt-BR") : "Pendente"}
                  disabled
                  readOnly
                />
              </FormField>
            </div>
          </ExpandableSection>

          <ExpandableSection title="Dados do parceiro" icon={<Building2 size={18} />}>
            <div className="space-y-3">
              {CAMPOS_TEXTO.map(({ nome, label }) => (
                <FormField key={nome} label={label} required={nome === "name"} error={erros[nome]}>
                  <Input
                    {...propsDeTexto(form, setForm, nome, !podeEditar || (nome === "cnpj" && !gestao))}
                    {...(nome === "name" && podeEditar ? { placeholder: "Razão social do parceiro" } : {})}
                  />
                </FormField>
              ))}
              <CamposDeListaDoParceiro form={form} setForm={setForm} salvo={parceiro} disabled={!podeEditar} />
            </div>
          </ExpandableSection>

          {/* Qualificação: só admin e gerente mudam; os outros acompanham. */}
          <ExpandableSection title="Qualificação" icon={<ClipboardCheck size={18} />}>
            <div className="space-y-3">
              {/* Quem trouxe a empresa (a empresa indicada não recebe esse nome do backend). */}
              {parceiro.indicated_by_name && !ehHunterCard && (
                <FormField label="Hunter responsável" hint="Quem indicou a empresa ao Programa.">
                  <Input value={parceiro.indicated_by_name} disabled readOnly />
                </FormField>
              )}
              <FormField label="Responsável H&S">
                {gestao ? (
                  <SelectMenu flutuante
                    value={form.hs_owner_id ? String(form.hs_owner_id) : ""}
                    placeholder="Escolha"
                    options={usuariosHs}
                    onChange={(v) => setForm({ ...form, hs_owner_id: v ? Number(v) : null })}
                  />
                ) : (
                  <Input value={parceiro.hs_owner_name ?? "Nenhum"} disabled />
                )}
              </FormField>
              <FormField label="Status de qualificação">
                <SelectMenu flutuante
                  value={form.qualification_status ?? ""}
                  placeholder={gestao ? "Escolha" : "Não informado"}
                  disabled={!gestao}
                  options={QUALIFICACAO_OPCOES}
                  onChange={(v) => setForm({ ...form, qualification_status: v })}
                />
              </FormField>
              <FormField label="Data de onboarding">
                <Input
                  type="date"
                  value={form.onboarding_date ?? ""}
                  disabled={!gestao}
                  onChange={(e) => setForm({ ...form, onboarding_date: e.target.value })}
                />
              </FormField>
            </div>
          </ExpandableSection>

          {/* Equipe: responsáveis da empresa (os logins do dono, só a gestão vê) e vendedores, numa lista só.
              O banco continua com as duas listas; só a tela junta. */}
          {mostraEquipe && (
          <ExpandableSection
            title="Equipe"
            icon={<Users size={18} />}
            badge={equipe.filter((m) => m.is_active).length + (gestao ? acessos.filter((a) => a.is_active).length : 0)}
          >
            <div className="space-y-3">
              <div className="space-y-2">
                {gestao && acessos.map((a) => (
                  <div key={`a${a.id}`} className={linhaLista}>
                    <span className="min-w-0">
                      <span className={a.is_active ? "text-slate-900 dark:text-white" : "text-slate-400 line-through"}>{a.name || a.email}</span>
                      <Etiqueta tipo="responsavel" />
                      {a.name && <span className="block truncate text-xs text-slate-500">{a.email}</span>}
                    </span>
                    <span className="flex flex-wrap items-center justify-end gap-2">
                      <StatusDoAcesso status={a.status_acesso} expiraEm={a.convite_expira_em} />
                      <AcoesDoConvite
                        url={parceriasService.urlConviteAcesso(id, a.id)}
                        status={a.status_acesso}
                        onFeito={async () => setAcessos(await parceriasService.listarAcessos(id))}
                      />
                      <button onClick={() => alternarAcesso(a)} className={a.is_active ? acaoVermelha : acaoVerde} title={a.is_active ? "Desativar" : "Reativar"}>
                        {a.is_active ? <UserX size={14} /> : <UserCheck size={14} />}
                      </button>
                    </span>
                  </div>
                ))}
                {equipe.map((m) => (
                  <div key={`m${m.id}`}>
                    <div className={linhaLista}>
                      <span className="min-w-0">
                        <span className={m.is_active ? "text-slate-900 dark:text-white" : "text-slate-400 line-through"}>{m.name}</span>
                        <Etiqueta tipo="vendedor" />
                        {m.email && <span className="block truncate text-xs text-slate-500">{m.email}</span>}
                      </span>
                      <span className="flex flex-wrap items-center justify-end gap-2">
                        {m.user_id && <StatusDoAcesso status={m.status_acesso} expiraEm={m.convite_expira_em} />}
                        {m.user_id && podeGerirLogin && (
                          <AcoesDoConvite
                            url={parceriasService.urlConviteMembro(id, m.id)}
                            status={m.status_acesso}
                            onFeito={async () => setEquipe(await parceriasService.listarEquipe(id))}
                          />
                        )}
                        {podeGerirLogin && !m.user_id && m.email && m.is_active && (
                          <button onClick={() => setDarAcessoA(darAcessoA === m.id ? null : m.id)} className={acaoVerde} title="Dar acesso ao CRM">
                            <KeyRound size={14} />
                          </button>
                        )}
                        {podeEditar && (!m.user_id || podeGerirLogin) && (
                          <button onClick={() => alternarMembro(m)} className={m.is_active ? acaoVermelha : acaoVerde} title={m.is_active ? "Desativar" : "Reativar"}>
                            {m.is_active ? <UserX size={14} /> : <UserCheck size={14} />}
                          </button>
                        )}
                      </span>
                    </div>
                    {darAcessoA === m.id && (
                      <div className="mt-2 rounded-lg border border-gray-200/50 p-3 dark:border-slate-700/50">
                        <FormularioDeAcesso
                          pedirNomeEmail={false}
                          rotuloBotao={`Dar acesso a ${m.name}`}
                          onEnviar={(d) => darAcessoAoMembro(m, d)}
                        />
                      </div>
                    )}
                  </div>
                ))}
                {equipe.length === 0 && (!gestao || acessos.length === 0) && (
                  <p className="py-2 text-center text-sm text-slate-400">Ninguém na equipe ainda</p>
                )}
              </div>
              {podeEditar && (
                <div className="space-y-2 border-t border-gray-200/50 pt-3 dark:border-slate-700/50">
                  {/* Só a gestão cria o login do responsável da empresa; o dono adiciona só vendedor. */}
                  {gestao && (
                    <FormField label="Adicionar">
                      <SelectMenu
                        flutuante
                        value={novoTipo}
                        options={[
                          { value: "vendedor", label: "Vendedor" },
                          { value: "responsavel", label: "Responsável da empresa (login do dono)" },
                        ]}
                        onChange={(v) => setNovoTipo(v as "vendedor" | "responsavel")}
                      />
                    </FormField>
                  )}
                  {gestao && novoTipo === "responsavel" ? (
                    <FormularioDeAcesso pedirNomeEmail rotuloBotao="Criar acesso do responsável" onEnviar={criarAcesso} />
                  ) : (
                    <>
                      <FormField label="Nome" required>
                        <Input {...propsDeTexto(novoMembro, setNovoMembro, "name")} />
                      </FormField>
                      <FormField label="E-mail" error={errosMembro.email}>
                        <Input type="email" placeholder="nome@empresa.com.br" {...propsDeTexto(novoMembro, setNovoMembro, "email")} />
                      </FormField>
                      <FormField label="Telefone" error={errosMembro.phone}>
                        <Input placeholder="(00) 00000-0000" {...propsDeTexto(novoMembro, setNovoMembro, "phone")} />
                      </FormField>
                      <Button size="sm" fullWidth onClick={adicionarMembro} disabled={!novoMembro.name.trim() || temErro(errosMembro)}>
                        Adicionar vendedor
                      </Button>
                    </>
                  )}
                </div>
              )}
            </div>
          </ExpandableSection>
          )}

          {/* Um Salvar só, fixo no pé da coluna: aparece quando há alteração e some ao salvar,
              descartar ou desfazer na mão. Quem não pode editar nunca vê. */}
          {sujo && (
            <div className="sticky bottom-0 z-10 -mx-4 -mb-4 flex flex-wrap items-center justify-between gap-2 border-t border-amber-500/40 bg-amber-50 px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.08)] dark:bg-slate-900">
              <span className="text-sm font-medium text-amber-700 dark:text-amber-400">Alterações não salvas</span>
              <span className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => setForm(formDoParceiro(parceiro))}>Descartar</Button>
                <Button size="sm" onClick={salvar} disabled={!form.name?.trim() || temErro(erros)}>Salvar</Button>
              </span>
            </div>
          )}
        </div>

        <AbasDoCard
          key={id}
          alvo={{ tipo: "parceiro", id }}
          versao={parceiro.updated_at}
          somenteExtras={externoAlheio}
          extras={[{
            chave: "oportunidades", rotulo: "Oportunidades", icone: <Trello size={16} />,
            conteudo: (
              // Uma faixa só com todas as etapas, na ordem do Pipeline: abertas em azul, Ganho em verde, Perdido em vermelho.
              <div className="space-y-3">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {etapasOp.reduce((s, e) => s + (parceiro.oportunidades_por_etapa[e.codigo] ?? 0), 0)} oportunidade(s) no Pipeline
                </p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
                  {etapasOp.map((e) => {
                    const n = parceiro.oportunidades_por_etapa[e.codigo] ?? 0;
                    const cor = e.codigo === "ganho"
                      ? "border-t-emerald-500 dark:border-t-emerald-500 text-emerald-600 dark:text-emerald-400"
                      : e.codigo === "perdido"
                        ? "border-t-red-500 dark:border-t-red-500 text-red-600 dark:text-red-400"
                        : "border-t-blue-500 dark:border-t-blue-500 text-blue-600 dark:text-blue-400";
                    return (
                      <button
                        type="button"
                        key={e.codigo}
                        onClick={() => abrirEtapa(e.codigo)}
                        disabled={n === 0}
                        title={n > 0 ? `Ver as oportunidades em ${e.nome}` : undefined}
                        className={`rounded-lg border border-t-4 border-gray-200 bg-white px-3 py-3 text-center transition-colors enabled:hover:bg-gray-50 disabled:cursor-default dark:border-slate-700/50 dark:bg-slate-800/30 dark:enabled:hover:bg-slate-800/60 ${cor}${etapaAberta === e.codigo ? " ring-2 ring-emerald-500" : ""}`}
                      >
                        <p className={`text-2xl font-bold ${n > 0 ? "" : "text-slate-400 dark:text-slate-500"}`}>{n}</p>
                        <p className="mt-1 text-xs leading-tight text-slate-500 dark:text-slate-400">{e.nome}</p>
                      </button>
                    );
                  })}
                </div>
                {etapaAberta && <ListaDaEtapa ops={ops?.filter((o) => o.stage === etapaAberta) ?? null} />}
              </div>
            ),
          }, ...(externoAlheio || ehHunterCard ? [] : [{
            chave: "contrato", rotulo: "Contrato", icone: <FileSignature size={16} />,
            conteudo: <ContratoDoParceiro parceiro={parceiro} podeEditar={podeEditar} onParceiro={preencher} />,
          }])]}
        />
      </div>

      {gestao && (
        <PerderParceiroModal
          isOpen={perdendo}
          motivos={motivosPerda}
          onClose={() => setPerdendo(false)}
          onConfirmar={perder}
        />
      )}
    </div>
  );
}

/** Etiqueta do papel na Equipe: Responsável da empresa (login do dono) ou Vendedor. */
function Etiqueta({ tipo }: { tipo: "responsavel" | "vendedor" }) {
  return tipo === "responsavel" ? (
    <span className="ml-1.5 inline-block rounded-full bg-violet-500/15 px-2 text-[11px] font-medium text-violet-600 dark:text-violet-400">
      Responsável da empresa
    </span>
  ) : (
    <span className="ml-1.5 inline-block rounded-full bg-blue-500/15 px-2 text-[11px] font-medium text-blue-600 dark:text-blue-400">
      Vendedor
    </span>
  );
}

/** Oportunidades de uma etapa, abertas pelo contador da aba Oportunidades. */
function ListaDaEtapa({ ops }: { ops: Oportunidade[] | null }) {
  return (
    <div className="rounded-lg border border-gray-200 dark:border-slate-700/50">
      {ops === null ? (
        <p className="p-3 text-sm text-slate-400">Carregando…</p>
      ) : ops.length === 0 ? (
        <p className="p-3 text-sm text-slate-400">Nenhuma oportunidade que você possa abrir nesta etapa.</p>
      ) : (
        ops.map((o) => (
          <Link
            key={o.id}
            to={`/parcerias/oportunidades/${o.id}`}
            className="flex items-center justify-between gap-3 border-b border-gray-100 px-3 py-2 text-sm last:border-b-0 hover:bg-gray-50 dark:border-slate-700/50 dark:hover:bg-slate-800/50"
          >
            <span className="min-w-0">
              <span className="block truncate font-medium text-slate-900 dark:text-white">{o.title}</span>
              <span className="block truncate text-xs text-slate-500">
                {o.company_name}{o.seller_name ? ` · ${o.seller_name}` : ""}
              </span>
            </span>
            <span className="flex-shrink-0 text-slate-700 dark:text-slate-300">
              {Number(o.total_value ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </span>
          </Link>
        ))
      )}
    </div>
  );
}
