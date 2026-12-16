import { useCallback, useEffect, useRef } from "react";

/** Native <dialog> as a modal: focus trap, Escape, and backdrop click for free. */
export function useDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const handleClose = () => onClose();
    const handleClick = (e: MouseEvent) => {
      if (e.target === d) onClose();
    };
    d.addEventListener("close", handleClose);
    d.addEventListener("click", handleClick);
    return () => {
      d.removeEventListener("close", handleClose);
      d.removeEventListener("click", handleClick);
    };
  }, [onClose]);

  const close = useCallback(() => ref.current?.close(), []);
  return { ref, close };
}
