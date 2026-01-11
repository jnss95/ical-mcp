/**
 * Type declarations for ical.js library
 */

declare module 'ical.js' {
  export class Component {
    constructor(jCal: unknown[] | string);
    static fromString(str: string): Component;
    name: string;
    getAllSubcomponents(name?: string): Component[];
    getFirstSubcomponent(name?: string): Component | null;
    addSubcomponent(component: Component): void;
    removeSubcomponent(component: Component): boolean;
    getFirstPropertyValue<T = unknown>(name: string): T | null;
    getFirstProperty(name: string): Property | null;
    getAllProperties(name?: string): Property[];
    addProperty(property: Property): void;
    updatePropertyWithValue(name: string, value: unknown): Property;
    removeProperty(name: string): boolean;
    toJSON(): unknown[];
    toString(): string;
  }

  export class Event {
    constructor(component?: Component, options?: { strictExceptions?: boolean; exceptions?: Component[] });
    component: Component;
    uid: string;
    summary: string;
    description: string;
    location: string;
    startDate: Time;
    endDate: Time;
    duration: Duration;
    organizer: string;
    sequence: number;
    recurrenceId: Time | null;
    isRecurring(): boolean;
    isRecurrenceException(): boolean;
    iterator(startTime?: Time): RecurExpansion;
    getOccurrenceDetails(occurrence: Time): OccurrenceDetails;
    getRecurrenceTypes(): Record<string, boolean>;
    toString(): string;
  }

  export interface OccurrenceDetails {
    recurrenceId: Time;
    item: Event;
    startDate: Time;
    endDate: Time;
  }

  export class Time {
    constructor(data?: {
      year?: number;
      month?: number;
      day?: number;
      hour?: number;
      minute?: number;
      second?: number;
      isDate?: boolean;
      timezone?: string;
    });
    static fromJSDate(date: Date, useUTC?: boolean): Time;
    static fromDateTimeString(str: string): Time;
    static fromDateString(str: string): Time;
    static fromString(str: string): Time;
    static now(): Time;
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
    isDate: boolean;
    zone: Timezone | null;
    timezone: string;
    toJSDate(): Date;
    toICALString(): string;
    toString(): string;
    toJSON(): Record<string, unknown>;
    clone(): Time;
    compare(other: Time): number;
    adjust(days: number, hours?: number, minutes?: number, seconds?: number): void;
    addDuration(duration: Duration): void;
    subtractDate(other: Time): Duration;
    dayOfWeek(): number;
    dayOfYear(): number;
    startOfWeek(weekStart?: number): Time;
    endOfWeek(weekStart?: number): Time;
    startOfMonth(): Time;
    endOfMonth(): Time;
    startOfYear(): Time;
    endOfYear(): Time;
    nthWeekDay(dayOfWeek: number, position: number): number;
    resetTo(year: number, month: number, day: number, hour: number, minute: number, second: number, timezone?: string): void;
    convertToZone(zone: Timezone): Time;
  }

  export class Duration {
    constructor(data?: {
      weeks?: number;
      days?: number;
      hours?: number;
      minutes?: number;
      seconds?: number;
      isNegative?: boolean;
    });
    static fromString(str: string): Duration;
    static fromSeconds(seconds: number): Duration;
    weeks: number;
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    isNegative: boolean;
    toICALString(): string;
    toString(): string;
    toSeconds(): number;
    clone(): Duration;
    compare(other: Duration): number;
    normalize(): void;
    reset(): void;
  }

  export class Property {
    constructor(jCal: unknown[] | string, parent?: Component);
    name: string;
    type: string;
    getFirstValue<T = unknown>(): T | null;
    getValues<T = unknown>(): T[];
    setValue(value: unknown): void;
    setValues(values: unknown[]): void;
    setParameter(name: string, value: string | string[]): void;
    getParameter(name: string): string | string[] | undefined;
    removeParameter(name: string): void;
    toICALString(): string;
    toJSON(): unknown[];
  }

  export class RecurExpansion {
    constructor(options: {
      component: Component;
      dtstart: Time;
    });
    complete: boolean;
    next(): Time | null;
    toJSON(): Record<string, unknown>;
    fromJSON(json: Record<string, unknown>): void;
  }

  export class Recur {
    constructor(data?: {
      freq?: string;
      interval?: number;
      wkst?: number;
      until?: Time;
      count?: number;
      bysecond?: number[];
      byminute?: number[];
      byhour?: number[];
      byday?: string[];
      bymonthday?: number[];
      byyearday?: number[];
      byweekno?: number[];
      bymonth?: number[];
      bysetpos?: number[];
    });
    static fromString(str: string): Recur;
    freq: string;
    interval: number;
    wkst: number;
    until: Time | null;
    count: number | null;
    bysecond: number[];
    byminute: number[];
    byhour: number[];
    byday: string[];
    bymonthday: number[];
    byyearday: number[];
    byweekno: number[];
    bymonth: number[];
    bysetpos: number[];
    toICALString(): string;
    toString(): string;
    clone(): Recur;
    isByCount(): boolean;
  }

  export class Timezone {
    constructor(data: Component | { component: Component; tzid?: string });
    static localTimezone: Timezone;
    static utcTimezone: Timezone;
    tzid: string;
    component: Component;
    expandedUntilYear: number;
    utcOffset(tt: Time): number;
    toString(): string;
  }

  export function parse(str: string): unknown[];
  export function stringify(jcal: unknown[]): string;

  export namespace design {
    const icalendar: {
      value: Record<string, unknown>;
      param: Record<string, unknown>;
      property: Record<string, unknown>;
    };
  }

  export namespace helpers {
    function updateTimezones(vcalendar: Component): Component;
  }
}
