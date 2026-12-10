import personService, { Person } from "../services/personService";

export interface NumeroLigacao {
  label: string;
  number: string;
}

/** Uma pessoa do negócio com os números dela, para o discador. */
export interface GrupoLigacao {
  pessoa: Person;
  responsavel: boolean;
  numeros: NumeroLigacao[];
}

/** Os 6 telefones da pessoa que estão preenchidos, com rótulo. */
export function numerosDaPessoa(p: Person): NumeroLigacao[] {
  return [
    p.phone && { label: "Principal", number: p.phone },
    p.phone_whatsapp && { label: "WhatsApp", number: p.phone_whatsapp },
    p.phone_commercial && { label: "Comercial", number: p.phone_commercial },
    p.phone_alternative && { label: "Alternativo", number: p.phone_alternative },
    p.phone_extra1 && { label: "Extra 1", number: p.phone_extra1 },
    p.phone_extra2 && { label: "Extra 2", number: p.phone_extra2 },
  ].filter(Boolean) as NumeroLigacao[];
}

/**
 * Pessoas do negócio que têm telefone, responsáveis primeiro (na ordem da lista).
 * Com `apenasPersonId`, só aquela pessoa (📞 da linha em "Informação de contato").
 */
export async function gruposDeLigacao(cardId: number, apenasPersonId?: number): Promise<GrupoLigacao[]> {
  const pessoas = await personService.listCardPersons(cardId);
  return pessoas
    .filter((p) => apenasPersonId === undefined || p.person_id === apenasPersonId)
    .sort((a, b) => Number(b.is_responsible) - Number(a.is_responsible) || a.position - b.position)
    .map((p) => ({ pessoa: p.person, responsavel: p.is_responsible, numeros: numerosDaPessoa(p.person) }))
    .filter((g) => g.numeros.length > 0);
}

/** Se o conjunto inteiro tem um número só, devolve ele (liga direto, sem modal). */
export function numeroUnico(grupos: GrupoLigacao[]): { pessoa: Person; numero: NumeroLigacao } | null {
  const total = grupos.reduce((soma, g) => soma + g.numeros.length, 0);
  return total === 1 ? { pessoa: grupos[0].pessoa, numero: grupos[0].numeros[0] } : null;
}
