"use client";

import React, { useEffect, useRef } from "react";

interface LoginHelpDialogProps {
  open: boolean;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
}

export function LoginHelpDialog({ open, onClose, triggerRef }: LoginHelpDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (typeof dialog.showModal === "function") {
        try {
          if (!dialog.open) {
            dialog.showModal();
          }
        } catch {
          dialog.setAttribute("open", "");
        }
      } else {
        dialog.setAttribute("open", "");
      }
      closeButtonRef.current?.focus();
    } else {
      if (dialog.open) {
        if (typeof dialog.close === "function") {
          try {
            dialog.close();
          } catch {
            dialog.removeAttribute("open");
          }
        } else {
          dialog.removeAttribute("open");
        }
      }
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (e: Event) => {
      e.preventDefault();
      onClose();
      triggerRef?.current?.focus();
    };

    dialog.addEventListener("cancel", handleCancel);
    return () => dialog.removeEventListener("cancel", handleCancel);
  }, [onClose, triggerRef]);

  const handleClose = () => {
    onClose();
    triggerRef?.current?.focus();
  };

  return (
    <dialog
      ref={dialogRef}
      id="help-dialog"
      aria-labelledby="help-title"
      className="w-[min(380px,calc(100%-32px))] rounded-[15px] border border-[var(--line)] bg-[var(--surface)] p-6 text-[var(--ink)] shadow-[var(--shadow)] backdrop:bg-[#071a34]/65 fixed inset-0 m-auto"
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          handleClose();
        }
      }}
    >
      <h2 id="help-title" className="text-lg font-bold tracking-tight text-[var(--ink)]">
        Hỗ trợ đăng nhập
      </h2>
      <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
        Liên hệ quản trị viên IT nội bộ để được hỗ trợ tài khoản hoặc cấp lại mật khẩu.
      </p>
      <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
        Kênh hỗ trợ chính thức qua IT Helpdesk VietABank.
      </p>
      <div className="mt-5 flex justify-end">
        <button
          ref={closeButtonRef}
          id="close-help"
          type="button"
          onClick={handleClose}
          className="min-h-10 rounded-lg bg-[var(--blue)] px-4 py-2 text-xs font-semibold text-[var(--on-blue)] transition hover:bg-[var(--blue-hover)] focus-visible:outline-2 focus-visible:outline-[var(--focus)]"
        >
          Đã hiểu
        </button>
      </div>
    </dialog>
  );
}
