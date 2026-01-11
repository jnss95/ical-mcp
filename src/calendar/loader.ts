/**
 * Calendar loader - handles loading iCal data from various sources
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import { Calendar } from './calendar.js';
import type { CalendarSource } from '../types/calendar.js';

/**
 * Load a calendar from a file path
 */
export async function loadFromFile(filePath: string): Promise<Calendar> {
  const absolutePath = path.resolve(filePath);
  
  // Check if file exists
  try {
    await fs.access(absolutePath, fs.constants.R_OK);
  } catch {
    throw new Error(`Cannot access file: ${absolutePath}`);
  }

  const source: CalendarSource = {
    type: 'file',
    source: absolutePath,
    writable: await isFileWritable(absolutePath),
  };

  const calendar = new Calendar(source);
  const content = await fs.readFile(absolutePath, 'utf-8');
  calendar.loadFromString(content);

  return calendar;
}

/**
 * Load a calendar from an HTTP/HTTPS URL
 */
export async function loadFromUrl(url: string): Promise<Calendar> {
  // Validate URL
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new Error(`Invalid URL: ${url}`);
  }

  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    throw new Error(`Unsupported protocol: ${parsedUrl.protocol}. Only http and https are supported.`);
  }

  const source: CalendarSource = {
    type: 'http',
    source: url,
    writable: false, // HTTP sources are always read-only
  };

  const calendar = new Calendar(source);

  const response = await fetch(url, {
    headers: {
      'Accept': 'text/calendar, application/calendar+xml, */*',
      'User-Agent': 'iCal-MCP-Server/1.0',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch calendar: ${response.status} ${response.statusText}`);
  }

  const content = await response.text();
  
  if (!content.includes('BEGIN:VCALENDAR')) {
    throw new Error('Invalid iCal data: missing VCALENDAR component');
  }

  calendar.loadFromString(content);

  return calendar;
}

/**
 * Load a calendar from a raw iCal string
 */
export function loadFromString(icalString: string, writable: boolean = true): Calendar {
  if (!icalString.includes('BEGIN:VCALENDAR')) {
    throw new Error('Invalid iCal data: missing VCALENDAR component');
  }

  const source: CalendarSource = {
    type: 'string',
    source: 'memory',
    writable,
  };

  const calendar = new Calendar(source);
  calendar.loadFromString(icalString);

  return calendar;
}

/**
 * Load a calendar from either a file path or URL
 */
export async function loadCalendar(pathOrUrl: string): Promise<Calendar> {
  // Check if it's a URL
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    return loadFromUrl(pathOrUrl);
  }

  // Check if it's a file URL
  if (pathOrUrl.startsWith('file://')) {
    const filePath = pathOrUrl.replace(/^file:\/\//, '');
    return loadFromFile(filePath);
  }

  // Assume it's a file path
  return loadFromFile(pathOrUrl);
}

/**
 * Save a calendar back to its source
 */
export async function saveCalendar(calendar: Calendar): Promise<void> {
  const source = calendar.getSource();

  if (!source.writable) {
    throw new Error('Calendar source is read-only');
  }

  if (source.type === 'file') {
    const content = calendar.toString();
    await fs.writeFile(source.source, content, 'utf-8');
  } else if (source.type === 'http') {
    throw new Error('Cannot save to HTTP source');
  } else if (source.type === 'string') {
    // In-memory calendar, nothing to persist
    throw new Error('Cannot save in-memory calendar');
  }
}

/**
 * Create a new empty calendar file
 */
export async function createCalendarFile(
  filePath: string,
  options?: {
    name?: string;
    timezone?: string;
  }
): Promise<Calendar> {
  const absolutePath = path.resolve(filePath);

  // Check if file already exists
  try {
    await fs.access(absolutePath);
    throw new Error(`File already exists: ${absolutePath}`);
  } catch (error) {
    // File doesn't exist, which is what we want
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw error;
    }
  }

  const source: CalendarSource = {
    type: 'file',
    source: absolutePath,
    writable: true,
  };

  const calendar = new Calendar(source);

  // Set optional properties
  const icalString = buildEmptyCalendar(options?.name, options?.timezone);
  calendar.loadFromString(icalString);

  // Save to file
  await fs.writeFile(absolutePath, calendar.toString(), 'utf-8');

  return calendar;
}

/**
 * Check if a file is writable
 */
async function isFileWritable(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * Build an empty iCal calendar string
 */
function buildEmptyCalendar(name?: string, timezone?: string): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//iCal MCP Server//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  if (name) {
    lines.push(`X-WR-CALNAME:${name}`);
  }

  if (timezone) {
    lines.push(`X-WR-TIMEZONE:${timezone}`);
  }

  lines.push('END:VCALENDAR');

  return lines.join('\r\n');
}
