const publishDatePattern = /^\d{4}-\d{2}-\d{2}$/;

export function publicationStartInstant(publishDate: string): Date {
  if (!publishDatePattern.test(publishDate)) {
    throw new Error(`Invalid publish date: ${publishDate}`);
  }
  const instant = new Date(`${publishDate}T00:00:00+09:00`);
  if (Number.isNaN(instant.getTime())) {
    throw new Error(`Invalid publish date: ${publishDate}`);
  }
  const [year, month, day] = publishDate.split("-").map(Number);
  const roundTrip = new Date(Date.UTC(year, month - 1, day));
  if (
    roundTrip.getUTCFullYear() !== year ||
    roundTrip.getUTCMonth() !== month - 1 ||
    roundTrip.getUTCDate() !== day
  ) {
    throw new Error(`Invalid publish date: ${publishDate}`);
  }
  return instant;
}

export function isPublicOnDate(publishDate: string, now: Date): boolean {
  return now.getTime() >= publicationStartInstant(publishDate).getTime();
}
