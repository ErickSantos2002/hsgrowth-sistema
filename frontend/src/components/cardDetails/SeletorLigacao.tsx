import React from "react";
import ReactDOM from "react-dom";
import { Phone } from "lucide-react";
import { Person } from "../../services/personService";
import { GrupoLigacao } from "../../utils/ligacao";

interface SeletorLigacaoProps {
  grupos: GrupoLigacao[];
  ocupado?: boolean;
  onEscolher: (pessoa: Person, numero: string) => void;
  onFechar: () => void;
}

/**
 * Modal "Para quem ligar?": pessoas do negócio em blocos (responsáveis
 * primeiro), cada uma com seus números. Clicou no número, liga.
 */
const SeletorLigacao: React.FC<SeletorLigacaoProps> = ({ grupos, ocupado = false, onEscolher, onFechar }) =>
  ReactDOM.createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onFechar}
    >
      <div
        className="flex max-h-[80vh] w-full max-w-sm flex-col rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-100 dark:bg-slate-800 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-gray-200 dark:border-slate-700 p-4">
          <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white">
            <Phone size={20} className="text-blue-400" />
            Para quem ligar?
          </h3>
        </div>

        <div className="space-y-4 overflow-y-auto p-4">
          {grupos.map((g) => (
            <div key={g.pessoa.id} className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{g.pessoa.name}</p>
                {g.pessoa.position && <span className="text-xs text-slate-400">· {g.pessoa.position}</span>}
                {g.responsavel && (
                  <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-400">
                    Responsável
                  </span>
                )}
              </div>
              {g.numeros.map(({ label, number }) => (
                <button
                  key={label}
                  onClick={() => onEscolher(g.pessoa, number)}
                  disabled={ocupado}
                  className="flex w-full items-center gap-3 rounded-lg border border-blue-400/30 bg-blue-500/10 px-4 py-3 text-left transition-colors hover:border-blue-400/60 hover:bg-blue-500/20 disabled:opacity-50"
                >
                  <Phone size={16} className="flex-shrink-0 text-blue-400" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-400">{label}</p>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{number}</p>
                  </div>
                </button>
              ))}
            </div>
          ))}
        </div>

        <div className="border-t border-gray-200 dark:border-slate-700 p-4">
          <button
            onClick={onFechar}
            disabled={ocupado}
            className="w-full rounded bg-gray-200 dark:bg-slate-700 px-4 py-2 text-sm font-medium text-slate-900 dark:text-white transition-colors hover:bg-gray-300 dark:hover:bg-slate-600 disabled:opacity-50"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>,
    document.body
  );

export default SeletorLigacao;
