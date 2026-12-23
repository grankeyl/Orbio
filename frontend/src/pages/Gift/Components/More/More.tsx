import { FC, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { TonWhiteIcon } from "@/components/Icons";
import SmartImage from "@/components/SmartImage/SmartImage";
import { getGiftImage } from "@/utils/gift";
import { validateBalance } from "@/utils/app";
import * as marketApi from "@/api/services/market.service";

import Styles from "./More.module.scss";

const load = (collection: string[]) =>
  marketApi.gifts({
    limit: 12, offset: 0, collection, model: [], sort_by: "latest",
    from_price: null as any, to_price: null as any, number: null as any,
  }) as any;

// «Ещё из коллекции»: лента других лотов той же коллекции, если их нет — просто другие лоты
const More: FC<{ gift: any }> = ({ gift }) => {
  const navigate = useNavigate();
  const [items, setItems] = useState<any[]>([]);
  const [sameCollection, setSameCollection] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        let res = await load([gift.type]);
        let list = (res?.data || []).filter((x: any) => x.id !== gift.id);
        let same = true;
        if (list.length === 0) {
          res = await load([]);
          list = (res?.data || []).filter((x: any) => x.id !== gift.id);
          same = false;
        }
        if (alive) { setItems(list.slice(0, 10)); setSameCollection(same); }
      } catch { /* без ленты */ }
    })();
    return () => { alive = false; };
  }, [gift.id, gift.type]);

  if (items.length === 0) return null;

  return (
    <section className={Styles.More}>
      <h3>{sameCollection ? `More ${gift.type}` : "More gifts"}</h3>
      <div className={Styles.MoreTrack}>
        {items.map((item) => (
          <button key={item.id} className={Styles.Item} onClick={() => navigate(`/gift/${item.id}`)}>
            <span className={Styles.ItemCover}>
              <SmartImage
                src={getGiftImage(item.type, item.number)}
                placeholder={getGiftImage(item.type, item.number, "small")}
                alt={item.type}
              />
            </span>
            <span className={Styles.ItemName}>{sameCollection ? `#${item.number}` : item.type}</span>
            <span className={Styles.ItemPrice}>
              {validateBalance(item.price)}
              <TonWhiteIcon />
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};

export default More;
