# iCal MCP Server

A modern Model Context Protocol (MCP) server for managing iCalendar files. This server allows AI assistants to interact with calendar data through a standardized protocol.

## Features

- **Load calendars** from:
  - Local files (`.ics`)
  - HTTP/HTTPS URLs
  - Raw iCal strings
- **Query events** with filters for:
  - Date ranges
  - Search text (summary, description, location)
  - Location
  - Recurring event expansion
- **Full CRUD operations**:
  - Create new events
  - Update existing events
  - Delete events
- **Multiple calendar support**: Load and manage multiple calendars simultaneously
- **Read-only mode**: HTTP calendars are automatically read-only

## Installation

### Using npx (recommended)

You can run the server directly without installation:

```bash
npx @jonas/ical-mcp
```

### Global Installation

```bash
npm install -g @jonas/ical-mcp
ical-mcp
```

### Local Development

```bash
git clone https://github.com/jnss95/ical-mcp.git
cd ical-mcp
npm install
npm run build
npm start
```

## Configuration

### Environment Variables

You can pre-configure calendars using environment variables:

| Variable | Description |
|----------|-------------|
| `ICAL_URL` | URL to an iCal calendar (http/https) |
| `ICAL_FILE` | Path to a local .ics file |
| `ICAL_ALIAS` | Alias for the calendar (default: "default") |
| `ICAL_CALENDARS` | JSON array for multiple calendars |

**Multiple calendars example:**
```bash
ICAL_CALENDARS='[{"alias":"work","source":"https://example.com/work.ics"},{"alias":"personal","source":"/path/to/personal.ics"}]'
```

### VS Code MCP Configuration

Add to your VS Code settings (`.vscode/mcp.json`):

```json
{
  "servers": {
    "ical": {
      "type": "stdio",
      "command": "npx",
      "args": ["@jnss95/ical-mcp"],
      "env": {
        "ICAL_URL": "https://example.com/your-calendar.ics"
      }
    }
  }
}
```

### Claude Desktop Configuration

Add to your Claude Desktop config (`~/Library/Application Support/Claude/claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "ical": {
      "command": "npx",
      "args": ["@jnss95/ical-mcp"],
      "env": {
        "ICAL_URL": "https://example.com/your-calendar.ics"
      }
    }
  }
}
```

## Available Tools

### Calendar Management

| Tool | Description |
|------|-------------|
| `load_calendar` | Load a calendar from a file path or URL |
| `create_calendar` | Create a new empty calendar file |
| `list_loaded_calendars` | List all currently loaded calendars |
| `unload_calendar` | Unload a calendar from memory |
| `export_calendar` | Export calendar as iCal string |
| `get_calendar_info` | Get metadata about a loaded calendar |

### Event Operations

| Tool | Description |
|------|-------------|
| `list_events` | List all events in a calendar |
| `search_events` | Search events with filters |
| `get_event` | Get details of a specific event |
| `create_event` | Create a new event |
| `update_event` | Update an existing event |
| `delete_event` | Delete an event |

## Tool Examples

### Load a Calendar

```json
{
  "tool": "load_calendar",
  "arguments": {
    "source": "/path/to/calendar.ics",
    "alias": "work"
  }
}
```

### Search Events

```json
{
  "tool": "search_events",
  "arguments": {
    "calendarId": "work",
    "startDate": "2024-01-01T00:00:00Z",
    "endDate": "2024-01-31T23:59:59Z",
    "searchText": "meeting",
    "expandRecurring": true
  }
}
```

### Create Event

```json
{
  "tool": "create_event",
  "arguments": {
    "calendarId": "work",
    "summary": "Team Meeting",
    "start": "2024-01-15T10:00:00Z",
    "end": "2024-01-15T11:00:00Z",
    "description": "Weekly team sync",
    "location": "Conference Room A"
  }
}
```

### Create Recurring Event

```json
{
  "tool": "create_event",
  "arguments": {
    "calendarId": "work",
    "summary": "Daily Standup",
    "start": "2024-01-15T09:00:00Z",
    "end": "2024-01-15T09:15:00Z",
    "rrule": "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR"
  }
}
```

### Update Event

```json
{
  "tool": "update_event",
  "arguments": {
    "calendarId": "work",
    "eventId": "event-uid@example.com",
    "summary": "Updated Meeting Title",
    "location": "New Location"
  }
}
```

## Development

### Running Tests

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

### Building

```bash
# Build TypeScript
npm run build

# Watch mode
npm run watch
```

## Project Structure

```
ical_mcp/
├── src/
│   ├── index.ts              # MCP server entry point
│   ├── calendar/
│   │   ├── calendar.ts       # Calendar class (CRUD operations)
│   │   ├── loader.ts         # Calendar loading utilities
│   │   └── index.ts          # Module exports
│   └── types/
│       ├── calendar.ts       # Type definitions
│       ├── ical.d.ts         # ical.js type declarations
│       └── index.ts          # Type exports
├── build/                    # Compiled JavaScript
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

## License

MIT
