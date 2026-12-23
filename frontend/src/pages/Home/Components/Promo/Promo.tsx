import { FC, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { TelegramModule } from "@/hooks/telegram";
import SmartImage from "@/components/SmartImage/SmartImage";
import { getGiftModel } from "@/utils/gift";

import Styles from "./Promo.module.scss";

// Промо-баннеры магазина: крупный заголовок, объёмные модели подарков (PNG 1024px без фона), плотный цвет без градиентов.
// Только реальные функции Orbio.
const slides = [
  {
    tag: "Orbio Market",
    title: "Deposit\nyour gifts",
    action: "Add gift",
    to: "/gifts",
    tone: "Pink",
    art: [getGiftModel("Durov's Cap", "Asterix"), getGiftModel("Plush Pepe", "Cozy Galaxy")],
  },
  {
    tag: "Referral",
    title: "Invite friends,\nearn TON",
    action: "Get link",
    to: "/profile",
    tone: "Plum",
    art: [getGiftModel("Heart Locket", "Golden"), getGiftModel("Toy Bear", "Golden Cub")],
  },
  {
    tag: "Live market",
    title: "Watch every\ndeal live",
    action: "Open activity",
    to: "/activity",
    tone: "Ink",
    art: [getGiftModel("Swiss Watch", "Asteroid"), getGiftModel("Lol Pop", "Celestia")],
  },
];

const Promo: FC = () => {
  const navigate = useNavigate();
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const touching = useRef(false);

  useEffect(() => {
    const id = setInterval(() => {
      const track = trackRef.current;
      if (!track || touching.current) return;
      const next = (index + 1) % slides.length;
      track.scrollTo({ left: next * track.clientWidth, behavior: "smooth" });
    }, 5000);
    return () => clearInterval(id);
  }, [index]);

  const onScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    setIndex(Math.round(track.scrollLeft / track.clientWidth));
  };

  const open = (to: string) => {
    try { TelegramModule.useSoftHaptic(); } catch { /* вне Telegram */ }
    navigate(to);
  };

  return (
    <div className={Styles.Promo}>
      <div
        className={Styles.PromoTrack}
        ref={trackRef}
        onScroll={onScroll}
        onTouchStart={() => (touching.current = true)}
        onTouchEnd={() => (touching.current = false)}
      >
        {slides.map((s, i) => (
          <div key={s.tag} className={cn(Styles.Slide, Styles[`Slide${s.tone}`], i === index && Styles.Current)} onClick={() => open(s.to)}>
            <span className={Styles.SlideRing} />
            <span className={Styles.SlideRingSmall} />
            <div className={Styles.SlideText}>
              <span className={Styles.SlideTag}>{s.tag}</span>
              <h3>{s.title}</h3>
              <span className={Styles.SlideAction}>
                {s.action}
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
            </div>
            <div className={Styles.SlideArt}>
              <SmartImage className={Styles.SlideArtBack} src={s.art[1]} alt="" priority={i === 0} fallback="" />
              <SmartImage className={Styles.SlideArtFront} src={s.art[0]} alt="" priority={i === 0} fallback="" />
            </div>
          </div>
        ))}
      </div>
      <div className={Styles.PromoDots}>
        {slides.map((s, i) => (
          <span key={s.tag} className={cn(i === index && Styles.Active)} />
        ))}
      </div>
    </div>
  );
};

export default Promo;
