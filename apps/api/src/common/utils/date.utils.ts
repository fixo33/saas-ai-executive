/**
 * Date utility functions for the application
 */

/**
 * Calculate the first day of the next month from current date
 * Used for setting usage reset dates for premium users
 *
 * @returns Date object set to 00:00:00 of the first day of next month
 */
export function getNextMonthFirstDay(): Date {
  const now = new Date();
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  // Set time to beginning of day (00:00:00) for consistency
  nextMonth.setHours(0, 0, 0, 0);

  return nextMonth;
}

/**
 * Calculate trial expiration date (7 days from now)
 * Used for setting trial subscription expiration
 *
 * @param trialDurationDays - Number of days for trial (default: 7)
 * @returns Date object set to trial expiration time
 */
export function getTrialExpirationDate(trialDurationDays: number = 7): Date {
  const now = new Date();
  const trialExpiration = new Date(
    now.getTime() + trialDurationDays * 24 * 60 * 60 * 1000,
  );

  return trialExpiration;
}

/**
 * Check if a date is in the past
 * Used for checking if trial has expired
 *
 * @param date - Date to check
 * @returns true if date is in the past, false otherwise
 */
export function isDateInPast(date: Date): boolean {
  const now = new Date();
  return date < now;
}
