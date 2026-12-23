import { FC, ReactNode } from "react";
import { createPortal } from "react-dom";

// Модальные окна и затемнение выводим прямо в body: так они лежат поверх меню и шапки
// и не зависят от прокрутки и анимации страницы (раньше меню перекрывало нижние кнопки окон).
const ModalPortal: FC<{ children: ReactNode }> = ({ children }) => createPortal(children, document.body);

export default ModalPortal;
