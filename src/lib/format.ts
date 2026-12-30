export const videoCount = (count: number) => `${count} ${count === 1 ? "video" : "videos"}`;

/** "12 December", with the year when it isn't this one. */
export const formatDay = (isoDate: string) => {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  // A bare date means that day everywhere, so it mustn't shift with the time zone.
  const timeZone = isoDate.length === 10 ? "UTC" : undefined;
  const year = date.getFullYear() === new Date().getFullYear() ? undefined : "numeric";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year, timeZone }).format(date);
};
