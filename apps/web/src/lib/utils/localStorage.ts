/**
 * Safe localStorage utility functions with SSR safety and error handling
 *
 * These utilities provide type-safe localStorage operations with:
 * - SSR safety (check for window object)
 * - Error handling for storage quota and access issues
 * - JSON serialization/deserialization
 * - Type safety with TypeScript generics
 */

/**
 * Safely get item from localStorage with type checking
 *
 * @param key - The localStorage key to retrieve
 * @returns The parsed value or null if not found or error occurs
 *
 * @example
 * const user = getLocalStorageItem<User>('user');
 * const settings = getLocalStorageItem<AppSettings>('settings');
 */
export function getLocalStorageItem<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;

  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : null;
  } catch (error) {
    console.error(`Error reading localStorage key "${key}":`, error);
    return null;
  }
}

/**
 * Safely set item to localStorage with JSON serialization
 *
 * @param key - The localStorage key to set
 * @param value - The value to store (will be JSON serialized)
 *
 * @example
 * setLocalStorageItem('user', { id: 1, name: 'John' });
 * setLocalStorageItem('settings', { theme: 'dark', lang: 'en' });
 */
export function setLocalStorageItem<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Error writing localStorage key "${key}":`, error);
    // Handle common localStorage errors
    if (error instanceof Error) {
      if (error.name === 'QuotaExceededError') {
        console.warn('LocalStorage quota exceeded. Consider clearing old data.');
      } else if (error.name === 'SecurityError') {
        console.warn('LocalStorage access denied. Check browser settings.');
      }
    }
  }
}

/**
 * Safely remove item from localStorage
 *
 * @param key - The localStorage key to remove
 *
 * @example
 * removeLocalStorageItem('user');
 * removeLocalStorageItem('auth_token');
 */
export function removeLocalStorageItem(key: string): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error(`Error removing localStorage key "${key}":`, error);
  }
}

/**
 * Clear all localStorage items (use with caution)
 *
 * @example
 * clearLocalStorage(); // Clears all data
 */
export function clearLocalStorage(): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.clear();
  } catch (error) {
    console.error('Error clearing localStorage:', error);
  }
}

/**
 * Get all localStorage keys
 *
 * @returns Array of localStorage keys or empty array if error
 *
 * @example
 * const keys = getLocalStorageKeys();
 * console.log('Available keys:', keys);
 */
export function getLocalStorageKeys(): string[] {
  if (typeof window === 'undefined') return [];

  try {
    return Object.keys(localStorage);
  } catch (error) {
    console.error('Error getting localStorage keys:', error);
    return [];
  }
}

/**
 * Check if localStorage key exists
 *
 * @param key - The localStorage key to check
 * @returns True if key exists, false otherwise
 *
 * @example
 * if (hasLocalStorageKey('auth_token')) {
 *   const token = getLocalStorageItem<string>('auth_token');
 * }
 */
export function hasLocalStorageKey(key: string): boolean {
  if (typeof window === 'undefined') return false;

  try {
    return localStorage.getItem(key) !== null;
  } catch (error) {
    console.error(`Error checking localStorage key "${key}":`, error);
    return false;
  }
}