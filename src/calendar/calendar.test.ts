/**
 * Tests for the Calendar class
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { Calendar } from './calendar.js';
import type { CalendarSource, CreateEventOptions } from '../types/calendar.js';

// Sample iCal data for testing
const sampleIcal = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Test//Test//EN
CALSCALE:GREGORIAN
X-WR-CALNAME:Test Calendar
X-WR-TIMEZONE:America/New_York
BEGIN:VEVENT
UID:test-event-1@example.com
DTSTAMP:20240101T120000Z
DTSTART:20240115T100000Z
DTEND:20240115T110000Z
SUMMARY:Test Meeting
DESCRIPTION:This is a test meeting
LOCATION:Conference Room A
ORGANIZER:mailto:organizer@example.com
ATTENDEE:mailto:attendee1@example.com
ATTENDEE:mailto:attendee2@example.com
CATEGORIES:Work,Meeting
STATUS:CONFIRMED
SEQUENCE:0
END:VEVENT
BEGIN:VEVENT
UID:test-event-2@example.com
DTSTAMP:20240101T120000Z
DTSTART;VALUE=DATE:20240120
DTEND;VALUE=DATE:20240121
SUMMARY:All Day Event
DESCRIPTION:This is an all-day event
END:VEVENT
BEGIN:VEVENT
UID:test-event-3@example.com
DTSTAMP:20240101T120000Z
DTSTART:20240201T090000Z
DTEND:20240201T100000Z
SUMMARY:Recurring Meeting
RRULE:FREQ=WEEKLY;COUNT=4
END:VEVENT
END:VCALENDAR`;

describe('Calendar', () => {
  let calendar: Calendar;
  let writableSource: CalendarSource;

  beforeEach(() => {
    writableSource = {
      type: 'string',
      source: 'memory',
      writable: true,
    };
    calendar = new Calendar(writableSource);
    calendar.loadFromString(sampleIcal);
  });

  describe('getMetadata', () => {
    it('should return calendar metadata', () => {
      const metadata = calendar.getMetadata();
      
      expect(metadata.name).toBe('Test Calendar');
      expect(metadata.timezone).toBe('America/New_York');
      expect(metadata.version).toBe('2.0');
      expect(metadata.eventCount).toBe(3);
    });
  });

  describe('getAllEvents', () => {
    it('should return all events in the calendar', () => {
      const events = calendar.getAllEvents();
      
      expect(events).toHaveLength(3);
      expect(events.map(e => e.uid)).toContain('test-event-1@example.com');
      expect(events.map(e => e.uid)).toContain('test-event-2@example.com');
      expect(events.map(e => e.uid)).toContain('test-event-3@example.com');
    });

    it('should parse event properties correctly', () => {
      const events = calendar.getAllEvents();
      const meeting = events.find(e => e.uid === 'test-event-1@example.com');
      
      expect(meeting).toBeDefined();
      expect(meeting!.summary).toBe('Test Meeting');
      expect(meeting!.description).toBe('This is a test meeting');
      expect(meeting!.location).toBe('Conference Room A');
      expect(meeting!.organizer).toBe('organizer@example.com');
      expect(meeting!.attendees).toContain('attendee1@example.com');
      expect(meeting!.attendees).toContain('attendee2@example.com');
      expect(meeting!.status).toBe('CONFIRMED');
      expect(meeting!.allDay).toBe(false);
    });

    it('should identify all-day events', () => {
      const events = calendar.getAllEvents();
      const allDayEvent = events.find(e => e.uid === 'test-event-2@example.com');
      
      expect(allDayEvent).toBeDefined();
      expect(allDayEvent!.allDay).toBe(true);
      expect(allDayEvent!.summary).toBe('All Day Event');
    });

    it('should identify recurring events', () => {
      const events = calendar.getAllEvents();
      const recurringEvent = events.find(e => e.uid === 'test-event-3@example.com');
      
      expect(recurringEvent).toBeDefined();
      expect(recurringEvent!.rrule).toContain('FREQ=WEEKLY');
      expect(recurringEvent!.rrule).toContain('COUNT=4');
    });
  });

  describe('getEvent', () => {
    it('should return a specific event by UID', () => {
      const event = calendar.getEvent('test-event-1@example.com');
      
      expect(event).not.toBeNull();
      expect(event!.uid).toBe('test-event-1@example.com');
      expect(event!.summary).toBe('Test Meeting');
    });

    it('should return null for non-existent event', () => {
      const event = calendar.getEvent('non-existent@example.com');
      
      expect(event).toBeNull();
    });
  });

  describe('queryEvents', () => {
    it('should filter events by date range', () => {
      const result = calendar.queryEvents({
        startDate: '2024-01-14T00:00:00Z',
        endDate: '2024-01-21T00:00:00Z',
        expandRecurring: false,
      });
      
      expect(result.events.length).toBeGreaterThan(0);
      expect(result.events.every(e => {
        const start = new Date(e.start);
        return start >= new Date('2024-01-14') && start <= new Date('2024-01-21');
      })).toBe(true);
    });

    it('should filter events by search text', () => {
      const result = calendar.queryEvents({
        searchText: 'meeting',
        expandRecurring: false,
      });
      
      expect(result.events.length).toBeGreaterThan(0);
      expect(result.events.every(e => 
        e.summary.toLowerCase().includes('meeting') ||
        e.description?.toLowerCase().includes('meeting') ||
        e.location?.toLowerCase().includes('meeting')
      )).toBe(true);
    });

    it('should filter events by location', () => {
      const result = calendar.queryEvents({
        location: 'Conference',
        expandRecurring: false,
      });
      
      expect(result.events).toHaveLength(1);
      expect(result.events[0].location).toContain('Conference Room A');
    });

    it('should support pagination', () => {
      const allEvents = calendar.queryEvents({ expandRecurring: false });
      const firstPage = calendar.queryEvents({ limit: 1, expandRecurring: false });
      const secondPage = calendar.queryEvents({ limit: 1, offset: 1, expandRecurring: false });
      
      expect(firstPage.events).toHaveLength(1);
      expect(secondPage.events).toHaveLength(1);
      expect(firstPage.hasMore).toBe(true);
      expect(firstPage.totalCount).toBe(allEvents.totalCount);
    });

    it('should expand recurring events', () => {
      const result = calendar.queryEvents({
        startDate: '2024-02-01T00:00:00Z',
        endDate: '2024-02-28T23:59:59Z',
        expandRecurring: true,
      });
      
      // Should have multiple occurrences of the recurring event
      const recurringOccurrences = result.events.filter(e => e.uid === 'test-event-3@example.com');
      expect(recurringOccurrences.length).toBeGreaterThan(1);
    });
  });

  describe('createEvent', () => {
    it('should create a new event', () => {
      const options: CreateEventOptions = {
        summary: 'New Event',
        start: '2024-03-01T14:00:00Z',
        end: '2024-03-01T15:00:00Z',
        description: 'A new test event',
        location: 'Office',
      };

      const event = calendar.createEvent(options);
      
      expect(event.uid).toBeDefined();
      expect(event.summary).toBe('New Event');
      expect(event.description).toBe('A new test event');
      expect(event.location).toBe('Office');
      
      // Verify it was added to the calendar
      const retrieved = calendar.getEvent(event.uid);
      expect(retrieved).not.toBeNull();
      expect(retrieved!.summary).toBe('New Event');
    });

    it('should create an all-day event', () => {
      const options: CreateEventOptions = {
        summary: 'All Day Test',
        start: '2024-03-15',
        allDay: true,
      };

      const event = calendar.createEvent(options);
      
      expect(event.allDay).toBe(true);
    });

    it('should create a recurring event', () => {
      const options: CreateEventOptions = {
        summary: 'Weekly Standup',
        start: '2024-03-01T09:00:00Z',
        end: '2024-03-01T09:30:00Z',
        rrule: 'FREQ=WEEKLY;BYDAY=MO,WE,FR',
      };

      const event = calendar.createEvent(options);
      
      expect(event.rrule).toContain('FREQ=WEEKLY');
      expect(event.rrule).toContain('BYDAY=MO,WE,FR');
    });

    it('should throw error for read-only calendar', () => {
      const readOnlySource: CalendarSource = {
        type: 'http',
        source: 'https://example.com/calendar.ics',
        writable: false,
      };
      const readOnlyCalendar = new Calendar(readOnlySource);
      readOnlyCalendar.loadFromString(sampleIcal);

      expect(() => {
        readOnlyCalendar.createEvent({
          summary: 'Test',
          start: '2024-03-01T10:00:00Z',
        });
      }).toThrow('read-only');
    });
  });

  describe('updateEvent', () => {
    it('should update event properties', () => {
      const event = calendar.updateEvent('test-event-1@example.com', {
        summary: 'Updated Meeting Title',
        location: 'New Location',
      });
      
      expect(event.summary).toBe('Updated Meeting Title');
      expect(event.location).toBe('New Location');
      expect(event.sequence).toBe(1); // Sequence should be incremented
      
      // Verify the update persisted
      const retrieved = calendar.getEvent('test-event-1@example.com');
      expect(retrieved!.summary).toBe('Updated Meeting Title');
    });

    it('should throw error for non-existent event', () => {
      expect(() => {
        calendar.updateEvent('non-existent@example.com', {
          summary: 'Test',
        });
      }).toThrow('not found');
    });

    it('should clear property when set to empty string', () => {
      const event = calendar.updateEvent('test-event-1@example.com', {
        location: '',
      });
      
      expect(event.location).toBe('');
    });
  });

  describe('deleteEvent', () => {
    it('should delete an existing event', () => {
      const deleted = calendar.deleteEvent('test-event-1@example.com');
      
      expect(deleted).toBe(true);
      
      // Verify event is gone
      const event = calendar.getEvent('test-event-1@example.com');
      expect(event).toBeNull();
      
      // Verify other events still exist
      const metadata = calendar.getMetadata();
      expect(metadata.eventCount).toBe(2);
    });

    it('should return false for non-existent event', () => {
      const deleted = calendar.deleteEvent('non-existent@example.com');
      
      expect(deleted).toBe(false);
    });

    it('should throw error for read-only calendar', () => {
      const readOnlySource: CalendarSource = {
        type: 'http',
        source: 'https://example.com/calendar.ics',
        writable: false,
      };
      const readOnlyCalendar = new Calendar(readOnlySource);
      readOnlyCalendar.loadFromString(sampleIcal);

      expect(() => {
        readOnlyCalendar.deleteEvent('test-event-1@example.com');
      }).toThrow('read-only');
    });
  });

  describe('toString', () => {
    it('should generate valid iCal output', () => {
      const output = calendar.toString();
      
      expect(output).toContain('BEGIN:VCALENDAR');
      expect(output).toContain('END:VCALENDAR');
      expect(output).toContain('BEGIN:VEVENT');
      expect(output).toContain('END:VEVENT');
      expect(output).toContain('Test Meeting');
    });
  });

  describe('isWritable', () => {
    it('should return true for writable calendar', () => {
      expect(calendar.isWritable()).toBe(true);
    });

    it('should return false for read-only calendar', () => {
      const readOnlySource: CalendarSource = {
        type: 'http',
        source: 'https://example.com/calendar.ics',
        writable: false,
      };
      const readOnlyCalendar = new Calendar(readOnlySource);
      
      expect(readOnlyCalendar.isWritable()).toBe(false);
    });
  });
});
