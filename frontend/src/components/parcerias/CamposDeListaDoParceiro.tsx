import { FormField, SelectMenu } from "../common";
import { SECTORS } from "../../constants/blueprintOptions";
import {
  ORIGENS_DO_PARCEIRO, SEP_SETORES, SEP_UFS, TIPOS_DE_PARCEIRO, UFS, opcoesComAntigo, separar,
} from "../../constants/listasParcerias";
import type { Parceiro, ParceiroForm } from "../../services/parceriasService";
import MultiSelecao from "./MultiSelecao";

interface Props {
  form: ParceiroForm;
  setForm: (f: ParceiroForm) => void;
  /** O parceiro salvo (para mostrar valor antigo fora da lista). */
  salvo?: Parceiro | null;
  disabled?: boolean;
}

/** Tipo, Origem, Região (UFs) e Setores em que atua — listas fechadas (Klose, item 4). */
export default function CamposDeListaDoParceiro({ form, setForm, salvo, disabled }: Props) {
  const siglas = UFS.map((u) => u.sigla);
  // Texto livre de antes da lista: aparece como "Antes: ..." até alguém escolher de novo.
  const regiaoAntiga = salvo?.region && separar(salvo.region, SEP_UFS).some((v) => !siglas.includes(v))
    ? salvo.region : null;
  const setoresAntigos = salvo?.segment && separar(salvo.segment, SEP_SETORES).some((s) => !SECTORS.includes(s))
    ? salvo.segment : null;
  return (
    <>
      <FormField label="Tipo de parceiro">
        <SelectMenu flutuante value={form.partner_type ?? ""} disabled={disabled} placeholder="Escolha"
          options={[{ value: "", label: "Nenhum" }, ...opcoesComAntigo(TIPOS_DE_PARCEIRO, salvo?.partner_type)]}
          onChange={(v) => setForm({ ...form, partner_type: v })} />
      </FormField>
      <FormField label="Origem do parceiro">
        <SelectMenu flutuante value={form.origin ?? ""} disabled={disabled} placeholder="Escolha"
          options={[{ value: "", label: "Nenhuma" }, ...opcoesComAntigo(ORIGENS_DO_PARCEIRO, salvo?.origin)]}
          onChange={(v) => setForm({ ...form, origin: v })} />
      </FormField>
      <FormField label="Região (UFs)" hint={regiaoAntiga ? `Antes: ${regiaoAntiga}` : undefined}>
        <MultiSelecao disabled={disabled} placeholder="Escolha as UFs"
          valores={regiaoAntiga && form.region === regiaoAntiga ? [] : separar(form.region, SEP_UFS)}
          opcoes={UFS.map((u) => ({ value: u.sigla, label: `${u.sigla} — ${u.nome}` }))}
          onChange={(v) => setForm({ ...form, region: [...v].sort().join(SEP_UFS) })} />
      </FormField>
      <FormField label="Setores em que atua" hint={setoresAntigos ? `Antes: ${setoresAntigos}` : undefined}>
        <MultiSelecao disabled={disabled} placeholder="Escolha os setores"
          valores={setoresAntigos && form.segment === setoresAntigos ? [] : separar(form.segment, SEP_SETORES)}
          opcoes={SECTORS.map((s) => ({ value: s, label: s }))}
          onChange={(v) => setForm({ ...form, segment: SECTORS.filter((s) => v.includes(s)).join(SEP_SETORES) })} />
      </FormField>
    </>
  );
}
