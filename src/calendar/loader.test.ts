/**
 * Tests for the calendar loader module
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';
import { 
  loadFromFile, 
  loadFromString, 
  loadFromUrl, 
  loadCalendar,
  saveCalendar,
  createCalendarFile,
} from './loader.js';

const sampleIcal = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Test//Test//EN
BEGIN:VEVENT
UID:loader-test@example.com
DTSTAMP:20240101T120000Z
DTSTART:20240115T100000Z
DTEND:20240115T110000Z
SUMMARY:Loader Test Event
END:VEVENT
END:VCALENDAR`;

describe('Calendar Loader', () => {
  let testDir: string;

  beforeEach(async () => {
    testDir = path.join(os.tmpdir(), `ical-test-${Date.now()}`);
    await fs.mkdir(testDir, { recursive: true });
  });

  afterEach(async () => {
    try {
      await fs.rm(testDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  });

  describe('loadFromFile', () => {
    it('should load calendar from file', async () => {
      const filePath = path.join(testDir, 'test.ics');
      await fs.writeFile(filePath, sampleIcal, 'utf-8');

      const calendar = await loadFromFile(filePath);
      
      expect(calendar.getSource().type).toBe('file');
      
      const events = calendar.getAllEvents();
      expect(events).toHaveLength(1);
      expect(events[0].summary).toBe('Loader Test Event');
    });

    it('should throw error for non-existent file', async () => {
      const filePath = path.join(testDir, 'nonexistent.ics');
      
      await expect(loadFromFile(filePath)).rejects.toThrow();
    });
  });

  describe('loadFromString', () => {
    it('should load calendar from string', () => {
      const calendar = loadFromString(sampleIcal);
      
      expect(calendar.getSource().type).toBe('string');
      
      const events = calendar.getAllEvents();
      expect(events).toHaveLength(1);
    });

    it('should default to writable', () => {
      const calendar = loadFromString(sampleIcal);
      
      expect(calendar.isWritable()).toBe(true);
    });

    it('should be read-only when specified', () => {
      const calendar = loadFromString(sampleIcal, false);
      
      expect(calendar.isWritable()).toBe(false);
    });

    it('should throw error for invalid iCal data', () => {
      expect(() => loadFromString('invalid data')).toThrow('Invalid iCal data');
    });
  });

  describe('loadFromUrl', () => {
    const originalFetch = globalThis.fetch;
    
    beforeEach(() => {
      globalThis.fetch = vi.fn();
    });

    afterEach(() => {
      globalThis.fetch = originalFetch;
    });

    it('should load calendar from URL', async () => {
      vi.mocked(globalThis.fetch).mockResolvedValue({
        ok: true,
        text: () => Promise.resolve(sampleIcal),
      } as Response);

      const calendar = await loadFromUrl('https://example.com/calendar.ics');
      
      expect(calendar.getSource().type).toBe('http');
      expect(calendar.isWritable()).toBe(false);
      
      const events = calendar.getAllEvents();
      expect(events).toHaveLength(1);
    });

    it('should throw error on HTTP failure', async () => {
      vi.mocked(globalThis.fetch).mockResolvedValue({
        ok: false,
        status: 404,
        statusText: 'Not Found',
      } as Response);

      await expect(loadFromUrl('https://example.com/calendar.ics'))
        .rejects.toThrow('404');
    });

    it('should throw error on network failure', async () => {
      vi.mocked(globalThis.fetch).mockRejectedValue(new Error('Network error'));

      await expect(loadFromUrl('https://example.com/calendar.ics'))
        .rejects.toThrow('Network error');
    });

    it('should throw error for invalid URL', async () => {
      await expect(loadFromUrl('not-a-url'))
        .rejects.toThrow('Invalid URL');
    });

    it('should throw error for unsupported protocol', async () => {
      await expect(loadFromUrl('ftp://example.com/calendar.ics'))
        .rejects.toThrow('Unsupported protocol');
    });
  });

  describe('loadCalendar', () => {
    const originalFetch = globalThis.fetch;
    
    beforeEach(() => {
      globalThis.fetch = vi.fn();
    });

    afterEach(() => {
      globalThis.fetch = originalFetch;
    });

    it('should load from file path', async () => {
      const filePath = path.join(testDir, 'test.ics');
      await fs.writeFile(filePath, sampleIcal, 'utf-8');

      const calendar = await loadCalendar(filePath);
      
      expect(calendar.getAllEvents()).toHaveLength(1);
      expect(calendar.getSource().type).toBe('file');
    });

    it('should load from HTTP URL', async () => {
      vi.mocked(globalThis.fetch).mockResolvedValue({
        ok: true,
        text: () => Promise.resolve(sampleIcal),
      } as Response);

      const calendar = await loadCalendar('https://example.com/calendar.ics');
      
      expect(calendar.getAllEvents()).toHaveLength(1);
      expect(calendar.getSource().type).toBe('http');
    });

    it('should load from HTTPS URL', async () => {
      vi.mocked(globalThis.fetch).mockResolvedValue({
        ok: true,
        text: () => Promise.resolve(sampleIcal),
      } as Response);

      const calendar = await loadCalendar('http://example.com/calendar.ics');
      
      expect(calendar.getAllEvents()).toHaveLength(1);
      expect(calendar.getSource().type).toBe('http');
    });

    it('should load from file:// URL', async () => {
      const filePath = path.join(testDir, 'test.ics');
      await fs.writeFile(filePath, sampleIcal, 'utf-8');

      const calendar = await loadCalendar(`file://${filePath}`);
      
      expect(calendar.getAllEvents()).toHaveLength(1);
      expect(calendar.getSource().type).toBe('file');
    });
  });

  describe('saveCalendar', () => {
    it('should save calendar to file', async () => {
      const filePath = path.join(testDir, 'test.ics');
      await fs.writeFile(filePath, sampleIcal, 'utf-8');

      const calendar = await loadFromFile(filePath);
      
      // Modify the calendar
      calendar.createEvent({
        summary: 'New Event',
        start: '2024-03-01T10:00:00Z',
      });

      await saveCalendar(calendar);

      // Reload and verify
      const reloaded = await loadFromFile(filePath);
      const events = reloaded.getAllEvents();
      
      expect(events).toHaveLength(2);
      expect(events.some(e => e.summary === 'New Event')).toBe(true);
    });

    it('should throw error for string-based calendars', async () => {
      const calendar = loadFromString(sampleIcal, true);

      await expect(saveCalendar(calendar))
        .rejects.toThrow();
    });

    it('should throw error for read-only calendars', async () => {
      const calendar = loadFromString(sampleIcal, false);

      await expect(saveCalendar(calendar))
        .rejects.toThrow('read-only');
    });
  });

  describe('createCalendarFile', () => {
    it('should create a new calendar file', async () => {
      const filePath = path.join(testDir, 'new-calendar.ics');
      
      const calendar = await createCalendarFile(filePath, {
        name: 'My New Calendar',
        timezone: 'Europe/London',
      });

      expect(calendar.getSource().type).toBe('file');
      expect(calendar.isWritable()).toBe(true);
      
      const metadata = calendar.getMetadata();
      expect(metadata.name).toBe('My New Calendar');
      expect(metadata.timezone).toBe('Europe/London');

      // Verify file exists
      const fileExists = await fs.access(filePath)
        .then(() => true)
        .catch(() => false);
      expect(fileExists).toBe(true);
    });

    it('should create calendar with default options', async () => {
      const filePath = path.join(testDir, 'default.ics');
      
      const calendar = await createCalendarFile(filePath);

      expect(calendar.getSource().type).toBe('file');
      expect(calendar.isWritable()).toBe(true);
    });

    it('should throw error if file already exists', async () => {
      const filePath = path.join(testDir, 'existing.ics');
      await fs.writeFile(filePath, sampleIcal, 'utf-8');

      await expect(createCalendarFile(filePath))
        .rejects.toThrow('already exists');
    });
  });
});
