/**
 * Integration tests for the MCP server
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Calendar } from './calendar/calendar.js';
import type { CalendarSource } from './types/calendar.js';

const sampleIcal = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Test//Test//EN
X-WR-CALNAME:Integration Test Calendar
BEGIN:VEVENT
UID:integration-test-1@example.com
DTSTAMP:20240101T120000Z
DTSTART:20240115T100000Z
DTEND:20240115T110000Z
SUMMARY:Integration Test Event
DESCRIPTION:Test description
LOCATION:Test Location
END:VEVENT
BEGIN:VEVENT
UID:integration-test-2@example.com
DTSTAMP:20240101T120000Z
DTSTART:20240120T140000Z
DTEND:20240120T150000Z
SUMMARY:Another Test Event
END:VEVENT
END:VCALENDAR`;

/**
 * Test the calendar CRUD workflow as used by MCP tools
 */
describe('MCP Server Integration', () => {
  let calendar: Calendar;

  beforeEach(() => {
    const source: CalendarSource = {
      type: 'string',
      source: 'test-calendar',
      writable: true,
    };
    calendar = new Calendar(source);
    calendar.loadFromString(sampleIcal);
  });

  describe('Calendar Loading', () => {
    it('should load and expose calendar metadata', () => {
      const metadata = calendar.getMetadata();
      
      expect(metadata.name).toBe('Integration Test Calendar');
      expect(metadata.eventCount).toBe(2);
      expect(metadata.version).toBe('2.0');
    });
  });

  describe('Event Listing (list_events)', () => {
    it('should list all events', () => {
      const events = calendar.getAllEvents();
      
      expect(events).toHaveLength(2);
      expect(events[0]).toMatchObject({
        uid: expect.any(String),
        summary: expect.any(String),
        start: expect.any(String),
      });
    });
  });

  describe('Event Querying (search_events)', () => {
    it('should search events by text', () => {
      const result = calendar.queryEvents({
        searchText: 'Integration',
        expandRecurring: false,
      });
      
      expect(result.events).toHaveLength(1);
      expect(result.events[0].summary).toBe('Integration Test Event');
    });

    it('should search events by date range', () => {
      const result = calendar.queryEvents({
        startDate: '2024-01-01T00:00:00Z',
        endDate: '2024-01-16T23:59:59Z',
        expandRecurring: false,
      });
      
      expect(result.events).toHaveLength(1);
      expect(result.events[0].uid).toBe('integration-test-1@example.com');
    });

    it('should search events by location', () => {
      const result = calendar.queryEvents({
        location: 'Test Location',
        expandRecurring: false,
      });
      
      expect(result.events).toHaveLength(1);
      expect(result.events[0].location).toBe('Test Location');
    });
  });

  describe('Event Details (get_event)', () => {
    it('should get a single event by UID', () => {
      const event = calendar.getEvent('integration-test-1@example.com');
      
      expect(event).not.toBeNull();
      expect(event!.summary).toBe('Integration Test Event');
      expect(event!.description).toBe('Test description');
      expect(event!.location).toBe('Test Location');
    });

    it('should return null for non-existent event', () => {
      const event = calendar.getEvent('non-existent@example.com');
      
      expect(event).toBeNull();
    });
  });

  describe('Event Creation (create_event)', () => {
    it('should create a new event', () => {
      const newEvent = calendar.createEvent({
        summary: 'New MCP Event',
        start: '2024-02-01T09:00:00Z',
        end: '2024-02-01T10:00:00Z',
        description: 'Created via MCP',
        location: 'Virtual',
      });

      expect(newEvent.uid).toBeDefined();
      expect(newEvent.summary).toBe('New MCP Event');
      
      // Verify it's in the calendar
      const metadata = calendar.getMetadata();
      expect(metadata.eventCount).toBe(3);
    });

    it('should create an all-day event', () => {
      const newEvent = calendar.createEvent({
        summary: 'All Day via MCP',
        start: '2024-02-15',
        allDay: true,
      });

      expect(newEvent.allDay).toBe(true);
    });

    it('should create a recurring event', () => {
      const newEvent = calendar.createEvent({
        summary: 'Weekly Meeting',
        start: '2024-02-05T10:00:00Z',
        end: '2024-02-05T11:00:00Z',
        rrule: 'FREQ=WEEKLY;COUNT=10',
      });

      expect(newEvent.rrule).toContain('FREQ=WEEKLY');
    });
  });

  describe('Event Update (update_event)', () => {
    it('should update event summary', () => {
      const updated = calendar.updateEvent('integration-test-1@example.com', {
        summary: 'Updated Event Title',
      });

      expect(updated.summary).toBe('Updated Event Title');
      
      // Verify persistence
      const event = calendar.getEvent('integration-test-1@example.com');
      expect(event!.summary).toBe('Updated Event Title');
    });

    it('should update multiple properties', () => {
      const updated = calendar.updateEvent('integration-test-1@example.com', {
        summary: 'Updated Title',
        description: 'Updated description',
        location: 'New Location',
      });

      expect(updated.summary).toBe('Updated Title');
      expect(updated.description).toBe('Updated description');
      expect(updated.location).toBe('New Location');
    });

    it('should increment sequence number', () => {
      const updated = calendar.updateEvent('integration-test-1@example.com', {
        summary: 'Updated',
      });

      expect(updated.sequence).toBe(1);
    });
  });

  describe('Event Deletion (delete_event)', () => {
    it('should delete an event', () => {
      const deleted = calendar.deleteEvent('integration-test-1@example.com');
      
      expect(deleted).toBe(true);
      
      // Verify it's gone
      const event = calendar.getEvent('integration-test-1@example.com');
      expect(event).toBeNull();
      
      const metadata = calendar.getMetadata();
      expect(metadata.eventCount).toBe(1);
    });

    it('should return false for non-existent event', () => {
      const deleted = calendar.deleteEvent('non-existent@example.com');
      
      expect(deleted).toBe(false);
    });
  });

  describe('Calendar Export (export_calendar)', () => {
    it('should export calendar as valid iCal string', () => {
      const exported = calendar.toString();
      
      expect(exported).toContain('BEGIN:VCALENDAR');
      expect(exported).toContain('END:VCALENDAR');
      expect(exported).toContain('BEGIN:VEVENT');
      expect(exported).toContain('END:VEVENT');
    });

    it('should include all events in export', () => {
      const exported = calendar.toString();
      
      expect(exported).toContain('Integration Test Event');
      expect(exported).toContain('Another Test Event');
    });
  });

  describe('Full CRUD Workflow', () => {
    it('should handle a complete workflow', () => {
      // 1. List events
      let events = calendar.getAllEvents();
      expect(events).toHaveLength(2);

      // 2. Create new event
      const created = calendar.createEvent({
        summary: 'Workflow Test Event',
        start: '2024-03-01T10:00:00Z',
        end: '2024-03-01T11:00:00Z',
      });
      expect(calendar.getAllEvents()).toHaveLength(3);

      // 3. Get event details
      const fetched = calendar.getEvent(created.uid);
      expect(fetched!.summary).toBe('Workflow Test Event');

      // 4. Update event
      const updated = calendar.updateEvent(created.uid, {
        summary: 'Updated Workflow Event',
        location: 'Conference Room',
      });
      expect(updated.summary).toBe('Updated Workflow Event');

      // 5. Query events
      const result = calendar.queryEvents({
        location: 'Conference',
        expandRecurring: false,
      });
      expect(result.events).toHaveLength(1);

      // 6. Delete event
      const deleted = calendar.deleteEvent(created.uid);
      expect(deleted).toBe(true);
      expect(calendar.getAllEvents()).toHaveLength(2);

      // 7. Export calendar
      const exported = calendar.toString();
      expect(exported).toContain('BEGIN:VCALENDAR');
      expect(exported).not.toContain('Workflow Test Event');
    });
  });
});
