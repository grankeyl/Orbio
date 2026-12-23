import { CSSProperties, FC, ImgHTMLAttributes, useEffect, useRef, useState } from "react";

import Styles from "./SmartImage.module.scss";

interface SmartImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "onError" | "onLoad"> {
  /** Картинка-запасной вариант, если основная не загрузилась (аватар, подарок) */
  fallback?: string;
  /** Грузить сразу, без ленивой подгрузки (для первого экрана) */
  priority?: boolean;
  /** Маленькая версия той же картинки: показывается размытой, пока грузится основная (blur-up) */
  placeholder?: string;
  /** Вернуть цвет края картинки */
  onSampleColor?: (color: string) => void;
}

// Картинки, которые уже загружались в этой сессии: показываем сразу, без заглушки и мигания.
// Сами файлы между запусками хранит кэш на устройстве (public/sw.js).
const loaded = new Set<string>();

const SmartImage: FC<SmartImageProps> = ({
  src,
  fallback = "/gift-placeholder.svg",
  priority,
  placeholder,
  className,
  alt = "",
  onSampleColor,
  style,
  ...rest
}) => {
  const ref = useRef<HTMLImageElement>(null);
  const [currentSrc, setCurrentSrc] = useState(src || fallback);
  const [state, setState] = useState<"loading" | "loaded" | "error">(src && loaded.has(src) ? "loaded" : "loading");
  const [retried, setRetried] = useState(false);
  const [placeholderReady, setPlaceholderReady] = useState(!!placeholder && loaded.has(placeholder));

  useEffect(() => {
    setCurrentSrc(src || fallback);
    setRetried(false);
    setState(src && loaded.has(src) ? "loaded" : "loading");
  }, [src, fallback]);

  // картинка уже в кэше браузера: onLoad мог сработать до подписки
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth > 0) markLoaded();
  }, [currentSrc]);

  const markLoaded = () => {
    if (currentSrc) loaded.add(currentSrc);
    setState("loaded");
    sample();
  };

  const sample = () => {
    const img = ref.current;
    if (!onSampleColor || !img || currentSrc === fallback) return;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, img.naturalWidth * 0.06, img.naturalHeight * 0.06, 0, 0, 1, 1);
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
      onSampleColor(`rgb(${r}, ${g}, ${b})`);
    } catch { /* без CORS цвет не определить */ }
  };

  const handleError = () => {
    // одна повторная попытка того же адреса (сеть мигнула), потом запасная картинка
    if (!retried && src && currentSrc === src) {
      setRetried(true);
      // повтор тем же адресом с меткой ?retry (кэш на устройстве её игнорирует)
      setTimeout(() => setCurrentSrc(`${src}${src.includes("?") ? "&" : "?"}retry=1`), 700);
      return;
    }
    if (fallback && currentSrc !== fallback) {
      setCurrentSrc(fallback);
      return;
    }
    setState("error");
  };

  const cors = onSampleColor || String(currentSrc || "").includes("fragment.com") ? "anonymous" : undefined;

  const img = (
    <img
      ref={ref}
      src={currentSrc}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : "auto"}
      draggable={false}
      onLoad={markLoaded}
      onError={handleError}
      data-state={state}
      crossOrigin={cors}
      className={[Styles.SmartImage, !placeholder && className].filter(Boolean).join(" ")}
      style={placeholder ? undefined : style}
      {...rest}
    />
  );

  if (!placeholder) return img;

  // Вариант с размытым превью: обёртка занимает место картинки, внутри превью и основная картинка
  return (
    <span
      className={[Styles.Frame, className].filter(Boolean).join(" ")}
      data-state={state}
      style={style as CSSProperties}
    >
      {state !== "loaded" && (
        <img
          src={placeholder}
          alt=""
          aria-hidden
          decoding="async"
          crossOrigin={cors}
          className={Styles.Preview}
          data-ready={placeholderReady}
          onLoad={() => { loaded.add(placeholder); setPlaceholderReady(true); }}
        />
      )}
      {img}
    </span>
  );
};

export default SmartImage;
