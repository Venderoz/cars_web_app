import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel?: string;
  isPending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

// Okno potwierdzenia zamiast window.confirm. Natywny <dialog> z showModal()
// blokuje resztę strony, przenosi fokus do okna i zamyka się klawiszem Esc.
export default function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel = 'Usuń',
  isPending = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (open && !dialog.open) {
      dialog.showModal();
    }

    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Kliknięcie w tło (poza zawartością okna) anuluje.
  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current && !isPending) {
      onCancel();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby="confirm-dialog-title"
      onClick={handleClick}
      onCancel={(event) => {
        // Esc: zamknięcie obsługuje stan rodzica, nie przeglądarka.
        event.preventDefault();

        if (!isPending) {
          onCancel();
        }
      }}
    >
      <div className="confirm-dialog-body">
        <h2 id="confirm-dialog-title" className="h5">{title}</h2>

        <div className="confirm-dialog-message">{children}</div>

        <div className="d-flex justify-content-end gap-2 mt-4">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={isPending}
            onClick={onCancel}
          >
            Anuluj
          </button>

          <button
            type="button"
            className="btn btn-danger"
            disabled={isPending}
            onClick={onConfirm}
          >
            {isPending ? 'Usuwanie...' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
