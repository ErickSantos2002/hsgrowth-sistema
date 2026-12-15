/**
 * Person Service - Serviço para gerenciamento de pessoas/contatos
 * Responsável por todas as operações relacionadas a pessoas
 */
import api from "./api";

export interface Person {
  id: number;
  name: string;
  first_name?: string;
  last_name?: string;

  // Emails
  email?: string;
  email_commercial?: string;
  email_personal?: string;
  email_alternative?: string;

  // Telefones
  phone?: string;
  phone_commercial?: string;
  phone_whatsapp?: string;
  phone_alternative?: string;
  phone_extra1?: string;
  phone_extra2?: string;

  // Profissional
  position?: string;
  area?: string; // Campo do blueprint da consultora

  // Redes sociais
  linkedin?: string;
  instagram?: string;
  facebook?: string;

  // Relacionamentos
  organization_id?: number;
  owner_id?: number;

  // Controle
  is_active: boolean;
  pipedrive_id?: number;

  created_at: string;
  updated_at: string;
}

export interface PersonListResponse {
  persons: Person[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CreatePersonRequest {
  name: string;
  first_name?: string | null;
  last_name?: string | null;

  // Emails
  email?: string | null;
  email_commercial?: string | null;
  email_personal?: string | null;
  email_alternative?: string | null;

  // Telefones
  phone?: string | null;
  phone_commercial?: string | null;
  phone_whatsapp?: string | null;
  phone_alternative?: string | null;
  phone_extra1?: string | null;
  phone_extra2?: string | null;

  // Profissional
  position?: string | null;
  area?: string | null; // Campo do blueprint da consultora
  organization_id?: number | null;
  owner_id?: number | null;

  // Redes sociais
  linkedin?: string | null;
  instagram?: string | null;
  facebook?: string | null;

  // Controle
  is_active?: boolean;
  pipedrive_id?: number | null;
}

export interface UpdatePersonRequest {
  name?: string;
  first_name?: string | null;
  last_name?: string | null;

  // Emails
  email?: string | null;
  email_commercial?: string | null;
  email_personal?: string | null;
  email_alternative?: string | null;

  // Telefones
  phone?: string | null;
  phone_commercial?: string | null;
  phone_whatsapp?: string | null;
  phone_alternative?: string | null;
  phone_extra1?: string | null;
  phone_extra2?: string | null;

  // Profissional
  position?: string | null;
  area?: string | null; // Campo do blueprint da consultora
  organization_id?: number | null;
  owner_id?: number | null;

  // Redes sociais
  linkedin?: string | null;
  instagram?: string | null;
  facebook?: string | null;

  // Controle
  is_active?: boolean;
  pipedrive_id?: number | null;
}

/**
 * Lista todas as pessoas com filtros e paginação
 */
const list = async (params?: {
  page?: number;
  page_size?: number;
  search?: string;
  is_active?: boolean;
  organization_id?: number;
  owner_id?: number;
}): Promise<PersonListResponse> => {
  const response = await api.get("/api/v1/persons", { params });
  return response.data;
};

/**
 * Busca uma pessoa por ID
 */
const getById = async (id: number): Promise<Person> => {
  const response = await api.get(`/api/v1/persons/${id}`);
  return response.data;
};

/**
 * Busca todas as pessoas de uma organização
 */
const getByOrganization = async (organizationId: number): Promise<Person[]> => {
  const response = await api.get(`/api/v1/persons/organization/${organizationId}`);
  return response.data;
};

/**
 * Cria uma nova pessoa
 */
const create = async (data: CreatePersonRequest): Promise<Person> => {
  const response = await api.post("/api/v1/persons", data);
  return response.data;
};

/**
 * Atualiza uma pessoa existente
 */
const update = async (id: number, data: UpdatePersonRequest): Promise<Person> => {
  const response = await api.put(`/api/v1/persons/${id}`, data);
  return response.data;
};

/**
 * Deleta uma pessoa
 */
const remove = async (id: number): Promise<void> => {
  await api.delete(`/api/v1/persons/${id}`);
};

/**
 * Altera o status ativo/inativo de uma pessoa
 */
const setActiveStatus = async (id: number, isActive: boolean): Promise<Person> => {
  const response = await api.patch(`/api/v1/persons/${id}/status`, null, {
    params: { is_active: isActive },
  });
  return response.data;
};

/**
 * Vincula uma pessoa a um card
 */
const linkToCard = async (cardId: number, personId: number): Promise<void> => {
  await api.post(`/api/v1/cards/${cardId}/person`, null, {
    params: { person_id: personId },
  });
};

/**
 * Desvincula uma pessoa de um card
 */
const unlinkFromCard = async (cardId: number): Promise<void> => {
  await api.delete(`/api/v1/cards/${cardId}/person`);
};

/**
 * Pessoa do negócio (Pessoa 1, 2, 3…) com o check de Responsável.
 * `is_destinatario`: recebe e-mails/convites (responsáveis, ou a Pessoa 1 se ninguém estiver marcado).
 */
export interface CardPessoa {
  id: number;
  person_id: number;
  position: number;
  is_responsible: boolean;
  is_destinatario: boolean;
  person: Person;
}

const listCardPersons = async (cardId: number): Promise<CardPessoa[]> => {
  const response = await api.get(`/api/v1/cards/${cardId}/persons`);
  return response.data;
};

const addCardPerson = async (cardId: number, personId: number): Promise<CardPessoa[]> => {
  const response = await api.post(`/api/v1/cards/${cardId}/persons`, { person_id: personId });
  return response.data;
};

const updateCardPerson = async (
  cardId: number,
  personId: number,
  data: { is_responsible?: boolean; mover?: "subir" | "descer" }
): Promise<CardPessoa[]> => {
  const response = await api.patch(`/api/v1/cards/${cardId}/persons/${personId}`, data);
  return response.data;
};

const removeCardPerson = async (cardId: number, personId: number): Promise<CardPessoa[]> => {
  const response = await api.delete(`/api/v1/cards/${cardId}/persons/${personId}`);
  return response.data;
};

/** Primeiro e-mail preenchido entre principal, comercial, pessoal e alternativo. */
export const emailPrincipal = (p: Person): string | null =>
  [p.email, p.email_commercial, p.email_personal, p.email_alternative]
    .map((e) => (e || "").trim())
    .find((e) => e.length > 0) || null;

const personService = {
  list,
  getById,
  getByOrganization,
  create,
  update,
  delete: remove,
  setActiveStatus,
  linkToCard,
  unlinkFromCard,
  listCardPersons,
  addCardPerson,
  updateCardPerson,
  removeCardPerson,
};

export default personService;
