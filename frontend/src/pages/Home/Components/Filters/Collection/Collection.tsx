import { FC, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app.store";
import { TonWhiteIcon } from "@/components/Icons";
import { getGiftModel } from "@/utils/gift";
import { validateBalance } from "@/utils/app";

import Styles from "./Collection.module.scss";


import SmartImage from "@/components/SmartImage/SmartImage";
interface CollectionProps {
  isActive: boolean;
  onToggle: () => void;
}

const Collection: FC<CollectionProps> = ({ isActive, onToggle }) => {
  const { appFloors, appGifts, filtersHomeData, setFiltersHomeData } = useAppStore();

  const [selectedCollections, setSelectedCollections] = useState<any>([]);

  const handleSelectCollection = (name: any) => {
    if (selectedCollections.includes(name)) {
      setSelectedCollections(selectedCollections.filter((item: any) => item !== name));
      return;
    }

    setSelectedCollections([...selectedCollections, name]);
  };

  // При открытии берём текущий выбор (его могли поменять быстрые чипы коллекций)
  useEffect(() => {
    if (isActive) setSelectedCollections(filtersHomeData.collection || []);
  }, [isActive]);

  useEffect(() => {
    if (isActive) return;

    setFiltersHomeData({ 
      collection: selectedCollections,
      sort_by: filtersHomeData.sort_by,
      from_price: filtersHomeData.from_price,
      to_price: filtersHomeData.to_price, 
      number: filtersHomeData.number,
    });
  }, [isActive]);


  // Цена коллекции: минимальная цена лотов Orbio, а если их нет — рыночный floor (Portals)
  const floorOf = (giftItem: any) => {
    const own = appFloors?.[giftItem.info?.gift?.name]?.floor;
    const market = Number(giftItem.floor);
    return own ?? (market > 0 ? market : 0);
  };

  return (
    <div className={cn(Styles.Collection, isActive && Styles.Active)}>
      <div className={Styles.CollectionInner}>

        {!appGifts || appGifts.length === 0 ? (
          <div className={Styles.CollectionInnerEmpty}>
            <p>No gifts available</p>
          </div>
        ) : (
          [...appGifts].sort((a: any, b: any) => (appFloors?.[b.info?.gift?.name]?.count ? 1 : 0) - (appFloors?.[a.info?.gift?.name]?.count ? 1 : 0)).map((giftItem: any, index: number) => (
            <div key={index} className={Styles.CollectionInnerI}>
              <div className={Styles.CollectionInnerItem} onClick={() => handleSelectCollection(giftItem.info.gift.name)}>
                <div className={cn(Styles.CollectionInnerItemSelect, selectedCollections.includes(giftItem.info.gift.name) && Styles.Active)}>
                  <div className={Styles.CollectionInnerItemSelectCircle}></div>
                </div>
                <div className={Styles.CollectionInnerItemContent}>
                  <div className={Styles.CollectionInnerItemContentImage}>
                    <SmartImage
                      src={getGiftModel(giftItem.info.gift.name, giftItem.info.models?.[0]?.name || "")}
                      alt=""
                    />
                  </div>
                  <div className={Styles.CollectionInnerItemContentInfo}>
                    <div className={Styles.CollectionInnerItemContentInfoTitle}>
                      <p>{giftItem.info.gift.name}</p> {/* Название подарка */}
                    </div>
                    <div className={Styles.CollectionInnerItemContentInfoModels}>
                      <p>{appFloors?.[giftItem.info.gift.name]?.count ? `${appFloors[giftItem.info.gift.name].count} on sale · ${giftItem.info.models.length} models` : `${giftItem.info.models.length} models`}</p>
                    </div>
                  </div>
                </div>
                {floorOf(giftItem) > 0 && (
                  <div className={Styles.CollectionInnerItemFloor}>
                    <button>
                      <span>{validateBalance(floorOf(giftItem))}</span>
                      <TonWhiteIcon />
                    </button>
                  </div>
                )}
              </div>

              <div className={Styles.CollectionInnerItem}>
                <div className={Styles.CollectionInnerItemBorder}></div>
              </div>
            </div>
          ))
        )}

      </div>
    </div>
  )
}

export default Collection;