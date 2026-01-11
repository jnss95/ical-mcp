/**
 * Common types used throughout the iCal MCP server
 */
import type { Time } from 'ical.js';
/**
 * Represents an event in a parsed format
 */
export interface CalendarEvent {
    /** Unique identifier for the event */
    uid: string;
    /** Event title/summary */
    summary: string;
    /** Event description */
    description: string;
    /** Event location */
    location: string;
    /** Start date/time in ISO format */
    start: string;
    /** End date/time in ISO format */
    end: string;
    /** Whether this is an all-day event */
    allDay: boolean;
    /** Event organizer */
    organizer?: string;
    /** Attendees list */
    attendees?: string[];
    /** Recurrence rule (RRULE) if the event is recurring */
    rrule?: string;
    /** Event status (CONFIRMED, TENTATIVE, CANCELLED) */
    status?: string;
    /** Event transparency (OPAQUE, TRANSPARENT) */
    transparency?: string;
    /** Event categories */
    categories?: string[];
    /** Event URL */
    url?: string;
    /** When the event was created */
    created?: string;
    /** When the event was last modified */
    lastModified?: string;
    /** Event sequence number for updates */
    sequence?: number;
}
/**
 * Options for creating a new event
 */
export interface CreateEventOptions {
    /** Event title/summary (required) */
    summary: string;
    /** Start date/time in ISO format (required) */
    start: string;
    /** End date/time in ISO format (optional, defaults to start + 1 hour or all day) */
    end?: string;
    /** Event description */
    description?: string;
    /** Event location */
    location?: string;
    /** Whether this is an all-day event */
    allDay?: boolean;
    /** Recurrence rule (RRULE) */
    rrule?: string;
    /** Event organizer */
    organizer?: string;
    /** Attendees list */
    attendees?: string[];
    /** Event URL */
    url?: string;
    /** Event categories */
    categories?: string[];
    /** Event status */
    status?: 'CONFIRMED' | 'TENTATIVE' | 'CANCELLED';
    /** Event transparency */
    transparency?: 'OPAQUE' | 'TRANSPARENT';
}
/**
 * Options for updating an existing event
 */
export interface UpdateEventOptions {
    /** Event title/summary */
    summary?: string;
    /** Start date/time in ISO format */
    start?: string;
    /** End date/time in ISO format */
    end?: string;
    /** Event description */
    description?: string;
    /** Event location */
    location?: string;
    /** Whether this is an all-day event */
    allDay?: boolean;
    /** Recurrence rule (RRULE) */
    rrule?: string;
    /** Event organizer */
    organizer?: string;
    /** Attendees list */
    attendees?: string[];
    /** Event URL */
    url?: string;
    /** Event categories */
    categories?: string[];
    /** Event status */
    status?: 'CONFIRMED' | 'TENTATIVE' | 'CANCELLED';
    /** Event transparency */
    transparency?: 'OPAQUE' | 'TRANSPARENT';
}
/**
 * Options for searching/querying events
 */
export interface QueryEventsOptions {
    /** Start of date range (ISO format) */
    startDate?: string;
    /** End of date range (ISO format) */
    endDate?: string;
    /** Search text (matches summary, description, location) */
    searchText?: string;
    /** Filter by location */
    location?: string;
    /** Filter by organizer */
    organizer?: string;
    /** Filter by categories */
    categories?: string[];
    /** Include recurring event occurrences */
    expandRecurring?: boolean;
    /** Maximum number of results */
    limit?: number;
    /** Offset for pagination */
    offset?: number;
}
/**
 * Calendar metadata
 */
export interface CalendarMetadata {
    /** Calendar name */
    name?: string;
    /** Calendar description */
    description?: string;
    /** Calendar timezone */
    timezone?: string;
    /** Calendar product ID */
    prodId?: string;
    /** Calendar version */
    version?: string;
    /** Calendar method */
    method?: string;
    /** Total number of events */
    eventCount: number;
}
/**
 * Result of a query operation
 */
export interface QueryResult {
    /** List of matching events */
    events: CalendarEvent[];
    /** Total count of matching events (before limit/offset) */
    totalCount: number;
    /** Whether there are more results */
    hasMore: boolean;
}
/**
 * Source configuration for the calendar
 */
export interface CalendarSource {
    /** Source type */
    type: 'file' | 'http' | 'string';
    /** Source path or URL */
    source: string;
    /** Whether the source is writable */
    writable: boolean;
}
/**
 * Extended Time type with additional properties we use
 */
export type ExtendedTime = Time & {
    timezone?: string;
};
//# sourceMappingURL=calendar.d.ts.map