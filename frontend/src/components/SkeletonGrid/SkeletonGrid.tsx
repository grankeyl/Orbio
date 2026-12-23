import { FC } from "react";
import Styles from "./SkeletonGrid.module.scss";

// Заглушка сетки карточек, пока грузятся подарки (вместо спиннера)
const SkeletonGrid: FC<{ count?: number }> = ({ count = 4 }) => (
  <div className={Styles.Grid}>
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className={Styles.Card} style={{ animationDelay: `${i * 90}ms` }}>
        <div className={Styles.Cover} />
        <div className={Styles.Line} />
        <div className={Styles.Button} />
      </div>
    ))}
  </div>
);

export default SkeletonGrid;
