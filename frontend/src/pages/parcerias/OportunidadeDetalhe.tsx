import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, Briefcase, Building2, CheckCircle2, DollarSign, ExternalLink, RefreshCw, ShieldCheck, XCircle,
} from "lucide-react";
import { Button, FormField, Input, LoadingSpinner, SelectMenu, Textarea } from "../../components/common";
import ExpandableSection from "../../components/cardDetails/ExpandableSection";
import ClientModal from "../../components/clients/ClientModal";
import PersonModal from "../../components/persons/PersonModal";
import AbasDoCard from "../../components/parcerias/AbasDoCard";
import EtapasParceria from "../../components/parcerias/EtapasParceria";
import ModalTrava, { faltasParaMover, temFalta } from "../../components/parcerias/ModalTrava";
import CalibracoesDaOportunidade from "../../components/parcerias/CalibracoesDaOportunidade";
import ProdutosDaOportunidade from "../../components/parcerias/ProdutosDaOportunidade";
import { OBRIGATORIOS_EMPRESA_CONTATO, errosDoForm, faltando, paraTela, propsDeTexto } from "../../components/parcerias/campos";
import { useAuth } from "../../hooks/useAuth";
import { showError, showSuccess } from "../../utils/toast";
import { DEAL_TYPES, LOSS_REASONS_ACQUISITION, RELATIONSHIP_TYPES, SECTORS } from "../../constants/blueprintOptions";
import { SEGMENTOS_POR_SETOR, opcoesComAntigo, opcoesDeUf } from "../../constants/listasParcerias";
import {
  ELEGIBILIDADE_COR, ELEGIBILIDADE_LABEL, MOTIVO_SEMAFORO, PERFIS_DO_PARCEIRO, PERFIS_GESTAO, PERFIS_QUE_EDITAM,
  SEMAFORO_COR, SEMAFORO_LABEL, formatarMoeda,
} from "../../constants/parcerias";
import parceriasService, {
  Etapa, Membro, MoverPayload, Oportunidade, OportunidadeForm, mensagemDeErro,
} from "../../services/parceriasService";
import clientService, { Client } from "../../services/clientService";
import personService, { Person } from "../../services/personService";

const opcoes = (lista: string[]) => lista.map((v) => ({ value: v, label: v }));

export default function OportunidadeDetalhe() {
  const { opportunityId } = useParams();
  const id = Number(opportunityId);
  const navigate = useNavigate();
  const { user } = useAuth();
  const gestao = PERFIS_GESTAO.includes(user?.role ?? "");
  const ehDoParceiro = PERFIS_DO_PARCEIRO.includes(user?.role ?? "");
  // O vendedor do parceiro não vê a equipe (o backend nega) e só enxerga a si mesmo como responsável.
  const ehVendedor = user?.role === "partner_member";
  const ehHunter = user?.role === "hunter";
  const validaElegibilidade = gestao || user?.role === "finance";

  const [op, setOp] = useState<Oportunidade | null>(null);
  const [form, setForm] = useState<OportunidadeForm>({});
  const [etapas, setEtapas] = useState<Etapa[]>([]);
  const [equipe, setEquipe] = useState<Membro[]>([]);
  const [nota, setNota] = useState("");
  const [motivoGanho, setMotivoGanho] = useState("");
  const [destinoPendente, setDestinoPendente] = useState<string | null>(null);
  const [clienteAberto, setClienteAberto] = useState<Client | null>(null);
  const [pessoaAberta, setPessoaAberta] = useState<Person | null>(null);
  // Clientes e Pessoas são telas de Vendas: Financeiro e parceiro não abrem.
  const abreCadastro = !(ehDoParceiro || user?.role === "finance");

  const preencher = (o: Oportunidade) => {
    setOp(o);
    setForm({
      seller_member_id: o.seller_member_id ?? null, title: o.title, deal_type: o.deal_type, sector: o.sector,
      relationship_type: o.relationship_type, context: o.context, cnpj: paraTela("cnpj", o.cnpj),
      company_name: o.company_name, company_segment: o.company_segment ?? "", company_city: o.company_city ?? "",
      company_state: o.company_state ?? "", contact_name: o.contact_name ?? "", contact_role: o.contact_role ?? "",
      contact_phone: paraTela("contact_phone", o.contact_phone), contact_email: o.contact_email ?? "",
      expected_close_date: o.expected_close_date ?? "", modality: o.modality ?? null,
    });
  };

  const carregar = useCallback(async () => {
    try {
      const [o, e] = await Promise.all([parceriasService.buscarOportunidade(id), parceriasService.etapas()]);
      preencher(o);
      setEtapas(e.oportunidades);
      // A equipe só existe e só se lê no próprio canal (o vendedor, o hunter e o indicador recebem 404).
      const proprio = !ehDoParceiro || o.partner_id === user?.partner_id;
      if (user?.role !== "partner_member" && user?.role !== "hunter" && proprio) {
        setEquipe(await parceriasService.listarEquipe(o.partner_id));
      }
    } catch (err) {
      showError(mensagemDeErro(err, "Erro ao carregar a oportunidade."));
      navigate("/parcerias/oportunidades");
    }
  }, [id, navigate, user?.role, user?.partner_id, ehDoParceiro]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  if (!op) return <LoadingSpinner />;

  // Externo só mexe na oportunidade do próprio canal; a de empresa indicada ele só acompanha.
  const somenteLeitura = ehDoParceiro && op.partner_id !== user?.partner_id;
  const podeEditar = PERFIS_QUE_EDITAM.includes(user?.role ?? "") && !somenteLeitura;
  const ganho = op.stage === "ganho";
  const perdido = op.stage === "perdido";
  // Oportunidade ganha ou perdida só a gestão reabre e só ela corrige produtos e valores.
  const podeMover = podeEditar && (gestao || (!ganho && !perdido));
  // Tem decisão da H&S esperando (elegibilidade ou ganho): a seção já abre aberta.
  const decisaoPendente = validaElegibilidade && (op.eligibility_status === "em_analise" || (ganho && !op.won_confirmed_at));

  const salvar = async () => {
    try {
      const dados = Object.fromEntries(
        Object.entries(form).map(([k, v]) => [k, typeof v === "string" && v.trim() === "" ? null : v])
      ) as OportunidadeForm;
      // O vendedor do parceiro não troca o responsável (o backend recusa).
      if (ehVendedor || ehHunter) delete dados.seller_member_id;
      // Segmento e UF viraram lista: um valor antigo (texto livre) que ninguém mexeu não volta,
      // senão o backend recusa o Salvar inteiro.
      if ((dados.company_segment ?? null) === (op?.company_segment ?? null)) delete dados.company_segment;
      if ((dados.company_state ?? null) === (op?.company_state ?? null)) delete dados.company_state;
      preencher(await parceriasService.atualizarOportunidade(id, dados));
      showSuccess("Oportunidade salva.");
    } catch (err) {
      showError(mensagemDeErro(err, "Erro ao salvar a oportunidade."));
    }
  };

  const abrirCliente = async () => {
    if (!op?.client_id) return;
    try {
      setClienteAberto(await clientService.getById(op.client_id));
    } catch (err) {
      showError(mensagemDeErro(err, "Erro ao abrir o cliente."));
    }
  };

  const abrirPessoa = async () => {
    if (!op?.person_id) return;
    try {
      setPessoaAberta(await personService.getById(op.person_id));
    } catch (err) {
      showError(mensagemDeErro(err, "Erro ao abrir a pessoa."));
    }
  };

  const mover = async (destino: string, extras: Partial<MoverPayload> = {}) => {
    try {
      preencher(await parceriasService.moverOportunidade(id, { stage: destino, ...extras }));
    } catch (err) {
      showError(mensagemDeErro(err, "Não foi possível mover a oportunidade."));
    }
  };

  const pedirMover = (destino: string) => {
    if (temFalta(faltasParaMover(destino, op))) setDestinoPendente(destino);
    else mover(destino);
  };

  const elegibilidade = async (status: string) => {
    try {
      preencher(await parceriasService.definirElegibilidade(id, status, nota.trim() || undefined));
      setNota("");
    } catch (err) {
      showError(mensagemDeErro(err, "Erro ao registrar a elegibilidade."));
    }
  };

  const decidirGanho = async (acao: "confirmar" | "negar") => {
    try {
      preencher(await parceriasService.confirmarGanho(id, acao, motivoGanho.trim() || undefined));
      setMotivoGanho("");
      showSuccess(acao === "confirmar" ? "Ganho confirmado." : "Ganho negado: a oportunidade voltou para Aguardando Pedido.");
    } catch (err) {
      showError(mensagemDeErro(err, "Erro ao registrar a confirmação do ganho."));
    }
  };

  const texto = (nome: keyof OportunidadeForm & string) => propsDeTexto(form, setForm, nome, !podeEditar);
  const erros = errosDoForm(form);
  // Oportunidade antiga pode ter vindo sem contato: o Salvar pede para completar.
  const faltam = podeEditar ? faltando(form, OBRIGATORIOS_EMPRESA_CONTATO) : [];
  const podeSalvar = Object.keys(erros).length === 0 && faltam.length === 0;
  const erroDe = (nome: string) => erros[nome] ?? (faltam.includes(nome) ? "Obrigatório" : undefined);
  const avisoFaltam = faltam.length > 0 && (
    <p className="text-xs text-amber-600 dark:text-amber-400">Complete os campos obrigatórios de Empresa e contato para salvar.</p>
  );

  return (
    <div className="flex h-full flex-col bg-gray-50 dark:bg-gradient-to-br dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {/* Cabeçalho */}
      <div className="flex-shrink-0 border-b border-gray-200 bg-white px-6 py-4 dark:border-slate-700/50 dark:bg-slate-900/50">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate("/parcerias/oportunidades")}
            className="rounded-lg p-2 transition-colors hover:bg-gray-100 dark:hover:bg-slate-800/50"
            title="Voltar para o board"
          >
            <ArrowLeft size={20} className="text-slate-500 dark:text-slate-400" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-bold text-slate-900 dark:text-white">{op.title}</h1>
            <p className="truncate text-sm text-slate-500 dark:text-slate-400">
              {op.company_name} · Parceiro: {op.partner_name} · Canal: {op.acquisition_channel}
            </p>
          </div>
          <div className="flex flex-shrink-0 items-center gap-2">
            {perdido || ganho ? (
              <>
                {perdido ? (
                  <div className="flex items-center gap-2 rounded-lg border border-red-500/50 bg-red-500/20 px-3 py-2 text-sm font-medium text-red-500 dark:text-red-400">
                    <XCircle size={16} /> Negócio Perdido
                  </div>
                ) : (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-500/50 bg-emerald-500/20 px-3 py-2 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 size={16} /> Negócio Ganho
                  </div>
                )}
                {gestao && (
                  <button onClick={() => mover("novo_lead")} title="Volta para Novo Lead" className="flex items-center gap-2 rounded-lg bg-blue-500 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-600">
                    <RefreshCw size={16} /> Reabrir Negócio
                  </button>
                )}
              </>
            ) : (
              podeEditar && (
                <>
                  <button onClick={() => pedirMover("perdido")} className="flex items-center gap-2 rounded-lg bg-red-500 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-red-600">
                    <XCircle size={16} /> Perdido
                  </button>
                  <button onClick={() => pedirMover("ganho")} className="flex items-center gap-2 rounded-lg bg-emerald-500 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-600">
                    <CheckCircle2 size={16} /> Ganho
                  </button>
                </>
              )
            )}
          </div>
        </div>
        <div className="mt-3">
          <EtapasParceria
            etapas={etapas}
            atual={op.stage}
            fixas={["ganho"]}
            onMover={podeMover ? pedirMover : undefined}
          />
        </div>
      </div>

      {somenteLeitura && (
        <div className="flex-shrink-0 border-b border-blue-500/30 bg-blue-500/10 px-6 py-2 text-sm text-blue-600 dark:text-blue-300">
          Você acompanha as oportunidades desta empresa.
        </div>
      )}

      {/* Conteúdo: 30/70 */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="w-full flex-shrink-0 space-y-3 overflow-y-auto border-b border-gray-200 p-4 dark:border-slate-700/50 lg:w-[30%] lg:border-b-0 lg:border-r">
          <ExpandableSection title="Elegibilidade" icon={<ShieldCheck size={18} />} defaultExpanded={decisaoPendente}>
            <div className="space-y-3">
              <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-sm font-medium text-slate-600 dark:text-slate-300">
                    <DollarSign size={14} className="text-emerald-400" />
                    <span>Valor do negócio</span>
                  </div>
                  <span className="text-lg font-bold text-emerald-500">{formatarMoeda(op.total_value)}</span>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">Produtos com descontos e frete.</p>
              </div>
              {op.cnpj_resultado && !ehDoParceiro && (
                <div className={`rounded-lg border px-3 py-2 text-xs ${SEMAFORO_COR[op.cnpj_resultado]}`}>
                  <div className="font-semibold">
                    CNPJ no cadastro: {SEMAFORO_LABEL[op.cnpj_resultado]}
                    {op.cnpj_motivo && op.cnpj_motivo !== "livre" && ` · ${MOTIVO_SEMAFORO[op.cnpj_motivo]}`}
                  </div>
                  {op.cnpj_resultado === "amarelo" && <p className="mt-0.5">Outra unidade da empresa já está com a H&amp;S ou com um parceiro — analisar.</p>}
                  {op.cnpj_justificativa && (
                    <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                      Liberado por {op.cnpj_liberado_por_name}: {op.cnpj_justificativa}
                    </p>
                  )}
                </div>
              )}
              <div>
                <span className={`rounded px-2 py-1 text-xs font-medium ${ELEGIBILIDADE_COR[op.eligibility_status]}`}>
                  {ELEGIBILIDADE_LABEL[op.eligibility_status]}
                </span>
                {op.eligibility_by_name && (
                  <p className="mt-2 text-xs text-slate-500">
                    por {op.eligibility_by_name}
                    {op.eligibility_at && ` em ${new Date(op.eligibility_at).toLocaleDateString("pt-BR")}`}
                  </p>
                )}
                {op.eligibility_note && <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{op.eligibility_note}</p>}
              </div>
              {perdido && op.loss_reason && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-300">
                  Perdida: {op.loss_reason}{op.loss_detail && ` — ${op.loss_detail}`}
                </div>
              )}
              {/* A elegibilidade não trava o board: a H&S valida em qualquer etapa, até depois do Ganho. */}
              {validaElegibilidade && op.eligibility_status === "em_analise" && (
                <div className="space-y-2 border-t border-gray-200/50 pt-3 dark:border-slate-700/50">
                  <Textarea value={nota} onChange={(e) => setNota(e.target.value)} rows={2} placeholder="Justificativa (obrigatória para rejeitar)" />
                  <div className="grid grid-cols-2 gap-2">
                    <Button size="sm" onClick={() => elegibilidade("validada")}>Validar</Button>
                    <Button size="sm" variant="danger" onClick={() => elegibilidade("rejeitada")} disabled={!nota.trim()}>Rejeitar</Button>
                  </div>
                </div>
              )}
              {ganho && (
                <div className="space-y-2 border-t border-gray-200/50 pt-3 dark:border-slate-700/50">
                  {op.won_confirmed_at ? (
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-600 dark:text-emerald-300">
                      Ganho confirmado por {op.won_confirmed_by_name ?? "—"} em {new Date(op.won_confirmed_at).toLocaleDateString("pt-BR")}
                    </div>
                  ) : (
                    <>
                      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-600 dark:text-amber-300">
                        Ganho a confirmar pela H&S.
                      </div>
                      {validaElegibilidade && (
                        <>
                          <Textarea value={motivoGanho} onChange={(e) => setMotivoGanho(e.target.value)} rows={2} placeholder="Motivo (obrigatório para negar)" />
                          <div className="grid grid-cols-2 gap-2">
                            <Button size="sm" onClick={() => decidirGanho("confirmar")}>Confirmar ganho</Button>
                            <Button size="sm" variant="danger" onClick={() => decidirGanho("negar")} disabled={!motivoGanho.trim()}>Negar ganho</Button>
                          </div>
                        </>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </ExpandableSection>

          <ExpandableSection title="Negócio" icon={<Briefcase size={18} />}>
            <div className="space-y-3">
              <FormField label="Título" required><Input {...texto("title")} /></FormField>
              <FormField label="Tipo de negócio" required>
                <SelectMenu flutuante value={form.deal_type ?? ""} disabled={!podeEditar} options={opcoes(DEAL_TYPES)} onChange={(v) => setForm({ ...form, deal_type: v })} />
              </FormField>
              <FormField label="Setor" required>
                <SelectMenu flutuante value={form.sector ?? ""} disabled={!podeEditar} options={opcoes(SECTORS)}
                  onChange={(v) => setForm({ ...form, sector: v, company_segment: "" })} />
              </FormField>
              <FormField label="Tipo de relacionamento" required>
                <SelectMenu flutuante value={form.relationship_type ?? ""} disabled={!podeEditar} options={opcoes(RELATIONSHIP_TYPES)} onChange={(v) => setForm({ ...form, relationship_type: v })} />
              </FormField>
              {!ehHunter && <FormField label="Vendedor responsável">
                <SelectMenu flutuante
                  value={form.seller_member_id ? String(form.seller_member_id) : ""}
                  placeholder="Sem vendedor"
                  disabled={!podeEditar || ehVendedor}
                  options={ehVendedor
                    ? (op.seller_member_id ? [{ value: String(op.seller_member_id), label: op.seller_name ?? user?.name ?? "" }] : [])
                    : equipe.filter((m) => m.is_active || m.id === op.seller_member_id).map((m) => ({ value: String(m.id), label: m.name }))}
                  onChange={(v) => setForm({ ...form, seller_member_id: Number(v) })}
                />
              </FormField>}
              <FormField label="Data esperada de fechamento">
                <Input type="date" {...texto("expected_close_date")} />
              </FormField>
              <FormField label="É venda ou locação?">
                {ehDoParceiro ? (
                  <Input value="Venda" disabled readOnly />
                ) : (
                  <SelectMenu flutuante
                    value={form.modality ?? ""}
                    placeholder="Escolha"
                    disabled={!podeEditar}
                    options={[{ value: "venda", label: "Venda" }, { value: "locacao", label: "Locação" }]}
                    onChange={(v) => setForm({ ...form, modality: v as "venda" | "locacao" })}
                  />
                )}
              </FormField>
              <FormField label="Contexto da indicação" required hint={`${(form.context ?? "").length}/2000`}>
                <Textarea {...texto("context")} rows={3} />
              </FormField>
              {podeEditar && avisoFaltam}
              {podeEditar && <Button onClick={salvar} fullWidth disabled={!podeSalvar}>Salvar</Button>}
            </div>
          </ExpandableSection>

          <ExpandableSection title="Empresa e contato" icon={<Building2 size={18} />}>
            <div className="space-y-3">
              {op.client_id && (
                <div className="space-y-1 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-sm text-slate-700 dark:text-slate-300">
                  <VinculoCrm rotulo="Cliente no CRM" nome={op.client_name} onAbrir={abreCadastro ? abrirCliente : undefined} />
                  {op.person_id && (
                    <VinculoCrm rotulo="Pessoa no CRM" nome={op.person_name} onAbrir={abreCadastro ? abrirPessoa : undefined} />
                  )}
                </div>
              )}
              <FormField label="CNPJ" required error={erros.cnpj}><Input {...texto("cnpj")} placeholder="00.000.000/0000-00" /></FormField>
              <FormField label="Razão social" required error={erroDe("company_name")}><Input {...texto("company_name")} /></FormField>
              <FormField label="Segmento">
                <SelectMenu flutuante value={form.company_segment ?? ""} disabled={!podeEditar || !form.sector}
                  placeholder={form.sector ? "Escolha" : "Escolha o setor antes"}
                  options={[{ value: "", label: "Nenhum" },
                    ...opcoesComAntigo(SEGMENTOS_POR_SETOR[form.sector ?? ""] ?? [], op.company_segment)]}
                  onChange={(v) => setForm({ ...form, company_segment: v })} />
              </FormField>
              <FormField label="Cidade" required error={erroDe("company_city")}><Input {...texto("company_city")} /></FormField>
              <FormField label="UF" required error={erroDe("company_state")}>
                <SelectMenu flutuante value={form.company_state ?? ""} disabled={!podeEditar} placeholder="Escolha"
                  options={opcoesDeUf(op.company_state)} onChange={(v) => setForm({ ...form, company_state: v })} />
              </FormField>
              <p className="border-t border-gray-200 pt-3 text-xs text-slate-500 dark:border-slate-700/50 dark:text-slate-400">
                Contato: a pessoa com quem se negocia na empresa (vai para Pessoas do CRM).
              </p>
              <FormField label="Nome do contato" required error={erroDe("contact_name")}><Input {...texto("contact_name")} /></FormField>
              <FormField label="Cargo"><Input {...texto("contact_role")} /></FormField>
              <FormField label="Telefone do contato" required error={erroDe("contact_phone")}><Input {...texto("contact_phone")} /></FormField>
              <FormField label="E-mail do contato" required error={erroDe("contact_email")}><Input type="email" {...texto("contact_email")} /></FormField>
              {podeEditar && <Button onClick={salvar} fullWidth disabled={!podeSalvar}>Salvar</Button>}
            </div>
          </ExpandableSection>

          <ProdutosDaOportunidade op={op} podeEditar={podeMover} onOportunidade={setOp} />
          {op.won_confirmed_at && !somenteLeitura && <CalibracoesDaOportunidade oportunidadeId={op.id} />}
        </div>
        {clienteAberto && (
          <ClientModal
            isOpen
            client={clienteAberto}
            onClose={() => setClienteAberto(null)}
            onSave={() => {
              setClienteAberto(null);
              carregar();
            }}
          />
        )}
        {pessoaAberta && (
          <PersonModal
            isOpen
            person={pessoaAberta}
            onClose={() => setPessoaAberta(null)}
            onSave={() => {
              setPessoaAberta(null);
              carregar();
            }}
          />
        )}

        {somenteLeitura ? (
          <div className="flex min-w-0 flex-1 items-center justify-center p-6 text-sm text-slate-500 dark:text-slate-400">
            Atividades e anexos desta oportunidade ficam com a empresa indicada.
          </div>
        ) : (
          <AbasDoCard alvo={{ tipo: "oportunidade", id }} versao={op.updated_at} />
        )}
      </div>

      <ModalTrava
        isOpen={!!destinoPendente}
        destinoNome={etapas.find((e) => e.codigo === destinoPendente)?.nome ?? ""}
        faltas={destinoPendente ? faltasParaMover(destinoPendente, op) : { motivo: false, data: false, modalidade: false }}
        motivos={LOSS_REASONS_ACQUISITION}
        externo={ehDoParceiro}
        onClose={() => setDestinoPendente(null)}
        onConfirmar={(extras) => {
          const destino = destinoPendente;
          setDestinoPendente(null);
          if (destino) mover(destino, extras);
        }}
      />
    </div>
  );
}

/** Linha "Cliente no CRM: Nome" com o link para a ficha (só para quem abre Clientes/Pessoas). */
function VinculoCrm({ rotulo, nome, onAbrir }: { rotulo: string; nome?: string | null; onAbrir?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="min-w-0 truncate">
        <span className="text-slate-500 dark:text-slate-400">{rotulo}:</span> {nome ?? "—"}
      </span>
      {onAbrir && (
        <button type="button" onClick={onAbrir} title="Abrir o cadastro" className="flex-shrink-0 text-blue-500 hover:text-blue-400">
          <ExternalLink size={14} />
        </button>
      )}
    </div>
  );
}
