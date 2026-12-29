/**
 * The date the app treats as today (YYYY-MM-DD). This is the only place to change it.
 * Set it to "real" (here, or with the APP_TODAY environment variable) to use the actual date.
 */
export const APP_TODAY = process.env.APP_TODAY ?? "2027-01-11";

/** Decides when "today" starts if APP_TODAY is "real". */
export const BUSINESS_TIME_ZONE = "Asia/Kolkata";

export const DATABASE_URL = process.env.DATABASE_URL ?? "file:./papertrail.db";

/** How many orders the operations lead has time for in a day. */
export const DAILY_CAPACITY = 10;
