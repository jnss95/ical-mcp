/**
 * Calendar class for parsing and manipulating iCal data
 */
import type { CalendarEvent, CalendarMetadata, CreateEventOptions, UpdateEventOptions, QueryEventsOptions, QueryResult, CalendarSource } from '../types/calendar.js';
/**
 * Manages calendar operations including parsing, querying, and modifying events
 */
export declare class Calendar {
    private vcalendar;
    private source;
    constructor(source: CalendarSource);
    /**
     * Load and parse iCal data from a string
     */
    loadFromString(icalString: string): void;
    /**
     * Get the raw iCal string representation
     */
    toString(): string;
    /**
     * Get calendar metadata
     */
    getMetadata(): CalendarMetadata;
    /**
     * Get all events in the calendar
     */
    getAllEvents(): CalendarEvent[];
    /**
     * Get a single event by UID
     */
    getEvent(uid: string): CalendarEvent | null;
    /**
     * Query events with various filters
     */
    queryEvents(options?: QueryEventsOptions): QueryResult;
    /**
     * Create a new event
     */
    createEvent(options: CreateEventOptions): CalendarEvent;
    /**
     * Update an existing event
     */
    updateEvent(uid: string, options: UpdateEventOptions): CalendarEvent;
    /**
     * Delete an event by UID
     */
    deleteEvent(uid: string): boolean;
    /**
     * Get the calendar source configuration
     */
    getSource(): CalendarSource;
    /**
     * Check if the calendar is writable
     */
    isWritable(): boolean;
    /**
     * Parse a VEVENT component into a CalendarEvent
     */
    private parseVEvent;
    /**
     * Parse a date/time string into an ICAL.Time
     */
    private parseDateTime;
    /**
     * Expand recurring events within a date range
     */
    private expandRecurringEvents;
}
//# sourceMappingURL=calendar.d.ts.map