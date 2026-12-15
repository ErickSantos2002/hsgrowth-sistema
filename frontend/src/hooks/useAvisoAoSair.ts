import { useEffect } from "react";

const PERGUNTA = "Você tem alterações não salvas. Sair sem salvar?";

/**
 * Enquanto `sujo` for true, pergunta antes de sair da tela:
 * - ao fechar ou recarregar a aba (o navegador mostra a pergunta dele);
 * - ao clicar num link interno (menu lateral, links do próprio card).
 *
 * O app usa <BrowserRouter> (sem data router), então não há useBlocker: o clique é
 * pego na fase de captura, antes do <Link> do React Router. Botões que navegam com
 * navigate() devem chamar `podeSair(sujo)` antes. O botão Voltar do navegador não é coberto.
 */
export function useAvisoAoSair(sujo: boolean) {
  useEffect(() => {
    if (!sujo) return;
    const aoFechar = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const aoClicar = (e: MouseEvent) => {
      // Ctrl/Shift/clique do meio abrem em outra aba: esta tela continua aberta.
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const link = (e.target as HTMLElement | null)?.closest("a");
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      if (!link.href.startsWith(window.location.origin)) return;
      const destino = new URL(link.href);
      if (destino.pathname === window.location.pathname) return; // âncora ou a própria tela
      if (!window.confirm(PERGUNTA)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", aoFechar);
    document.addEventListener("click", aoClicar, true);
    return () => {
      window.removeEventListener("beforeunload", aoFechar);
      document.removeEventListener("click", aoClicar, true);
    };
  }, [sujo]);
}

/** Para botões que navegam com navigate(): true se pode sair (não há alteração ou a pessoa confirmou). */
export const podeSair = (sujo: boolean) => !sujo || window.confirm(PERGUNTA);
