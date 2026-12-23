import { FC } from "react";
import { cn } from "@/lib/utils";
import { TonWhiteIcon } from "@/components/Icons";
import SmartImage from "@/components/SmartImage/SmartImage";
import { getGiftImage } from "@/utils/gift";
import { validateBalance } from "@/utils/app";

import Styles from "../PurchaseSuccess/PurchaseSuccess.module.scss";
import Own from "./BuyConfirm.module.scss";

interface BuyConfirmProps {
  isActive: boolean;
  gift: any;
  balance: number;
  floor?: number;
  isBuying: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onTopUp: () => void;
}

// Подтверждение покупки (как в Portals): что покупаешь, сравнение с floor, баланс после покупки
const BuyConfirm: FC<BuyConfirmProps> = ({ isActive, gift, balance, floor, isBuying, onClose, onConfirm, onTopUp }) => {
  if (!gift) return null;

  const price = Number(gift.price) || 0;
  const after = balance - price;
  const notEnough = after < 0;
  const diff = floor && floor > 0 ? ((price - floor) / floor) * 100 : null;

  return (
    <>
      <div className={cn(Styles.Overlay, isActive && Styles.Active)} onClick={onClose} />
      <div className={cn(Styles.Sheet, Own.Sheet, isActive && Styles.Active)} role="dialog" aria-label="Buy gift">
        <div className={Own.Handle} />
        <h4 className={Own.Title}>Buy gift</h4>

        <div className={Own.Gift}>
          <SmartImage priority src={getGiftImage(gift.type, gift.number, "small")} alt={gift.type} />
          <div className={Own.GiftInfo}>
            <p>{gift.type}</p>
            <span>#{gift.number} · {gift.model_name}</span>
          </div>
          <div className={Own.GiftPrice}>
            <p>{validateBalance(price)}</p>
            <TonWhiteIcon />
          </div>
        </div>

        <div className={Styles.SheetRows}>
          {diff !== null && (
            <div className={Styles.SheetRowsRow}>
              <p>Collection floor</p>
              <p>
                {validateBalance(floor as number)} <TonWhiteIcon />
                <span className={cn(Own.Diff, diff <= 0 ? Own.DiffGood : Own.DiffHigh)}>
                  {diff > 0 ? "+" : ""}{diff.toFixed(0)}%
                </span>
              </p>
            </div>
          )}
          <div className={Styles.SheetRowsRow}>
            <p>Your balance</p>
            <p>{validateBalance(balance)} <TonWhiteIcon /></p>
          </div>
          <div className={Styles.SheetRowsRow}>
            <p>After purchase</p>
            <p className={cn(notEnough && Own.Negative)}>
              {notEnough ? "Not enough" : <>{validateBalance(after)} <TonWhiteIcon /></>}
            </p>
          </div>
        </div>

        <div className={Styles.SheetButtons}>
          <button className={Styles.SheetButtonsSecondary} onClick={onClose}>
            <span>Close</span>
          </button>
          {notEnough ? (
            <button className={Styles.SheetButtonsPrimary} onClick={onTopUp} disabled={!isActive}>
              <span>Top up balance</span>
            </button>
          ) : (
            <button className={Styles.SheetButtonsPrimary} onClick={onConfirm} disabled={isBuying || !isActive}>
              <span>{isBuying ? "Buying..." : `Buy for ${validateBalance(price)}`}</span>
            </button>
          )}
        </div>
      </div>
    </>
  );
};

export default BuyConfirm;
