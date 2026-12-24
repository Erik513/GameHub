import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Dialog } from "../components";
import { InfoButton } from "./InfoButton";
import { OrderList } from "./OrderList";
import { SeatCircle } from "./SeatCircle";
import { SeatExample } from "./SeatExample";
import { TabPane } from "./TabPane";

interface SeatsTabProps {
  /** The players in the order they sit; empty while there is nothing to sort. */
  readonly names: readonly string[];
  readonly onMove: (name: string, toIndex: number) => void;
  /** The explanation of the order, shown behind the "i". */
  readonly hint: string;
  /** What stands there while there is nothing to sort. */
  readonly emptyText: string;
  /** A narrator with a fixed place (not a seat); left out in a game without a narrator. */
  readonly narrator?: string | null;
}

/**
 * The tab "Seats" of every game in which the order of sitting counts: at the top (it stays there while the list scrolls)
 * a button that opens the seat circle in a window, with an info button for the explanation and an example, and under them
 * the list of the names in which the order is set.
 */
export function SeatsTab({ names, onMove, hint, emptyText, narrator }: SeatsTabProps) {
  const { t } = useTranslation();
  const [circleOpen, setCircleOpen] = useState(false);

  if (names.length === 0) return <p>{emptyText}</p>;
  return (
    <TabPane
      wholeRows
      header={
        // The "i" stands inside the button, at its right end: it opens the explanation, the button the circle.
        <div className="kit-seats-open kit-press">
          <Button onClick={() => setCircleOpen(true)} variant="secondary">
            {t("kitSeats.circleOpen")}
          </Button>
          <InfoButton
            className="kit-info-button--option"
            closeLabel={t("settings.close")}
            label={t("kitSeats.infoLabel")}
            text={
              <>
                <p>{hint}</p>
                <SeatExample narrator={narrator !== undefined} />
              </>
            }
            title={t("kitSeats.infoTitle")}
          />
        </div>
      }
    >
      <OrderList
        items={names.map((name) => ({ key: name, label: name }))}
        moveLabel={(_place, player) => t("kitSeats.move", { player })}
        onMove={(name, toIndex) => {
          const target = Math.min(Math.max(toIndex, 0), names.length - 1);
          if (target !== names.indexOf(name)) onMove(name, target);
        }}
      />
      <Dialog
        closeLabel={t("settings.close")}
        onClose={() => setCircleOpen(false)}
        open={circleOpen}
        title={t("kitSeats.circleTitle")}
      >
        <SeatCircle narrator={narrator} seats={names} />
      </Dialog>
    </TabPane>
  );
}
