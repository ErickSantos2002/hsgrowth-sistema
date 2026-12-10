import React from "react";
import { Mail, Phone, Linkedin } from "lucide-react";
import { Person } from "../../services/personService";

/** Formata telefone brasileiro: (00) 00000-0000 ou (00) 0000-0000. */
export const formatPhone = (phone: string | undefined | null) => {
  if (!phone) return "Não informado";
  const cleaned = phone.replace(/\D/g, "");
  if (cleaned.length === 11) return cleaned.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
  if (cleaned.length === 10) return cleaned.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
  return phone;
};

const vazio = "text-sm italic text-slate-400 dark:text-slate-500";
const caixa =
  "space-y-2 rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50/30 dark:bg-slate-900/30 px-3 py-2";
const titulo = "flex items-center gap-1 text-sm font-medium text-slate-600 dark:text-slate-300";
const rotulo = "text-xs text-slate-400 dark:text-slate-400";

const Linha: React.FC<{ label: string; valor?: string | null; azul?: boolean }> = ({ label, valor, azul }) => (
  <div>
    <p className={rotulo}>{label}</p>
    <p className={valor ? (azul ? "text-sm text-blue-400" : "text-sm text-slate-900 dark:text-white") : vazio}>
      {valor || "Não informado"}
    </p>
  </div>
);

/**
 * E-mails, telefones e redes sociais de uma pessoa do negócio (somente leitura).
 */
const PessoaDetalhes: React.FC<{ person: Person }> = ({ person }) => (
  <div className="space-y-4">
    <div className="space-y-1">
      <div className={titulo}>
        <Mail size={14} className="text-slate-400" />
        <span>E-mails</span>
      </div>
      <div className={caixa}>
        <Linha label="Principal" valor={person.email} azul />
        <Linha label="Comercial" valor={person.email_commercial} azul />
        <Linha label="Pessoal" valor={person.email_personal} azul />
      </div>
    </div>

    <div className="space-y-1">
      <div className={titulo}>
        <Phone size={14} className="text-slate-400" />
        <span>Telefones</span>
      </div>
      <div className={caixa}>
        <Linha label="Principal" valor={person.phone ? formatPhone(person.phone) : null} />
        <Linha label="WhatsApp" valor={person.phone_whatsapp ? formatPhone(person.phone_whatsapp) : null} />
        <Linha label="Comercial" valor={person.phone_commercial ? formatPhone(person.phone_commercial) : null} />
        <Linha label="Alternativo" valor={person.phone_alternative ? formatPhone(person.phone_alternative) : null} />
        <Linha label="Extra 1" valor={person.phone_extra1 ? formatPhone(person.phone_extra1) : null} />
        <Linha label="Extra 2" valor={person.phone_extra2 ? formatPhone(person.phone_extra2) : null} />
      </div>
    </div>

    <div className="space-y-1">
      <div className="text-sm font-medium text-slate-600 dark:text-slate-300">Redes Sociais</div>
      <div className={caixa}>
        <div>
          <p className={rotulo}>LinkedIn</p>
          {person.linkedin ? (
            <a href={person.linkedin} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1 text-sm text-blue-400 hover:underline">
              <Linkedin size={14} />
              Ver perfil
            </a>
          ) : (
            <p className={vazio}>Não informado</p>
          )}
        </div>
        <Linha label="Instagram" valor={person.instagram} />
        <div>
          <p className={rotulo}>Facebook</p>
          {person.facebook ? (
            <a href={person.facebook} target="_blank" rel="noopener noreferrer"
              className="text-sm text-blue-400 hover:underline">
              Ver perfil
            </a>
          ) : (
            <p className={vazio}>Não informado</p>
          )}
        </div>
      </div>
    </div>
  </div>
);

export default PessoaDetalhes;
