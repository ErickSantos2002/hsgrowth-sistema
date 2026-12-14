import React, { useState, useEffect, useCallback } from "react";
import ReactDOM from "react-dom";
import {
  User, ExternalLink, Search, X, Plus, Phone, ChevronDown, ChevronRight,
  MoreVertical, ArrowUp, ArrowDown, Pencil, Trash2,
} from "lucide-react";
import ExpandableSection from "./ExpandableSection";
import PessoaDetalhes from "./PessoaDetalhes";
import { Card } from "../../types";
import personService, { Person, CardPessoa } from "../../services/personService";
import PersonModal from "../persons/PersonModal";
import { showError } from "../../utils/toast";
import { useConfirm } from "../../contexts/ConfirmContext";

interface ContactSectionProps {
  card: Card;
  onUpdate: () => void;
  readOnly?: boolean;
  /** Abre o discador só com os números desta pessoa (some quando não informado). */
  onLigarPara?: (personId: number) => void;
}

/**
 * Seção "Informação de Contato" — as pessoas do negócio (Pessoa 1, 2, 3…).
 * Cada linha tem o check de Responsável: é para os responsáveis que vão
 * e-mails e convites, e o Agendado exige ao menos um.
 */
const ContactSection: React.FC<ContactSectionProps> = ({ card, onUpdate, readOnly = false, onLigarPara }) => {
  const { confirm } = useConfirm();
  const [pessoas, setPessoas] = useState<CardPessoa[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandida, setExpandida] = useState<number | null>(null);
  const [menuAberto, setMenuAberto] = useState<number | null>(null);
  const [editando, setEditando] = useState<Person | null>(null);

  // Busca de pessoas (modal "Vincular")
  const [showModal, setShowModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [allPersons, setAllPersons] = useState<Person[]>([]);
  const [isLoadingPersons, setIsLoadingPersons] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setLoading(true);
      const lista = await personService.listCardPersons(card.id);
      setPessoas(lista);
      // Abre o primeiro responsável (ou a Pessoa 1) só na primeira carga
      setExpandida((atual) =>
        atual ?? (lista.find((p) => p.is_responsible) ?? lista[0])?.person_id ?? null
      );
    } catch (error) {
      console.error("Erro ao carregar pessoas do negócio:", error);
    } finally {
      setLoading(false);
    }
  }, [card.id]);

  useEffect(() => {
    carregar();
  }, [card, carregar]);

  // Busca no backend enquanto digita (debounce de 500ms)
  useEffect(() => {
    if (!searchTerm.trim() || !showModal) {
      setAllPersons([]);
      return;
    }
    const timeoutId = setTimeout(async () => {
      try {
        setIsLoadingPersons(true);
        const response = await personService.list({ page_size: 100, is_active: true, search: searchTerm.trim() });
        setAllPersons(response.persons);
      } catch (error) {
        console.error("Erro ao buscar pessoas:", error);
      } finally {
        setIsLoadingPersons(false);
      }
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [searchTerm, showModal]);

  /** Roda uma alteração na lista, mostra o erro do backend se houver e avisa o pai. */
  const aplicar = async (acao: () => Promise<CardPessoa[]>) => {
    try {
      setPessoas(await acao());
      onUpdate();
    } catch (error: any) {
      showError(error.response?.data?.detail || "Erro ao atualizar as pessoas do negócio");
    }
  };

  const handleLinkPerson = async (personId: number) => {
    setShowModal(false);
    setSearchTerm("");
    await aplicar(() => personService.addCardPerson(card.id, personId));
  };

  const handlePersonCreated = async (createdPerson?: Person) => {
    setShowCreateModal(false);
    if (!createdPerson) {
      showError("Pessoa criada, mas não foi possível vinculá-la automaticamente. Vincule manualmente.");
      return;
    }
    await aplicar(() => personService.addCardPerson(card.id, createdPerson.id));
  };

  const handleDesvincular = async (p: CardPessoa) => {
    setMenuAberto(null);
    const confirmed = await confirm({
      title: "Desvincular pessoa",
      message: `Deseja desvincular ${p.person.name} deste negócio? A pessoa continua no cadastro.`,
      confirmText: "Desvincular",
      isDanger: false,
    });
    if (!confirmed) return;
    await aplicar(() => personService.removeCardPerson(card.id, p.person_id));
  };

  const handlePersonEdited = async () => {
    setEditando(null);
    await carregar();
    onUpdate();
  };

  const botoesAdicionar = !readOnly && (
    <div className="grid grid-cols-2 gap-2">
      <button
        onClick={() => { setShowModal(true); setSearchTerm(""); setAllPersons([]); }}
        className="flex items-center justify-center gap-2 rounded-lg border border-blue-500/50 bg-blue-500/20 px-4 py-2 text-sm font-medium text-slate-900 dark:text-blue-400 transition-colors hover:bg-blue-500/30"
      >
        <ExternalLink size={16} />
        Vincular
      </button>
      <button
        onClick={() => setShowCreateModal(true)}
        className="flex items-center justify-center gap-2 rounded-lg border border-green-500/50 bg-green-500/20 px-4 py-2 text-sm font-medium text-slate-900 dark:text-green-400 transition-colors hover:bg-green-500/30"
      >
        <Plus size={16} />
        Cadastrar
      </button>
    </div>
  );

  const itemMenu =
    "flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-md border border-gray-200 dark:border-slate-700 px-2 py-1 text-xs text-slate-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <>
      <ExpandableSection
        title={pessoas.length > 0 ? `Informação de Contato (${pessoas.length})` : "Informação de Contato"}
        defaultExpanded={false}
        icon={<User size={18} />}
      >
        <div className="space-y-3">
          {botoesAdicionar}

          {loading && pessoas.length === 0 ? (
            <p className="py-2 text-center text-sm text-slate-400">Carregando...</p>
          ) : pessoas.length === 0 ? (
            <p className="py-2 text-center text-sm text-slate-400">Nenhuma pessoa vinculada a este negócio</p>
          ) : (
            pessoas.map((p, indice) => {
              const aberta = expandida === p.person_id;
              return (
                <div
                  key={p.person_id}
                  className="rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50/30 dark:bg-slate-900/30"
                >
                  <div className="flex items-center gap-2 px-3 py-2">
                    <button
                      onClick={() => setExpandida(aberta ? null : p.person_id)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      {aberta ? <ChevronDown size={16} className="flex-shrink-0 text-slate-400" />
                        : <ChevronRight size={16} className="flex-shrink-0 text-slate-400" />}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                          <span className="text-slate-400">Pessoa {p.position} · </span>
                          {p.person.name}
                        </p>
                        {p.person.position && (
                          <p className="truncate text-xs text-slate-400">{p.person.position}</p>
                        )}
                      </div>
                    </button>

                    <label
                      className="flex flex-shrink-0 cursor-pointer items-center gap-1 text-xs text-slate-600 dark:text-slate-300"
                      title="Responsável pelo processo na empresa: recebe e-mails e convites"
                    >
                      <input
                        type="checkbox"
                        checked={p.is_responsible}
                        disabled={readOnly}
                        onChange={() =>
                          aplicar(() => personService.updateCardPerson(card.id, p.person_id, { is_responsible: !p.is_responsible }))
                        }
                        className="h-4 w-4 accent-blue-500"
                      />
                      Responsável
                    </label>

                    {onLigarPara && (
                      <button
                        onClick={() => onLigarPara(p.person_id)}
                        title={`Ligar para ${p.person.name}`}
                        className="flex-shrink-0 rounded p-1 text-emerald-500 hover:bg-emerald-500/10"
                      >
                        <Phone size={16} />
                      </button>
                    )}

                    <button
                      onClick={() => setMenuAberto(menuAberto === p.person_id ? null : p.person_id)}
                      className={`flex-shrink-0 rounded p-1 text-slate-400 hover:bg-gray-200 dark:hover:bg-slate-700 ${menuAberto === p.person_id ? "bg-gray-200 dark:bg-slate-700" : ""}`}
                      title="Mais ações"
                    >
                      <MoreVertical size={16} />
                    </button>
                  </div>

                  {/* Ações da pessoa: faixa dentro da própria linha (um menu flutuante
                      seria cortado pela borda da seção) */}
                  {menuAberto === p.person_id && (
                    <div className="flex flex-wrap gap-2 border-t border-gray-200 dark:border-slate-700 px-3 py-2">
                      {!readOnly && (
                        <>
                          <button className={itemMenu} disabled={indice === 0}
                            onClick={() => { setMenuAberto(null); aplicar(() => personService.updateCardPerson(card.id, p.person_id, { mover: "subir" })); }}>
                            <ArrowUp size={14} /> Subir
                          </button>
                          <button className={itemMenu} disabled={indice === pessoas.length - 1}
                            onClick={() => { setMenuAberto(null); aplicar(() => personService.updateCardPerson(card.id, p.person_id, { mover: "descer" })); }}>
                            <ArrowDown size={14} /> Descer
                          </button>
                        </>
                      )}
                      <button className={itemMenu} onClick={() => { setMenuAberto(null); setEditando(p.person); }}>
                        <Pencil size={14} /> Editar pessoa
                      </button>
                      {!readOnly && (
                        <button className={`${itemMenu} text-red-500 dark:text-red-400`} onClick={() => handleDesvincular(p)}>
                          <Trash2 size={14} /> Desvincular
                        </button>
                      )}
                    </div>
                  )}

                  {aberta && (
                    <div className="border-t border-gray-200 dark:border-slate-700 px-3 py-3">
                      <PessoaDetalhes person={p.person} />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </ExpandableSection>

      {/* Modal de busca para vincular (renderizado no body via Portal) */}
      {showModal && ReactDOM.createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => { setShowModal(false); setSearchTerm(""); }}
        >
          <div
            className="flex max-h-[600px] w-full max-w-lg flex-col rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-100 dark:bg-slate-800 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-slate-700 p-4">
              <h3 className="font-semibold text-slate-900 dark:text-white">Vincular Pessoa</h3>
              <button
                onClick={() => { setShowModal(false); setSearchTerm(""); }}
                className="text-slate-400 transition-colors hover:text-slate-900 dark:hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="border-b border-gray-200 dark:border-slate-700 p-4">
              <div className="relative">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por nome, email, telefone ou cargo..."
                  className="w-full rounded-lg border border-gray-200 dark:border-slate-700 bg-white/50 dark:bg-slate-900/50 py-3 pl-10 pr-10 text-slate-900 dark:text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                  autoFocus
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  >
                    <X size={18} />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {isLoadingPersons ? (
                <div className="p-8 text-center text-sm text-slate-400">Buscando pessoas...</div>
              ) : !searchTerm.trim() ? (
                <div className="p-8 text-center text-sm text-slate-400">Digite o nome, email, telefone ou cargo para buscar</div>
              ) : allPersons.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-400">Nenhuma pessoa encontrada com esse critério</div>
              ) : (
                <div className="space-y-2">
                  {allPersons.map((p) => {
                    const jaEsta = pessoas.some((cp) => cp.person_id === p.id);
                    return (
                      <button
                        key={p.id}
                        onClick={() => handleLinkPerson(p.id)}
                        disabled={jaEsta}
                        className="w-full rounded-lg border border-gray-200 dark:border-slate-700 bg-white/50 dark:bg-slate-900/50 p-3 text-left transition-colors hover:bg-gray-200/50 dark:hover:bg-slate-700/50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <p className="font-medium text-slate-900 dark:text-white">
                          {p.name}
                          {jaEsta && <span className="ml-2 text-xs font-normal text-slate-400">(já está no negócio)</span>}
                        </p>
                        {p.position && <p className="mt-1 text-xs text-slate-400">{p.position}</p>}
                        {(p.email_commercial || p.email) && (
                          <p className="mt-1 text-xs text-blue-400">{p.email_commercial || p.email}</p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {showCreateModal && (
        <PersonModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSave={handlePersonCreated}
          person={null}
        />
      )}

      {editando && (
        <PersonModal
          isOpen={true}
          onClose={() => setEditando(null)}
          onSave={handlePersonEdited}
          person={editando}
        />
      )}
    </>
  );
};

export default ContactSection;
