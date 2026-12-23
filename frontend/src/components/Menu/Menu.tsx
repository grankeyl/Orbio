import { FC, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { GiftIcon, GraphIcon, ProfileIcon, StoreIcon } from "@/components/Icons";
import { TelegramModule } from "@/hooks/telegram";

import Style from "./Menu.module.scss";

// Меню как в MemGift: плавающая стеклянная пилюля со скользящим индикатором, подписи под иконками.
// Логика индикатора перенесена из MemGift (components/Menu/Menu.vue).
const links = [
  { path: "/", label: "Store", Icon: StoreIcon },
  { path: "/gifts", label: "My gifts", Icon: GiftIcon },
  { path: "/activity", label: "Activity", Icon: GraphIcon },
  { path: "/profile", label: "Profile", Icon: ProfileIcon },
];

const Menu: FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const pillRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState({ x: 0, w: 0 });

  const activeIndex = links.findIndex((l) => l.path === location.pathname);

  const syncIndicator = useCallback(() => {
    const pill = pillRef.current;
    if (!pill || activeIndex < 0) return;
    const tab = pill.querySelectorAll<HTMLElement>("[data-tab]")[activeIndex];
    if (!tab) return;
    const pillRect = pill.getBoundingClientRect();
    const tabRect = tab.getBoundingClientRect();
    setIndicator({ x: tabRect.left - pillRect.left, w: tabRect.width });
  }, [activeIndex]);

  useLayoutEffect(syncIndicator, [syncIndicator]);

  useEffect(() => {
    const pill = pillRef.current;
    if (!pill) return;
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncIndicator) : null;
    observer?.observe(pill);
    window.addEventListener("resize", syncIndicator);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", syncIndicator);
    };
  }, [syncIndicator]);

  const openRoute = (path: string) => {
    if (path === location.pathname) return;
    try { TelegramModule.useSoftHaptic(); } catch { /* вне Telegram */ }
    navigate(path);
  };

  // На странице подарка внизу своя панель с кнопками (как в MemGift, где меню прячется на /gift/)
  if (location.pathname.startsWith("/gift/")) return null;

  return (
    <nav className={Style.Menu}>
      <div
        ref={pillRef}
        className={`${Style.Pill} ${activeIndex >= 0 ? Style.hasActive : ""}`}
        style={{
          ["--menu-indicator-x" as string]: `${indicator.x}px`,
          ["--menu-indicator-w" as string]: `${indicator.w}px`,
        }}
      >
        <div className={Style.Indicator} aria-hidden="true" />
        {links.map(({ path, label, Icon }) => (
          <div
            key={path}
            data-tab
            aria-label={label}
            onClick={() => openRoute(path)}
            className={`${Style.Tab} ${location.pathname === path ? Style.active : ""}`}
          >
            <div className={Style.TabIcon}>
              <Icon />
            </div>
            <span className={Style.TabLabel}>{label}</span>
          </div>
        ))}
      </div>
    </nav>
  );
};

export default Menu;
