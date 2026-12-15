import { useEffect, useState } from "react";
import { BaseModal, Button, FormField, SelectMenu, Textarea } from "../common";

interface Props {
  isOpen: boolean;
  motivos: string[];
  onClose: () => void;
  onConfirmar: (motivo: string, detalhe: string) => Promise<void>;
}

/** Marcar o parceiro como Perdido (só a gestão): motivo obrigatório, detalhe opcional. */
export default function PerderParceiroModal({ isOpen, motivos, onClose, onConfirmar }: Props) {
  const [motivo, setMotivo] = useState("");
  const [detalhe, setDetalhe] = useState("");
  const [salvando, setSalvando] = useState(false);

  // Cada abertura começa limpa.
  useEffect(() => {
    if (isOpen) {
      setMotivo("");
      setDetalhe("");
    }
  }, [isOpen]);

  const confirmar = async () => {
    setSalvando(true);
    try {
      await onConfirmar(motivo, detalhe.trim());
    } finally {
      setSalvando(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Marcar parceiro como Perdido"
      subtitle="O parceiro sai do funil e não registra oportunidade. Dá para reabrir depois."
      size="md"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button variant="danger" onClick={confirmar} loading={salvando} disabled={!motivo}>Marcar como Perdido</Button>
        </div>
      }
    >
      <div className="space-y-3">
        <FormField label="Motivo" required>
          <SelectMenu
            flutuante
            value={motivo}
            placeholder="Escolha o motivo"
            options={motivos.map((m) => ({ value: m, label: m }))}
            onChange={setMotivo}
          />
        </FormField>
        <FormField label="Detalhe" hint="Opcional.">
          <Textarea value={detalhe} rows={3} maxLength={2000} onChange={(e) => setDetalhe(e.target.value)} />
        </FormField>
      </div>
    </BaseModal>
  );
}
