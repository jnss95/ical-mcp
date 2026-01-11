/**
 * Calendar loader - handles loading iCal data from various sources
 */
import { Calendar } from './calendar.js';
/**
 * Load a calendar from a file path
 */
export declare function loadFromFile(filePath: string): Promise<Calendar>;
/**
 * Load a calendar from an HTTP/HTTPS URL
 */
export declare function loadFromUrl(url: string): Promise<Calendar>;
/**
 * Load a calendar from a raw iCal string
 */
export declare function loadFromString(icalString: string, writable?: boolean): Calendar;
/**
 * Load a calendar from either a file path or URL
 */
export declare function loadCalendar(pathOrUrl: string): Promise<Calendar>;
/**
 * Save a calendar back to its source
 */
export declare function saveCalendar(calendar: Calendar): Promise<void>;
/**
 * Create a new empty calendar file
 */
export declare function createCalendarFile(filePath: string, options?: {
    name?: string;
    timezone?: string;
}): Promise<Calendar>;
//# sourceMappingURL=loader.d.ts.map