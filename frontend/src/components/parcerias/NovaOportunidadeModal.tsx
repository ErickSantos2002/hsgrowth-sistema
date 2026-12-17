import { useEffect, useState } from "react";
import { BaseModal, Button, FormField, Input, SelectMenu, Textarea } from "../common";
import { showError, showSuccess } from "../../utils/toast";
import { DEAL_TYPES, RELATIONSHIP_TYPES, SECTORS } from "../../constants/blueprintOptions";
import parceriasService, {
  ConsultaCnpj, Membro, Oportunidade, OportunidadeForm, Parceiro, mensagemDeErro,
} from "../../services/parceriasService";
import { PERFIS_DO_PARCEIRO, PERFIS_GESTAO } from "../../constants/parcerias";
import liberacoesCnpjService from "../../services/liberacoesCnpjService";
import { SEGMENTOS_POR_SETOR, opcoesComAntigo, opcoesDeUf } from "../../constants/listasParcerias";
import { useAuth } from "../../hooks/useAuth";
import { OBRIGATORIOS_EMPRESA_CONTATO, cnpjValido, errosDoForm, faltando, limparCnpj, propsDeTexto } from "./campos";
import ResultadoSemaforo from "./ResultadoSemaforo";

interface Props {
  isOpen: boolean;
  /** Parceiros que o usuário enxerga: o parceiro vê só o dele (um). */
  parceiros: Parceiro[];
  /** Admin/gerente escolhem o parceiro; o parceiro cria sempre no próprio canal. */
  escolheParceiro: boolean;
  onClose: () => void;
  onCriada: (op: Oportunidade) => void;
}

const opcoes = (lista: string[]) => lista.map((v) => ({ value: v, label: v }));

const VAZIO: OportunidadeForm = {
  title: "", deal_type: "", sector: "", relationship_type: "", context: "", cnpj: "", company_name: "", company_segment: "",
  company_city: "", company_state: "", contact_name: "", contact_role: "", contact_phone: "", contact_email: "",
};

export default function NovaOportunidadeModal({ isOpen, parceiros, escolheParceiro, onClose, onCriada }: Props) {
  const [form, setForm] = useState<OportunidadeForm>(VAZIO);
  const [equipe, setEquipe] = useState<Membro[]>([]);
  const [salvando, setSalvando] = useState(false);
  const { user } = useAuth();
  const ehVendedor = user?.role === "partner_member";
  // O hunter não tem equipe: não há vendedor responsável a escolher.
  const partnerId = escolheParceiro ? form.partner_id : user?.partner_id;
  const ehHunter = user?.role === "hunter" || parceiros.find((p) => p.id === partnerId)?.kind === "hunter";
  const gestao = PERFIS_GESTAO.includes(user?.role ?? "");
  const [consulta, setConsulta] = useState<ConsultaCnpj | null>(null);
  const [consultando, setConsultando] = useState(false);
  // CNPJ em vermelho para o parceiro: em vez de cadastrar, pede liberação à H&S (Klose, Entrega C).
  const ladoDoParceiro = PERFIS_DO_PARCEIRO.includes(user?.role ?? "");
  const [pedindo, setPedindo] = useState(false);
  const [motivoPedido, setMotivoPedido] = useState("");

  useEffect(() => {
    if (isOpen) {
      setForm(VAZIO);
      setConsulta(null);
    }
  }, [isOpen]);

  // Abrir de novo ou trocar o CNPJ desfaz o pedido em andamento.
  useEffect(() => {
    setPedindo(false);
    setMotivoPedido("");
  }, [isOpen, form.cnpj]);

  useEffect(() => {
    // O vendedor do parceiro não lê a equipe (404): o backend o define como responsável.
    if (!isOpen || !partnerId || ehVendedor || ehHunter) {
      setEquipe([]);
      return;
    }
    parceriasService.listarEquipe(partnerId).then((m) => setEquipe(m.filter((x) => x.is_active))).catch(() => setEquipe([]));
  }, [isOpen, partnerId, ehVendedor, ehHunter]);

  const texto = (nome: keyof OportunidadeForm & string) => propsDeTexto(form, setForm, nome);
  const erros = errosDoForm(form);

  /** Completa a empresa pela Receita, só nos campos vazios. Se a Receita falhar, segue à mão. */
  const completarPelaReceita = () => {
    parceriasService.dadosDoCnpj(form.cnpj ?? "").then((d) => setForm((f) => ({
      ...f,
      company_name: f.company_name || d.razao_social || "",
      company_city: f.company_city || d.cidade || "",
      company_state: f.company_state || d.uf || "",
      sector: f.sector || d.setor_sugerido || "",
    }))).catch(() => undefined);
  };

  const consultar = async () => {
    setConsultando(true);
    try {
      const c = await parceriasService.consultarCnpj(form.cnpj ?? "");
      setConsulta(c);
      if (c.resultado !== "vermelho" || gestao) completarPelaReceita();
    } catch (e) {
      setConsulta(null);
      showError(mensagemDeErro(e, "Erro ao consultar o CNPJ."));
    } finally {
      setConsultando(false);
    }
  };
  // Passo 2 só com a consulta do CNPJ atual: verde/amarelo, vermelho para a gestão (com justificativa)
  // ou vermelho para o parceiro que decidiu pedir liberação.
  const consultaValida = !!consulta && consulta.cnpj === limparCnpj(form.cnpj ?? "");
  const vermelhoParaParceiro = consultaValida && consulta.resultado === "vermelho" && ladoDoParceiro;
  const liberado = consultaValida && (consulta.resultado !== "vermelho" || gestao || pedindo);
  const precisaJustificar = consultaValida && consulta.resultado === "vermelho" && gestao;

  const obrigatorios = ["title", "deal_type", "sector", "relationship_type", "context", "cnpj", ...OBRIGATORIOS_EMPRESA_CONTATO];
  const pronto = faltando(form, obrigatorios).length === 0 && (!escolheParceiro || !!form.partner_id)
    && Object.keys(erros).length === 0
    && liberado && (!precisaJustificar || !!form.cnpj_justificativa?.trim())
    && (!pedindo || !!motivoPedido.trim());

  const salvar = async () => {
    setSalvando(true);
    try {
      const dados = Object.fromEntries(
        Object.entries(form).map(([k, v]) => [k, typeof v === "string" && v.trim() === "" ? null : v])
      ) as OportunidadeForm;
      if (pedindo) {
        await liberacoesCnpjService.pedir({ kind: "criar_oportunidade", reason: motivoPedido.trim(), payload: { ...dados } });
        showSuccess("Pedido enviado. Você será avisado quando a H&S decidir.");
        onClose();
        return;
      }
      onCriada(await parceriasService.criarOportunidade(dados));
    } catch (e) {
      showError(mensagemDeErro(e, "Erro ao cadastrar a oportunidade."));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Nova oportunidade"
      subtitle="Consulte o CNPJ primeiro: a empresa é preenchida pela Receita. Entra em Novo Lead com a elegibilidade Em análise."
      size="xl"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button onClick={salvar} loading={salvando} disabled={!pronto}>
            {pedindo ? "Enviar pedido de liberação" : "Cadastrar"}
          </Button>
        </div>
      }
    >
      <div className="mb-4 space-y-3">
        <div className="flex items-end gap-2">
          <FormField label="CNPJ da empresa" required error={erros.cnpj} className="flex-1">
            <Input {...texto("cnpj")} placeholder="00.000.000/0000-00" />
          </FormField>
          <Button onClick={consultar} loading={consultando} disabled={!cnpjValido(form.cnpj ?? "")}>Consultar</Button>
        </div>
        {consultaValida && consulta && <ResultadoSemaforo consulta={consulta} />}
        {vermelhoParaParceiro && !pedindo && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-gray-200 px-4 py-3 dark:border-slate-700/50">
            <p className="flex-1 text-sm text-slate-600 dark:text-slate-300">
              Preencha a oportunidade e explique o motivo. Ela só entra no Pipeline se a H&amp;S liberar.
            </p>
            <Button variant="secondary" onClick={() => { setPedindo(true); completarPelaReceita(); }}>
              Pedir liberação à H&amp;S
            </Button>
          </div>
        )}
        {pedindo && (
          <FormField label="Motivo do pedido" required hint={`${motivoPedido.length}/500`}>
            <Textarea
              value={motivoPedido}
              maxLength={500}
              rows={2}
              placeholder="Por que você deve ficar com esta empresa? Ex.: o cliente me procurou."
              onChange={(e) => setMotivoPedido(e.target.value)}
            />
          </FormField>
        )}
        {precisaJustificar && (
          <FormField label="Justificativa para cadastrar mesmo assim" required hint={`${(form.cnpj_justificativa ?? "").length}/500`}>
            <Textarea
              value={form.cnpj_justificativa ?? ""}
              maxLength={500}
              rows={2}
              onChange={(e) => setForm({ ...form, cnpj_justificativa: e.target.value })}
            />
          </FormField>
        )}
      </div>

      {liberado && (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {escolheParceiro && (
          <FormField label="Parceiro" required>
            <SelectMenu flutuante
              value={form.partner_id ? String(form.partner_id) : ""}
              placeholder="Escolha o parceiro"
              options={parceiros.map((p) => ({ value: String(p.id), label: p.name }))}
              onChange={(v) => setForm({ ...form, partner_id: Number(v), seller_member_id: null })}
            />
          </FormField>
        )}
        {!ehHunter && <FormField label="Vendedor responsável">
          {ehVendedor ? (
            <Input value={user?.name ?? ""} disabled readOnly />
          ) : (
          <SelectMenu flutuante
            value={form.seller_member_id ? String(form.seller_member_id) : ""}
            placeholder={equipe.length ? "Escolha" : "Cadastre a equipe no card do parceiro"}
            disabled={!equipe.length}
            options={equipe.map((m) => ({ value: String(m.id), label: m.name }))}
            onChange={(v) => setForm({ ...form, seller_member_id: Number(v) })}
          />
          )}
        </FormField>}
        <FormField label="Título do card" required className="sm:col-span-2"><Input {...texto("title")} /></FormField>
        <FormField label="Tipo de negócio" required>
          <SelectMenu flutuante value={form.deal_type ?? ""} placeholder="Escolha" options={opcoes(DEAL_TYPES)} onChange={(v) => setForm({ ...form, deal_type: v })} />
        </FormField>
        <FormField label="Tipo de relacionamento" required>
          <SelectMenu flutuante value={form.relationship_type ?? ""} placeholder="Escolha" options={opcoes(RELATIONSHIP_TYPES)} onChange={(v) => setForm({ ...form, relationship_type: v })} />
        </FormField>
        <FormField label="Setor da empresa" required>
          <SelectMenu flutuante value={form.sector ?? ""} placeholder="Escolha" options={opcoes(SECTORS)}
            onChange={(v) => setForm({ ...form, sector: v, company_segment: "" })} />
        </FormField>
        <FormField label="Segmento">
          <SelectMenu flutuante value={form.company_segment ?? ""} placeholder={form.sector ? "Escolha" : "Escolha o setor antes"}
            disabled={!form.sector}
            options={[{ value: "", label: "Nenhum" }, ...opcoesComAntigo(SEGMENTOS_POR_SETOR[form.sector ?? ""] ?? [])]}
            onChange={(v) => setForm({ ...form, company_segment: v })} />
        </FormField>
        <FormField label="Contexto da indicação e necessidade" required className="sm:col-span-2"
          hint={`${(form.context ?? "").length}/2000`}>
          <Textarea {...texto("context")} rows={3} placeholder="O que a empresa precisa, quantos aparelhos, prazo..." />
        </FormField>

        <TituloDoGrupo titulo="Empresa" texto="Vai para o cadastro de Clientes do CRM." />
        <FormField label="Razão social" required className="sm:col-span-2"><Input {...texto("company_name")} /></FormField>
        <FormField label="Cidade" required><Input {...texto("company_city")} /></FormField>
        <FormField label="UF" required error={erros.company_state}>
          <SelectMenu flutuante value={form.company_state ?? ""} placeholder="Escolha" options={opcoesDeUf()}
            onChange={(v) => setForm({ ...form, company_state: v })} />
        </FormField>

        <TituloDoGrupo titulo="Contato na empresa" texto="A pessoa com quem você negocia. Vai para o cadastro de Pessoas do CRM." />
        <FormField label="Nome do contato" required><Input {...texto("contact_name")} /></FormField>
        <FormField label="Cargo"><Input {...texto("contact_role")} /></FormField>
        <FormField label="Telefone do contato" required error={erros.contact_phone}><Input {...texto("contact_phone")} /></FormField>
        <FormField label="E-mail do contato" required error={erros.contact_email}><Input type="email" {...texto("contact_email")} /></FormField>
      </div>
      )}
    </BaseModal>
  );
}

/** Separador entre os grupos do formulário (Empresa, Contato). */
function TituloDoGrupo({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="border-t border-gray-200 pt-3 dark:border-slate-700/50 sm:col-span-2">
      <p className="text-sm font-semibold text-slate-900 dark:text-white">{titulo}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400">{texto}</p>
    </div>
  );
}
