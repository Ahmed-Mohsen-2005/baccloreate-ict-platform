export const cairoTomorrow = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", dateStyle: "short" }).format(new Date(Date.now() + 24 * 3600_000));
