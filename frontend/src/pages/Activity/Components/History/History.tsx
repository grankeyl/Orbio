import { FC, Fragment } from "react";
import { cn } from "@/lib/utils";
import { TonWhiteIcon } from "@/components/Icons";
import { getGiftImage } from "@/utils/gift";
import { validateBalance } from "@/utils/app";
import SmartImage from "@/components/SmartImage/SmartImage";
import NotFound from "@/components/NotFound/NotFound";

import Styles from "./History.module.scss";

// Статусы сделок: своя иконка и тон на каждый тип
const STATUS: Record<string, { label: string; tone: string; icon: JSX.Element }> = {
  buy_gift: {
    label: "Sold",
    tone: "Green",
    icon: <path d="M3.5 4h1.6l1.4 7h6.2l1.3-5H6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />,
  },
  sell_gift: {
    label: "Listed",
    tone: "Neutral",
    icon: <path d="M9.5 3.5H14v4.5l-6 6-4.5-4.5 6-6zM11.6 6.4h.01" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />,
  },
  unlisted_gift: {
    label: "Unlisted",
    tone: "Neutral",
    icon: <path d="M4.5 4.5l8 8M12.5 4.5l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />,
  },
  withdraw: {
    label: "Withdraw",
    tone: "Pink",
    icon: <path d="M8.5 13V4M5 7.5l3.5-3.5L12 7.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />,
  },
};

const dayKey = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

const dayTitle = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (dayKey(iso) === dayKey(today.toISOString())) return "Today";
  if (dayKey(iso) === dayKey(yesterday.toISOString())) return "Yesterday";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: d.getFullYear() === today.getFullYear() ? undefined : "numeric" });
};

const timeOf = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

// Лента активности: группы по дням, ровные строки (картинка | название и время | цена и статус)
const History: FC<any> = ({ activity, mine = false }) => {
  const items = (activity || []).filter((item: any) => item.type !== "deposit");

  if (items.length === 0) return <NotFound title="No activity found" />;

  return (
    <div className={Styles.History}>
      {items.map((item: any, index: number) => {
        const base = STATUS[item.type] || { label: "Deal", tone: "Neutral", icon: null };
        // в «Моих сделках» покупка — это «Bought», на рынке — «Sold»
        const status = mine && item.type === "buy_gift" ? { ...base, label: "Bought" } : base;
        const newDay = index === 0 || dayKey(items[index - 1].created_at) !== dayKey(item.created_at);
        const lastInDay = index === items.length - 1 || dayKey(items[index + 1].created_at) !== dayKey(item.created_at);

        return (
          <Fragment key={item.id ?? index}>
            {newDay && <h5 className={Styles.Day}>{dayTitle(item.created_at)}</h5>}
            <div
              className={cn(Styles.Row, newDay && Styles.First, lastInDay && Styles.Last)}
              style={{ animationDelay: `${Math.min(index, 12) * 35}ms` }}
            >
              <SmartImage className={Styles.Thumb} src={getGiftImage(item.gift, item.gift_number, "small")} alt={item.gift} />

              <div className={Styles.Info}>
                <p className={Styles.Title}>
                  {item.gift} <span>#{item.gift_number}</span>
                </p>
                <p className={Styles.Meta}>
                  {item.model_name ? `${item.model_name} · ` : ""}{timeOf(item.created_at)}
                </p>
              </div>

              <div className={Styles.Side}>
                <p className={Styles.Price}>
                  {validateBalance(item.price)}
                  <TonWhiteIcon />
                </p>
                <span className={cn(Styles.Status, Styles[`Status${status.tone}`])}>
                  {status.icon && (
                    <svg width="17" height="17" viewBox="0 0 17 17" fill="none">{status.icon}</svg>
                  )}
                  {status.label}
                </span>
              </div>
            </div>
          </Fragment>
        );
      })}
    </div>
  );
};

export default History;
