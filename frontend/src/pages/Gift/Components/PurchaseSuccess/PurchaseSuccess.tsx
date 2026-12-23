import { FC } from "react";
import { cn } from "@/lib/utils";
import { TonWhiteIcon } from "@/components/Icons";
import SmartImage from "@/components/SmartImage/SmartImage";
import { getGiftImage } from "@/utils/gift";
import { validateBalance } from "@/utils/app";

import Styles from "./PurchaseSuccess.module.scss";

interface PurchaseSuccessProps {
  isActive: boolean;
  gift: any;
  balance?: number;
  onOpenGifts: () => void;
  onContinue: () => void;
}

// Экран после покупки: что куплено, сколько заплачено, остаток и два понятных действия
const PurchaseSuccess: FC<PurchaseSuccessProps> = ({ isActive, gift, balance, onOpenGifts, onContinue }) => {
  if (!gift) return null;

  return (
    <>
      <div className={cn(Styles.Overlay, isActive && Styles.Active)} onClick={onContinue} />
      <div className={cn(Styles.Sheet, isActive && Styles.Active)} role="dialog" aria-label="Gift bought">
        <div className={Styles.SheetCover}>
          <SmartImage priority src={getGiftImage(gift.type, gift.number, "large")} alt={gift.type} />
          <div className={Styles.SheetCoverBadge}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M3.5 8.4l3 3 6-6.4" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>

        <h4 className={Styles.SheetTitle}>Gift bought!</h4>
        <p className={Styles.SheetName}>
          {gift.type} <span>#{gift.number}</span>
        </p>

        <div className={Styles.SheetRows}>
          <div className={Styles.SheetRowsRow}>
            <p>Paid</p>
            <p>
              {validateBalance(gift.price)} <TonWhiteIcon />
            </p>
          </div>
          {typeof balance === "number" && (
            <div className={Styles.SheetRowsRow}>
              <p>Balance</p>
              <p>
                {validateBalance(balance)} <TonWhiteIcon />
              </p>
            </div>
          )}
        </div>

        <div className={Styles.SheetButtons}>
          <button className={Styles.SheetButtonsSecondary} onClick={onContinue}>
            <span>Keep shopping</span>
          </button>
          <button className={Styles.SheetButtonsPrimary} onClick={onOpenGifts}>
            <span>My gifts</span>
          </button>
        </div>
      </div>
    </>
  );
};

export default PurchaseSuccess;
