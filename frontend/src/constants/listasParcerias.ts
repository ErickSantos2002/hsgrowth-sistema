/**
 * Listas fechadas de Parcerias (feedback da Klose, 09/12/2026).
 * Espelho de backend/app/services/parcerias/listas.py — mudar os dois juntos.
 */
export const UFS: { sigla: string; nome: string }[] = [
  { sigla: "AC", nome: "Acre" }, { sigla: "AL", nome: "Alagoas" }, { sigla: "AM", nome: "Amazonas" },
  { sigla: "AP", nome: "Amapá" }, { sigla: "BA", nome: "Bahia" }, { sigla: "CE", nome: "Ceará" },
  { sigla: "DF", nome: "Distrito Federal" }, { sigla: "ES", nome: "Espírito Santo" }, { sigla: "GO", nome: "Goiás" },
  { sigla: "MA", nome: "Maranhão" }, { sigla: "MG", nome: "Minas Gerais" }, { sigla: "MS", nome: "Mato Grosso do Sul" },
  { sigla: "MT", nome: "Mato Grosso" }, { sigla: "PA", nome: "Pará" }, { sigla: "PB", nome: "Paraíba" },
  { sigla: "PE", nome: "Pernambuco" }, { sigla: "PI", nome: "Piauí" }, { sigla: "PR", nome: "Paraná" },
  { sigla: "RJ", nome: "Rio de Janeiro" }, { sigla: "RN", nome: "Rio Grande do Norte" }, { sigla: "RO", nome: "Rondônia" },
  { sigla: "RR", nome: "Roraima" }, { sigla: "RS", nome: "Rio Grande do Sul" }, { sigla: "SC", nome: "Santa Catarina" },
  { sigla: "SE", nome: "Sergipe" }, { sigla: "SP", nome: "São Paulo" }, { sigla: "TO", nome: "Tocantins" },
];

export const SEGMENTOS_POR_SETOR: Record<string, string[]> = {
  "Indústria (manufatura em geral)": ["Metalmecânica", "Plásticos e borracha", "Têxtil e confecção", "Móveis e madeira", "Eletroeletrônicos", "Máquinas e equipamentos", "Outro"],
  "Indústrias de Transformação": ["Cerâmica e vidro", "Cimento e concreto", "Embalagens", "Higiene e limpeza", "Farmacêutica", "Outro"],
  "Alimentos e Bebidas": ["Laticínios", "Bebidas", "Panificação e massas", "Conservas", "Rações", "Outro"],
  "Frigoríficos": ["Bovinos", "Aves", "Suínos", "Pescados", "Outro"],
  "Agroindústria / Agronegócio": ["Produção de grãos", "Hortifrúti", "Pecuária", "Florestal", "Insumos agrícolas", "Outro"],
  "Processadoras de Grãos": ["Esmagamento de soja", "Moinho de trigo", "Arroz e feijão", "Milho e derivados", "Armazéns e silos", "Outro"],
  "Usinas de Açúcar / Etanol": ["Açúcar", "Etanol", "Bioenergia / cogeração", "Outro"],
  "Componentes Automotivos": ["Autopeças", "Montadora", "Pneus", "Implementos rodoviários", "Outro"],
  "Logística e Transporte": ["Transporte de cargas", "Produtos perigosos / combustíveis", "Transporte de passageiros / fretamento", "Armazenagem / CD", "Operador logístico", "Outro"],
  "Construção Civil": ["Obras residenciais", "Infraestrutura / obras pesadas", "Incorporação", "Pavimentação", "Outro"],
  "Mineração": ["Minério de ferro", "Agregados (brita e areia)", "Calcário", "Metais preciosos", "Carvão", "Outro"],
  "Óleo e Gás / Energia": ["Distribuição de combustíveis", "Postos de combustível", "Geração de energia", "Transmissão e distribuição elétrica", "Petróleo e gás", "Outro"],
  "Química / Petroquímica": ["Fertilizantes", "Tintas e vernizes", "Defensivos agrícolas", "Gases industriais", "Outro"],
  "Papel e Celulose": ["Celulose", "Papel", "Embalagens de papelão", "Outro"],
  "Metalurgia / Siderurgia": ["Siderurgia", "Fundição", "Laminação", "Galvanização", "Outro"],
  "Portos e Terminais": ["Porto público", "Terminal privado", "Granéis", "Contêineres", "Outro"],
  "Saneamento / Utilidades Públicas": ["Água e esgoto", "Coleta de resíduos", "Gás canalizado", "Outro"],
  "Serviços Industriais / Facilities": ["Limpeza e conservação", "Segurança patrimonial", "Manutenção industrial", "Terceirização de mão de obra", "Outro"],
  "Cooperativas / Associações Produtivas": ["Cooperativa agrícola", "Cooperativa de transporte", "Associação industrial", "Outro"],
  "Outros": ["Outro"],
};

export const TIPOS_DE_PARCEIRO = [
  "Revenda de controle de acesso/catracas", "Integrador", "Consultoria de SST",
  "Distribuidor de EPI", "Representante comercial", "Outro",
];
export const ORIGENS_DO_PARCEIRO = ["Indicação de hunter", "Prospecção H&S", "Evento", "Site", "LinkedIn", "Outro"];

export const SEP_UFS = ",";
export const SEP_SETORES = " | ";

/** "PR,SC" → ["PR","SC"]. */
export const separar = (valor: string | null | undefined, sep: string) =>
  (valor ?? "").split(sep.trim()).map((v) => v.trim()).filter(Boolean);

/**
 * Opções de um SelectMenu a partir de uma lista; um valor antigo fora da lista
 * aparece como "(antigo)" até alguém trocar.
 */
export const opcoesComAntigo = (lista: string[], atual?: string | null) => [
  ...(atual && !lista.includes(atual) ? [{ value: atual, label: `${atual} (antigo)` }] : []),
  ...lista.map((v) => ({ value: v, label: v })),
];

export const opcoesDeUf = (atual?: string | null) => [
  ...(atual && !UFS.some((u) => u.sigla === atual) ? [{ value: atual, label: `${atual} (antigo)` }] : []),
  ...UFS.map((u) => ({ value: u.sigla, label: `${u.sigla} — ${u.nome}` })),
];
