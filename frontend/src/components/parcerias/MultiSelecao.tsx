import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { useListaFlutuante } from "../../hooks/useListaFlutuante";

interface Props {
  valores: string[];
  opcoes: { value: string; label: string }[];
  onChange: (valores: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
}

/** Dropdown com caixinhas: escolhe várias opções (Região, Setores em que atua). */
export default function MultiSelecao({ valores, opcoes, onChange, placeholder = "Escolha", disabled }: Props) {
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const abertoDeVerdade = aberto && !disabled;
  // Lista solta na página: não é cortada pela borda do modal nem do painel do card.
  const estilo = useListaFlutuante(abertoDeVerdade, caixa);

  useEffect(() => {
    const fora = (e: MouseEvent) => {
      const alvo = e.target as Node;
      if (caixa.current && !caixa.current.contains(alvo) && !lista.current?.contains(alvo)) setAberto(false);
    };
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, []);

  const alternar = (v: string) =>
    onChange(valores.includes(v) ? valores.filter((x) => x !== v) : [...valores, v]);
  const rotulo = valores.length === 0 ? placeholder
    : valores.length <= 3 ? valores.join(", ") : `${valores.length} selecionados`;

  return (
    <div ref={caixa} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setAberto(!aberto)}
        title={valores.length > 3 ? valores.join(", ") : undefined}
        className={`flex w-full items-center justify-between gap-3 rounded-lg border border-gray-300 px-4 py-3 text-left text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-600 dark:text-white ${
          disabled
            ? "cursor-not-allowed bg-gray-100/50 opacity-60 dark:bg-slate-800/50"
            : "bg-white hover:bg-gray-50 dark:bg-slate-800 dark:hover:bg-slate-700"
        }`}
      >
        <span className={`truncate ${valores.length ? "" : "text-slate-500 dark:text-slate-400"}`}>{rotulo}</span>
        <ChevronDown size={16} className={`shrink-0 text-slate-400 transition-transform ${aberto ? "rotate-180" : ""}`} />
      </button>
      {abertoDeVerdade && createPortal(
        <div ref={lista} style={estilo}
          className="z-[3100] overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          {/* Sempre no lugar (apagado sem seleção): a lista não "pula" ao marcar a primeira opção. */}
          <button type="button" onClick={() => onChange([])} disabled={valores.length === 0}
            className="w-full px-4 py-1.5 text-left text-xs text-slate-500 enabled:hover:bg-gray-100 disabled:cursor-default disabled:opacity-40 dark:enabled:hover:bg-slate-800">
            Limpar{valores.length > 0 ? ` (${valores.length})` : ""}
          </button>
          {opcoes.map((o) => (
            <button key={o.value} type="button" onClick={() => alternar(o.value)}
              className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-slate-900 hover:bg-gray-100 dark:text-white dark:hover:bg-slate-800">
              <span className={`flex h-4 w-4 flex-shrink-0 items-center justify-center rounded border ${valores.includes(o.value) ? "border-emerald-500 bg-emerald-500 text-white" : "border-gray-300 dark:border-slate-600"}`}>
                {valores.includes(o.value) && <Check size={12} />}
              </span>
              {o.label}
            </button>
          ))}
        </div>,
        document.body,
      )}
    </div>
  );
}
