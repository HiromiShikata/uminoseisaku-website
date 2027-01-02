export type TicketHourlyEventKind = "printed" | "qr-opened";

export type TicketHourlyEventCount = {
  hourIso: string;
  kind: TicketHourlyEventKind;
  count: number;
};

export type HourlyReservationInput = {
  reservedAtIso: string;
  benefitApplied: boolean;
};

export type HourlyMetricRow = {
  hourIso: string;
  printed: number;
  qrOpened: number;
  reservedBenefit: number;
  reservedRegular: number;
};

const millisecondsPerHour = 60 * 60 * 1000;

export const hourIsoOf = (epochMilliseconds: number): string =>
  new Date(Math.floor(epochMilliseconds / millisecondsPerHour) * millisecondsPerHour).toISOString();

export const buildHourlyMetrics = (input: {
  eventCounts: TicketHourlyEventCount[];
  reservations: HourlyReservationInput[];
}): HourlyMetricRow[] => {
  const rows = new Map<string, HourlyMetricRow>();
  const rowFor = (hourIso: string): HourlyMetricRow => {
    const existing = rows.get(hourIso);
    if (existing !== undefined) return existing;
    const created: HourlyMetricRow = {
      hourIso,
      printed: 0,
      qrOpened: 0,
      reservedBenefit: 0,
      reservedRegular: 0,
    };
    rows.set(hourIso, created);
    return created;
  };
  for (const event of input.eventCounts) {
    const row = rowFor(event.hourIso);
    if (event.kind === "printed") row.printed += event.count;
    else if (event.kind === "qr-opened") row.qrOpened += event.count;
  }
  for (const reservation of input.reservations) {
    const row = rowFor(hourIsoOf(Date.parse(reservation.reservedAtIso)));
    if (reservation.benefitApplied) row.reservedBenefit += 1;
    else row.reservedRegular += 1;
  }
  return [...rows.values()].sort((left, right) => left.hourIso.localeCompare(right.hourIso));
};
