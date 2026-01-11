/**
 * Calendar class for parsing and manipulating iCal data
 */
import ICAL from 'ical.js';
import { v4 as uuidv4 } from 'uuid';
/**
 * Manages calendar operations including parsing, querying, and modifying events
 */
export class Calendar {
    vcalendar;
    source;
    constructor(source) {
        this.source = source;
        this.vcalendar = new ICAL.Component(['vcalendar', [], []]);
        this.vcalendar.updatePropertyWithValue('prodid', '-//iCal MCP Server//EN');
        this.vcalendar.updatePropertyWithValue('version', '2.0');
        this.vcalendar.updatePropertyWithValue('calscale', 'GREGORIAN');
    }
    /**
     * Load and parse iCal data from a string
     */
    loadFromString(icalString) {
        const jcalData = ICAL.parse(icalString);
        this.vcalendar = new ICAL.Component(jcalData);
    }
    /**
     * Get the raw iCal string representation
     */
    toString() {
        return this.vcalendar.toString();
    }
    /**
     * Get calendar metadata
     */
    getMetadata() {
        const events = this.vcalendar.getAllSubcomponents('vevent');
        return {
            name: this.vcalendar.getFirstPropertyValue('x-wr-calname') ?? undefined,
            description: this.vcalendar.getFirstPropertyValue('x-wr-caldesc') ?? undefined,
            timezone: this.vcalendar.getFirstPropertyValue('x-wr-timezone') ?? undefined,
            prodId: this.vcalendar.getFirstPropertyValue('prodid') ?? undefined,
            version: this.vcalendar.getFirstPropertyValue('version') ?? undefined,
            method: this.vcalendar.getFirstPropertyValue('method') ?? undefined,
            eventCount: events.length,
        };
    }
    /**
     * Get all events in the calendar
     */
    getAllEvents() {
        const vevents = this.vcalendar.getAllSubcomponents('vevent');
        return vevents.map((vevent) => this.parseVEvent(vevent));
    }
    /**
     * Get a single event by UID
     */
    getEvent(uid) {
        const vevents = this.vcalendar.getAllSubcomponents('vevent');
        const vevent = vevents.find((v) => {
            const event = new ICAL.Event(v);
            return event.uid === uid;
        });
        if (!vevent) {
            return null;
        }
        return this.parseVEvent(vevent);
    }
    /**
     * Query events with various filters
     */
    queryEvents(options = {}) {
        const { startDate, endDate, searchText, location, organizer, categories, expandRecurring = true, limit, offset = 0, } = options;
        let events = this.getAllEvents();
        // If we need to expand recurring events within a date range
        if (expandRecurring && (startDate || endDate)) {
            events = this.expandRecurringEvents(events, startDate ? new Date(startDate) : undefined, endDate ? new Date(endDate) : undefined);
        }
        // Apply filters
        if (startDate) {
            const start = new Date(startDate);
            events = events.filter((e) => new Date(e.start) >= start);
        }
        if (endDate) {
            const end = new Date(endDate);
            events = events.filter((e) => new Date(e.start) <= end);
        }
        if (searchText) {
            const search = searchText.toLowerCase();
            events = events.filter((e) => e.summary?.toLowerCase().includes(search) ||
                e.description?.toLowerCase().includes(search) ||
                e.location?.toLowerCase().includes(search));
        }
        if (location) {
            const loc = location.toLowerCase();
            events = events.filter((e) => e.location?.toLowerCase().includes(loc));
        }
        if (organizer) {
            const org = organizer.toLowerCase();
            events = events.filter((e) => e.organizer?.toLowerCase().includes(org));
        }
        if (categories && categories.length > 0) {
            events = events.filter((e) => e.categories?.some((cat) => categories.some((c) => c.toLowerCase() === cat.toLowerCase())));
        }
        // Sort by start date
        events.sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
        const totalCount = events.length;
        // Apply pagination
        if (offset > 0) {
            events = events.slice(offset);
        }
        if (limit !== undefined && limit > 0) {
            events = events.slice(0, limit);
        }
        return {
            events,
            totalCount,
            hasMore: offset + events.length < totalCount,
        };
    }
    /**
     * Create a new event
     */
    createEvent(options) {
        if (!this.source.writable) {
            throw new Error('Calendar source is read-only');
        }
        const uid = uuidv4();
        const vevent = new ICAL.Component('vevent');
        const now = ICAL.Time.now();
        // Required properties
        vevent.updatePropertyWithValue('uid', uid);
        vevent.updatePropertyWithValue('dtstamp', now);
        vevent.updatePropertyWithValue('created', now);
        vevent.updatePropertyWithValue('last-modified', now);
        vevent.updatePropertyWithValue('summary', options.summary);
        vevent.updatePropertyWithValue('sequence', 0);
        // Start time
        const startTime = this.parseDateTime(options.start, options.allDay);
        vevent.updatePropertyWithValue('dtstart', startTime);
        // End time
        if (options.end) {
            const endTime = this.parseDateTime(options.end, options.allDay);
            vevent.updatePropertyWithValue('dtend', endTime);
        }
        else if (options.allDay) {
            // For all-day events without end, set end to next day
            const endTime = startTime.clone();
            endTime.adjust(1, 0, 0, 0);
            vevent.updatePropertyWithValue('dtend', endTime);
        }
        else {
            // Default to 1 hour duration
            const endTime = startTime.clone();
            endTime.adjust(0, 1, 0, 0);
            vevent.updatePropertyWithValue('dtend', endTime);
        }
        // Optional properties
        if (options.description) {
            vevent.updatePropertyWithValue('description', options.description);
        }
        if (options.location) {
            vevent.updatePropertyWithValue('location', options.location);
        }
        if (options.rrule) {
            const recur = ICAL.Recur.fromString(options.rrule);
            vevent.updatePropertyWithValue('rrule', recur);
        }
        if (options.organizer) {
            const prop = new ICAL.Property('organizer');
            prop.setValue(`mailto:${options.organizer}`);
            vevent.addProperty(prop);
        }
        if (options.attendees && options.attendees.length > 0) {
            for (const attendee of options.attendees) {
                const prop = new ICAL.Property('attendee');
                prop.setValue(`mailto:${attendee}`);
                vevent.addProperty(prop);
            }
        }
        if (options.url) {
            vevent.updatePropertyWithValue('url', options.url);
        }
        if (options.categories && options.categories.length > 0) {
            vevent.updatePropertyWithValue('categories', options.categories.join(','));
        }
        if (options.status) {
            vevent.updatePropertyWithValue('status', options.status);
        }
        if (options.transparency) {
            vevent.updatePropertyWithValue('transp', options.transparency);
        }
        this.vcalendar.addSubcomponent(vevent);
        return this.parseVEvent(vevent);
    }
    /**
     * Update an existing event
     */
    updateEvent(uid, options) {
        if (!this.source.writable) {
            throw new Error('Calendar source is read-only');
        }
        const vevents = this.vcalendar.getAllSubcomponents('vevent');
        const veventIndex = vevents.findIndex((v) => {
            const event = new ICAL.Event(v);
            return event.uid === uid;
        });
        if (veventIndex === -1) {
            throw new Error(`Event with UID ${uid} not found`);
        }
        const vevent = vevents[veventIndex];
        const now = ICAL.Time.now();
        // Update last-modified timestamp
        vevent.updatePropertyWithValue('last-modified', now);
        // Increment sequence number
        const event = new ICAL.Event(vevent);
        vevent.updatePropertyWithValue('sequence', event.sequence + 1);
        // Update provided properties
        if (options.summary !== undefined) {
            vevent.updatePropertyWithValue('summary', options.summary);
        }
        if (options.start !== undefined) {
            const startTime = this.parseDateTime(options.start, options.allDay);
            vevent.updatePropertyWithValue('dtstart', startTime);
        }
        if (options.end !== undefined) {
            const endTime = this.parseDateTime(options.end, options.allDay);
            vevent.updatePropertyWithValue('dtend', endTime);
        }
        if (options.description !== undefined) {
            if (options.description) {
                vevent.updatePropertyWithValue('description', options.description);
            }
            else {
                vevent.removeProperty('description');
            }
        }
        if (options.location !== undefined) {
            if (options.location) {
                vevent.updatePropertyWithValue('location', options.location);
            }
            else {
                vevent.removeProperty('location');
            }
        }
        if (options.rrule !== undefined) {
            if (options.rrule) {
                const recur = ICAL.Recur.fromString(options.rrule);
                vevent.updatePropertyWithValue('rrule', recur);
            }
            else {
                vevent.removeProperty('rrule');
            }
        }
        if (options.organizer !== undefined) {
            vevent.removeProperty('organizer');
            if (options.organizer) {
                const prop = new ICAL.Property('organizer');
                prop.setValue(`mailto:${options.organizer}`);
                vevent.addProperty(prop);
            }
        }
        if (options.attendees !== undefined) {
            // Remove all existing attendees
            const existingAttendees = vevent.getAllProperties('attendee');
            for (const prop of existingAttendees) {
                vevent.removeProperty(prop.name);
            }
            // Add new attendees
            if (options.attendees && options.attendees.length > 0) {
                for (const attendee of options.attendees) {
                    const prop = new ICAL.Property('attendee');
                    prop.setValue(`mailto:${attendee}`);
                    vevent.addProperty(prop);
                }
            }
        }
        if (options.url !== undefined) {
            if (options.url) {
                vevent.updatePropertyWithValue('url', options.url);
            }
            else {
                vevent.removeProperty('url');
            }
        }
        if (options.categories !== undefined) {
            if (options.categories && options.categories.length > 0) {
                vevent.updatePropertyWithValue('categories', options.categories.join(','));
            }
            else {
                vevent.removeProperty('categories');
            }
        }
        if (options.status !== undefined) {
            if (options.status) {
                vevent.updatePropertyWithValue('status', options.status);
            }
            else {
                vevent.removeProperty('status');
            }
        }
        if (options.transparency !== undefined) {
            if (options.transparency) {
                vevent.updatePropertyWithValue('transp', options.transparency);
            }
            else {
                vevent.removeProperty('transp');
            }
        }
        return this.parseVEvent(vevent);
    }
    /**
     * Delete an event by UID
     */
    deleteEvent(uid) {
        if (!this.source.writable) {
            throw new Error('Calendar source is read-only');
        }
        const vevents = this.vcalendar.getAllSubcomponents('vevent');
        const vevent = vevents.find((v) => {
            const event = new ICAL.Event(v);
            return event.uid === uid;
        });
        if (!vevent) {
            return false;
        }
        return this.vcalendar.removeSubcomponent(vevent);
    }
    /**
     * Get the calendar source configuration
     */
    getSource() {
        return { ...this.source };
    }
    /**
     * Check if the calendar is writable
     */
    isWritable() {
        return this.source.writable;
    }
    /**
     * Parse a VEVENT component into a CalendarEvent
     */
    parseVEvent(vevent) {
        const event = new ICAL.Event(vevent);
        const startDate = event.startDate;
        const endDate = event.endDate;
        const isAllDay = startDate?.isDate ?? false;
        // Get attendees
        const attendeeProps = vevent.getAllProperties('attendee');
        const attendees = attendeeProps.map((prop) => {
            const value = prop.getFirstValue();
            return value?.replace(/^mailto:/i, '') ?? '';
        }).filter(Boolean);
        // Get categories
        const categoriesValue = vevent.getFirstPropertyValue('categories');
        const categories = categoriesValue ? categoriesValue.split(',').map((c) => c.trim()) : undefined;
        // Get RRULE
        const rruleProp = vevent.getFirstProperty('rrule');
        const rrule = rruleProp ? rruleProp.getFirstValue()?.toString() : undefined;
        // Get organizer
        const organizerProp = vevent.getFirstProperty('organizer');
        const organizerValue = organizerProp?.getFirstValue();
        const organizer = organizerValue?.replace(/^mailto:/i, '');
        // Get timestamps
        const created = vevent.getFirstPropertyValue('created');
        const lastModified = vevent.getFirstPropertyValue('last-modified');
        return {
            uid: event.uid,
            summary: event.summary ?? '',
            description: event.description ?? '',
            location: event.location ?? '',
            start: startDate?.toJSDate().toISOString() ?? '',
            end: endDate?.toJSDate().toISOString() ?? '',
            allDay: isAllDay,
            organizer,
            attendees: attendees.length > 0 ? attendees : undefined,
            rrule,
            status: vevent.getFirstPropertyValue('status') ?? undefined,
            transparency: vevent.getFirstPropertyValue('transp') ?? undefined,
            categories,
            url: vevent.getFirstPropertyValue('url') ?? undefined,
            created: created?.toJSDate().toISOString(),
            lastModified: lastModified?.toJSDate().toISOString(),
            sequence: event.sequence,
        };
    }
    /**
     * Parse a date/time string into an ICAL.Time
     */
    parseDateTime(dateStr, allDay) {
        const date = new Date(dateStr);
        const time = ICAL.Time.fromJSDate(date, true);
        if (allDay) {
            time.isDate = true;
            time.hour = 0;
            time.minute = 0;
            time.second = 0;
        }
        return time;
    }
    /**
     * Expand recurring events within a date range
     */
    expandRecurringEvents(events, startDate, endDate) {
        const result = [];
        const rangeStart = startDate ?? new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
        const rangeEnd = endDate ?? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
        for (const event of events) {
            if (!event.rrule) {
                // Non-recurring event
                result.push(event);
            }
            else {
                // Get the original VEVENT component
                const vevents = this.vcalendar.getAllSubcomponents('vevent');
                const vevent = vevents.find((v) => {
                    const e = new ICAL.Event(v);
                    return e.uid === event.uid;
                });
                if (!vevent) {
                    result.push(event);
                    continue;
                }
                const icalEvent = new ICAL.Event(vevent);
                try {
                    const iterator = icalEvent.iterator(icalEvent.startDate);
                    let occurrence;
                    let count = 0;
                    const maxOccurrences = 500; // Limit to prevent infinite loops
                    while ((occurrence = iterator.next()) && count < maxOccurrences) {
                        const occurrenceDate = occurrence.toJSDate();
                        if (occurrenceDate > rangeEnd) {
                            break;
                        }
                        if (occurrenceDate >= rangeStart) {
                            const details = icalEvent.getOccurrenceDetails(occurrence);
                            result.push({
                                ...event,
                                start: details.startDate.toJSDate().toISOString(),
                                end: details.endDate.toJSDate().toISOString(),
                            });
                        }
                        count++;
                    }
                }
                catch {
                    // If expansion fails, just include the original event
                    result.push(event);
                }
            }
        }
        return result;
    }
}
//# sourceMappingURL=calendar.js.map