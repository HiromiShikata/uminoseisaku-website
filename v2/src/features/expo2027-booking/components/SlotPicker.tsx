import type { SlotDayGroup } from "../../../lib/expo2027-booking";

export const SlotPicker = ({
  groups,
  selectedDay,
  selectedStartsAt,
  onDaySelect,
  onTimeSelect,
  showAll,
  onShowAll,
}: {
  groups: SlotDayGroup[];
  selectedDay: number;
  selectedStartsAt: string | null;
  onDaySelect: (index: number) => void;
  onTimeSelect: (startsAt: string) => void;
  showAll: boolean;
  onShowAll: () => void;
}) => {
  const activeGroup = groups[selectedDay] ?? groups[0];
  return (
    <section
      className="slot-picker"
      data-testid="date-time-section"
      id="date-time-section"
      aria-labelledby="slot-title"
    >
      <h2 id="slot-title">日時</h2>
      <p id="slot-empty" className="slot-empty" hidden={groups.length > 0}>
        空きがありません。
      </p>
      <div id="slot-days" className="slot-days">
        {groups.map((group, index) => (
          <button
            key={group.dateKey}
            type="button"
            className="slot-day"
            data-testid="day-chip"
            hidden={!showAll && index >= 5}
            aria-pressed={index === selectedDay}
            onClick={() => onDaySelect(index)}
          >
            {group.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        id="more-days"
        className="more-days"
        hidden={showAll || groups.length <= 5}
        onClick={onShowAll}
      >
        ほかの日を見る
      </button>
      <div id="slot-times" className="slot-times">
        {activeGroup?.startsAtIsos.map((startsAt) => (
          <button
            key={startsAt}
            type="button"
            className="slot-time"
            data-testid="slot-button"
            aria-pressed={startsAt === selectedStartsAt}
            onClick={() => onTimeSelect(startsAt)}
          >
            {new Intl.DateTimeFormat("ja-JP", {
              timeZone: "Asia/Tokyo",
              hour: "2-digit",
              minute: "2-digit",
              hourCycle: "h23",
            }).format(new Date(startsAt))}
          </button>
        ))}
      </div>
    </section>
  );
};
