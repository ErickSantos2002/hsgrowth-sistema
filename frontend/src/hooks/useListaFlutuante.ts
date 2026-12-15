import { useLayoutEffect, useState } from "react";
import type { CSSProperties, RefObject } from "react";

const ALTURA_MAXIMA = 240; // a mesma do max-h-60 das listas
const FOLGA = 4;
const MARGEM_DA_TELA = 8;

// Antes da primeira medida a lista já nasce fixa (fora do fluxo) e invisível. Sem isso ela
// entra no fim da página por um instante, cria uma barra de rolagem e desloca o modal bem
// na hora em que o botão é medido — a lista ficava uns pixels torta.
const AINDA_SEM_POSICAO: CSSProperties = { position: "fixed", top: 0, left: 0, visibility: "hidden" };

/**
 * Posição de uma lista de opções aberta "solta" na página (portal + position: fixed).
 *
 * Dentro de um modal ou de uma caixa com rolagem, a lista `absolute` é cortada na borda.
 * Solta na página ela fica por cima de tudo; abre para cima quando falta espaço embaixo
 * e acompanha o botão se a tela rolar.
 */
export function useListaFlutuante(
  aberta: boolean,
  ancora: RefObject<HTMLElement | null>,
): CSSProperties {
  const [estilo, setEstilo] = useState<CSSProperties>(AINDA_SEM_POSICAO);

  useLayoutEffect(() => {
    if (!aberta) return;

    const posicionar = () => {
      const caixa = ancora.current?.getBoundingClientRect();
      if (!caixa) return;
      const espacoAbaixo = window.innerHeight - caixa.bottom - FOLGA - MARGEM_DA_TELA;
      const espacoAcima = caixa.top - FOLGA - MARGEM_DA_TELA;
      const paraCima = espacoAbaixo < ALTURA_MAXIMA && espacoAcima > espacoAbaixo;
      const espaco = paraCima ? espacoAcima : espacoAbaixo;

      setEstilo({
        position: "fixed",
        left: caixa.left,
        width: caixa.width,
        maxHeight: Math.max(Math.min(ALTURA_MAXIMA, espaco), 120),
        ...(paraCima
          ? { bottom: window.innerHeight - caixa.top + FOLGA }
          : { top: caixa.bottom + FOLGA }),
      });
    };

    posicionar();
    // true = fase de captura: pega a rolagem de qualquer caixa (modal, painel do card).
    window.addEventListener("scroll", posicionar, true);
    window.addEventListener("resize", posicionar);
    return () => {
      window.removeEventListener("scroll", posicionar, true);
      window.removeEventListener("resize", posicionar);
    };
  }, [aberta, ancora]);

  return estilo;
}
