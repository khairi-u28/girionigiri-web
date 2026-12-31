"use client";

import { useEffect } from "react";

interface UndoToastProps {
  text: string;
  onUndo?: () => void;
  onClose: () => void;
}

/** Give it a new `key` for every message, so that the five seconds start again. */
export function UndoToast({ text, onUndo, onClose }: UndoToastProps) {
  useEffect(() => {
    const id = setTimeout(onClose, 5000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one timer per message
  }, []);

  return (
    <div className="toast on-dark" role="status">
      <span>{text}</span>
      {onUndo && (
        <button type="button" onClick={onUndo}>
          Urungkan
        </button>
      )}
    </div>
  );
}
