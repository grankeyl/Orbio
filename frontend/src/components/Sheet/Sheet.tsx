import { FC, ReactNode, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

import Styles from "./Sheet.module.scss";

interface SheetProps {
  isOpen: boolean;
  title?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

// Нижняя шторка поверх всего экрана (перенесено из MemGift: iOS-шторка, плавный выезд, ручка, затемнение).
// Рендерится в body, поэтому не обрезается и не «прыгает» за карточками.
const Sheet: FC<SheetProps> = ({ isOpen, title, onClose, children, footer }) => {
  const [mounted, setMounted] = useState(isOpen);

  useEffect(() => {
    if (isOpen) setMounted(true);
    else {
      const t = setTimeout(() => setMounted(false), 360);
      return () => clearTimeout(t);
    }
  }, [isOpen]);

  // пока шторка открыта, страница под ней не прокручивается
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [isOpen]);

  if (!mounted) return null;

  return createPortal(
    <div className={cn(Styles.Root, isOpen && Styles.Open)}>
      <div className={Styles.Overlay} onClick={onClose} />
      <div className={Styles.Panel} role="dialog" aria-label={title}>
        <div className={Styles.Handle} onClick={onClose} />
        {title && <h4 className={Styles.Title}>{title}</h4>}
        <div className={Styles.Body}>{children}</div>
        {footer && <div className={Styles.Footer}>{footer}</div>}
      </div>
    </div>,
    document.body
  );
};

export default Sheet;
