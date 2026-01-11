#!/usr/bin/env node
/**
 * iCal MCP Server - Main entry point
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { loadCalendar, saveCalendar } from './calendar/index.js';
// Store loaded calendars in memory
const calendars = new Map();
/**
 * Create and configure the MCP server
 */
export function createServer() {
    const server = new McpServer({
        name: 'ical-mcp',
        version: '1.0.0',
    });
    // Register all tools
    registerTools(server);
    return server;
}
/**
 * Register all calendar tools with the MCP server
 */
function registerTools(server) {
    // Tool: List Loaded Calendars
    server.tool('list_calendars', 'List all currently loaded calendars.', {}, async () => {
        const calendarList = Array.from(calendars.entries()).map(([id, calendar]) => ({
            id,
            metadata: calendar.getMetadata(),
            source: {
                type: calendar.getSource().type,
                writable: calendar.getSource().writable,
            },
        }));
        return {
            content: [
                {
                    type: 'text',
                    text: JSON.stringify({
                        success: true,
                        calendars: calendarList,
                        count: calendarList.length,
                    }, null, 2),
                },
            ],
        };
    });
    // Tool: Get Calendar Info
    server.tool('get_calendar_info', 'Get metadata and information about a loaded calendar.', {
        calendarId: z.string().describe('The calendar identifier'),
    }, async (args) => {
        const calendar = calendars.get(args.calendarId);
        if (!calendar) {
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: false,
                            error: `Calendar "${args.calendarId}" not found. Use list_calendars to see available calendars.`,
                        }, null, 2),
                    },
                ],
                isError: true,
            };
        }
        const metadata = calendar.getMetadata();
        const source = calendar.getSource();
        return {
            content: [
                {
                    type: 'text',
                    text: JSON.stringify({
                        success: true,
                        calendarId: args.calendarId,
                        metadata,
                        source: {
                            type: source.type,
                            writable: source.writable,
                        },
                    }, null, 2),
                },
            ],
        };
    });
    // Tool: List Events
    server.tool('list_events', 'List all events in a calendar, optionally filtered by date range.', {
        calendarId: z.string().describe('The calendar identifier'),
        startDate: z.string().optional().describe('Start of date range (ISO 8601 format, e.g., "2024-01-01")'),
        endDate: z.string().optional().describe('End of date range (ISO 8601 format, e.g., "2024-12-31")'),
        limit: z.number().optional().describe('Maximum number of events to return'),
        offset: z.number().optional().describe('Number of events to skip (for pagination)'),
        expandRecurring: z.boolean().optional().describe('Expand recurring events into individual occurrences (default: true)'),
    }, async (args) => {
        const calendar = calendars.get(args.calendarId);
        if (!calendar) {
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: false,
                            error: `Calendar "${args.calendarId}" not found`,
                        }, null, 2),
                    },
                ],
                isError: true,
            };
        }
        const options = {
            startDate: args.startDate,
            endDate: args.endDate,
            limit: args.limit,
            offset: args.offset,
            expandRecurring: args.expandRecurring ?? true,
        };
        const result = calendar.queryEvents(options);
        return {
            content: [
                {
                    type: 'text',
                    text: JSON.stringify({
                        success: true,
                        ...result,
                    }, null, 2),
                },
            ],
        };
    });
    // Tool: Search Events
    server.tool('search_events', 'Search for events matching specified criteria.', {
        calendarId: z.string().describe('The calendar identifier'),
        searchText: z.string().optional().describe('Text to search for in summary, description, and location'),
        location: z.string().optional().describe('Filter by location'),
        organizer: z.string().optional().describe('Filter by organizer'),
        categories: z.array(z.string()).optional().describe('Filter by categories'),
        startDate: z.string().optional().describe('Start of date range (ISO 8601)'),
        endDate: z.string().optional().describe('End of date range (ISO 8601)'),
        limit: z.number().optional().describe('Maximum number of results'),
    }, async (args) => {
        const calendar = calendars.get(args.calendarId);
        if (!calendar) {
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: false,
                            error: `Calendar "${args.calendarId}" not found`,
                        }, null, 2),
                    },
                ],
                isError: true,
            };
        }
        const options = {
            searchText: args.searchText,
            location: args.location,
            organizer: args.organizer,
            categories: args.categories,
            startDate: args.startDate,
            endDate: args.endDate,
            limit: args.limit,
            expandRecurring: true,
        };
        const result = calendar.queryEvents(options);
        return {
            content: [
                {
                    type: 'text',
                    text: JSON.stringify({
                        success: true,
                        ...result,
                    }, null, 2),
                },
            ],
        };
    });
    // Tool: Get Event
    server.tool('get_event', 'Get detailed information about a specific event by its UID.', {
        calendarId: z.string().describe('The calendar identifier'),
        eventId: z.string().describe('The event UID'),
    }, async (args) => {
        const calendar = calendars.get(args.calendarId);
        if (!calendar) {
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: false,
                            error: `Calendar "${args.calendarId}" not found`,
                        }, null, 2),
                    },
                ],
                isError: true,
            };
        }
        const event = calendar.getEvent(args.eventId);
        if (!event) {
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: false,
                            error: `Event "${args.eventId}" not found`,
                        }, null, 2),
                    },
                ],
                isError: true,
            };
        }
        return {
            content: [
                {
                    type: 'text',
                    text: JSON.stringify({
                        success: true,
                        event,
                    }, null, 2),
                },
            ],
        };
    });
    // Tool: Create Event
    server.tool('create_event', 'Create a new event in the calendar.', {
        calendarId: z.string().describe('The calendar identifier'),
        summary: z.string().describe('Event title/summary'),
        start: z.string().describe('Start date/time (ISO 8601 format, e.g., "2024-01-15T10:00:00")'),
        end: z.string().optional().describe('End date/time (ISO 8601 format). If not provided, defaults to start + 1 hour'),
        description: z.string().optional().describe('Event description'),
        location: z.string().optional().describe('Event location'),
        allDay: z.boolean().optional().describe('Whether this is an all-day event'),
        rrule: z.string().optional().describe('Recurrence rule (e.g., "FREQ=WEEKLY;COUNT=10")'),
        organizer: z.string().optional().describe('Organizer email'),
        attendees: z.array(z.string()).optional().describe('List of attendee emails'),
        url: z.string().optional().describe('Event URL'),
        categories: z.array(z.string()).optional().describe('Event categories'),
        status: z.enum(['CONFIRMED', 'TENTATIVE', 'CANCELLED']).optional().describe('Event status'),
    }, async (args) => {
        const calendar = calendars.get(args.calendarId);
        if (!calendar) {
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: false,
                            error: `Calendar "${args.calendarId}" not found`,
                        }, null, 2),
                    },
                ],
                isError: true,
            };
        }
        if (!calendar.isWritable()) {
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: false,
                            error: 'Calendar is read-only',
                        }, null, 2),
                    },
                ],
                isError: true,
            };
        }
        try {
            const options = {
                summary: args.summary,
                start: args.start,
                end: args.end,
                description: args.description,
                location: args.location,
                allDay: args.allDay,
                rrule: args.rrule,
                organizer: args.organizer,
                attendees: args.attendees,
                url: args.url,
                categories: args.categories,
                status: args.status,
            };
            const event = calendar.createEvent(options);
            // Save changes if this is a file-based calendar
            const source = calendar.getSource();
            if (source.type === 'file') {
                await saveCalendar(calendar);
            }
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: true,
                            message: 'Event created successfully',
                            event,
                        }, null, 2),
                    },
                ],
            };
        }
        catch (error) {
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: false,
                            error: error instanceof Error ? error.message : 'Unknown error',
                        }, null, 2),
                    },
                ],
                isError: true,
            };
        }
    });
    // Tool: Update Event
    server.tool('update_event', 'Update an existing event.', {
        calendarId: z.string().describe('The calendar identifier'),
        eventId: z.string().describe('The event UID to update'),
        summary: z.string().optional().describe('New event title/summary'),
        start: z.string().optional().describe('New start date/time (ISO 8601 format)'),
        end: z.string().optional().describe('New end date/time (ISO 8601 format)'),
        description: z.string().optional().describe('New event description'),
        location: z.string().optional().describe('New event location'),
        allDay: z.boolean().optional().describe('Whether this is an all-day event'),
        rrule: z.string().optional().describe('New recurrence rule'),
        organizer: z.string().optional().describe('New organizer email'),
        attendees: z.array(z.string()).optional().describe('New list of attendee emails'),
        url: z.string().optional().describe('New event URL'),
        categories: z.array(z.string()).optional().describe('New event categories'),
        status: z.enum(['CONFIRMED', 'TENTATIVE', 'CANCELLED']).optional().describe('New event status'),
    }, async (args) => {
        const calendar = calendars.get(args.calendarId);
        if (!calendar) {
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: false,
                            error: `Calendar "${args.calendarId}" not found`,
                        }, null, 2),
                    },
                ],
                isError: true,
            };
        }
        if (!calendar.isWritable()) {
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: false,
                            error: 'Calendar is read-only',
                        }, null, 2),
                    },
                ],
                isError: true,
            };
        }
        try {
            const options = {
                summary: args.summary,
                start: args.start,
                end: args.end,
                description: args.description,
                location: args.location,
                allDay: args.allDay,
                rrule: args.rrule,
                organizer: args.organizer,
                attendees: args.attendees,
                url: args.url,
                categories: args.categories,
                status: args.status,
            };
            const event = calendar.updateEvent(args.eventId, options);
            // Save changes if this is a file-based calendar
            const source = calendar.getSource();
            if (source.type === 'file') {
                await saveCalendar(calendar);
            }
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: true,
                            message: 'Event updated successfully',
                            event,
                        }, null, 2),
                    },
                ],
            };
        }
        catch (error) {
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: false,
                            error: error instanceof Error ? error.message : 'Unknown error',
                        }, null, 2),
                    },
                ],
                isError: true,
            };
        }
    });
    // Tool: Delete Event
    server.tool('delete_event', 'Delete an event from the calendar.', {
        calendarId: z.string().describe('The calendar identifier'),
        eventId: z.string().describe('The event UID to delete'),
    }, async (args) => {
        const calendar = calendars.get(args.calendarId);
        if (!calendar) {
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: false,
                            error: `Calendar "${args.calendarId}" not found`,
                        }, null, 2),
                    },
                ],
                isError: true,
            };
        }
        if (!calendar.isWritable()) {
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: false,
                            error: 'Calendar is read-only',
                        }, null, 2),
                    },
                ],
                isError: true,
            };
        }
        try {
            const deleted = calendar.deleteEvent(args.eventId);
            if (!deleted) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify({
                                success: false,
                                error: `Event "${args.eventId}" not found`,
                            }, null, 2),
                        },
                    ],
                    isError: true,
                };
            }
            // Save changes if this is a file-based calendar
            const source = calendar.getSource();
            if (source.type === 'file') {
                await saveCalendar(calendar);
            }
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: true,
                            message: 'Event deleted successfully',
                            eventId: args.eventId,
                        }, null, 2),
                    },
                ],
            };
        }
        catch (error) {
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            success: false,
                            error: error instanceof Error ? error.message : 'Unknown error',
                        }, null, 2),
                    },
                ],
                isError: true,
            };
        }
    });
}
/**
 * Load calendars from environment variables
 * Format: CALENDAR_LINK for single calendar (id defaults to "default")
 *         CALENDAR_LINK_{id} for multiple calendars with custom IDs
 * Example:
 *   CALENDAR_LINK=https://example.com/calendar.ics (id: "default")
 *   CALENDAR_LINK_work=https://example.com/work.ics (id: "work")
 *   CALENDAR_LINK_personal=/path/to/personal.ics (id: "personal")
 */
async function loadCalendarsFromEnv() {
    const prefix = 'CALENDAR_LINK';
    const env = process.env;
    for (const [key, value] of Object.entries(env)) {
        if (!value)
            continue;
        // Match CALENDAR_LINK or CALENDAR_LINK_{id}
        if (key === prefix) {
            // Single calendar without suffix - use "default" as id
            try {
                const calendar = await loadCalendar(value);
                calendars.set('default', calendar);
                console.error(`Loaded calendar "default" from ${value}`);
            }
            catch (error) {
                console.error(`Failed to load calendar from ${key}: ${error}`);
            }
        }
        else if (key.startsWith(prefix + '_')) {
            // Calendar with custom id - extract id from key
            const calendarId = key.substring(prefix.length + 1).toLowerCase();
            try {
                const calendar = await loadCalendar(value);
                calendars.set(calendarId, calendar);
                console.error(`Loaded calendar "${calendarId}" from ${value}`);
            }
            catch (error) {
                console.error(`Failed to load calendar "${calendarId}" from ${key}: ${error}`);
            }
        }
    }
    if (calendars.size === 0) {
        console.error('Warning: No calendars loaded. Set CALENDAR_LINK or CALENDAR_LINK_{id} environment variables.');
    }
}
/**
 * Main function to run the MCP server
 */
async function main() {
    // Load any calendars configured via environment variables
    await loadCalendarsFromEnv();
    const server = createServer();
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error('iCal MCP Server running on stdio');
}
// Run the server
main().catch((error) => {
    console.error('Fatal error in main():', error);
    process.exit(1);
});
// Export for testing
export { calendars };
//# sourceMappingURL=index.js.map