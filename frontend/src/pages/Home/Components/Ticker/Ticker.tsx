import { FC, useEffect, useState } from "react";
import { TonWhiteIcon } from "@/components/Icons";
import SmartImage from "@/components/SmartImage/SmartImage";
import { getGiftImage } from "@/utils/gift";
import { validateBalance } from "@/utils/app";
import * as historyApi from "@/api/services/history.service";

import Styles from "./Ticker.module.scss";

const LABELS: Record<string, string> = {
  buy_gift: "Sold",
  sell_gift: "Listed",
  unlisted_gift: "Unlisted",
  withdraw: "Withdrawn",
};

// Лента последних сделок: зафиксированная плашка LIVE слева, справа бегут карточки сделок
const Ticker: FC = () => {
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    historyApi
      .activity({ collection: [], sort_by: "latest", number: null as any, limit: 12, offset: 0 })
      .then((res: any) => {
        if (res?.type === "success" && Array.isArray(res.data)) {
          setItems(res.data.filter((x: any) => x.type !== "deposit"));
        }
      })
      .catch(() => {});
  }, []);

  if (items.length === 0) return null;

  const base = items.length < 4 ? [...items, ...items, ...items] : items;
  const loop = [...base, ...base];
  const duration = Math.max(20, base.length * 4.5);

  return (
    <div className={Styles.Ticker}>
      <div className={Styles.TickerBadge}>
        <span className={Styles.TickerBadgeDot} />
        <p>LIVE</p>
      </div>
      <div className={Styles.TickerViewport}>
        <div className={Styles.TickerTrack} style={{ animationDuration: `${duration}s` }}>
          {loop.map((item, i) => (
            <div key={i} className={Styles.TickerItem}>
              <SmartImage src={getGiftImage(item.gift, item.gift_number, "small")} alt={item.gift} />
              <div className={Styles.TickerItemText}>
                <p>{item.gift}</p>
                <span>{LABELS[item.type] || "Deal"} · #{item.gift_number}</span>
              </div>
              <div className={Styles.TickerItemPrice}>
                <p>{validateBalance(item.price)}</p>
                <TonWhiteIcon />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Ticker;
