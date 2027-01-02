import type { BusyInterval } from "../../domain/interview-slot.ts";
import type {
  CreatedInterviewEvent,
  CreateInterviewEventInput,
  InterviewCalendarPort,
} from "../../usecase/ports.ts";
import type { AccessTokenProvider } from "./access-token-provider.ts";

export type GoogleCalendarConfig = {
  apiBaseUrl: string;
  hostCalendarIds: string[];
  eventCalendarId: string;
  timeZone: string;
};

export class GoogleCalendarRequestError extends Error {
  constructor(
    readonly operation: string,
    readonly status: number,
  ) {
    super(`Google Calendar ${operation} failed with HTTP ${status}`);
  }
}

type FreeBusyResponse = {
  calendars?: Record<string, { busy?: { start: string; end: string }[]; errors?: unknown[] }>;
};

type EventResponse = {
  id?: unknown;
  hangoutLink?: unknown;
  conferenceData?: {
    entryPoints?: { entryPointType?: unknown; uri?: unknown }[];
  };
};

const eventIdAlphabet = "0123456789abcdefghijklmnopqrstuv";

const base32HexOf = (text: string): string => {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of new TextEncoder().encode(text)) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      output += eventIdAlphabet[(value >>> bits) & 31];
    }
    value &= (1 << bits) - 1;
  }
  if (bits > 0) output += eventIdAlphabet[(value << (5 - bits)) & 31];
  return output;
};

export const eventIdFor = (requestId: string, startEpochMilliseconds: number): string =>
  `${base32HexOf(requestId)}${Math.floor(startEpochMilliseconds / 1000)}`;

const meetUrlOf = (body: EventResponse): string | null => {
  if (typeof body.hangoutLink === "string") return body.hangoutLink;
  const video = body.conferenceData?.entryPoints?.find((entryPoint) => entryPoint.entryPointType === "video");
  return typeof video?.uri === "string" ? video.uri : null;
};

export const createGoogleCalendarInterviewAdapter = (input: {
  config: GoogleCalendarConfig;
  tokens: AccessTokenProvider;
  fetchFn: typeof fetch;
}): InterviewCalendarPort => {
  const { config, tokens, fetchFn } = input;
  const eventsUrl = `${config.apiBaseUrl}/calendars/${encodeURIComponent(config.eventCalendarId)}/events`;

  const send = async (method: string, url: string, body?: unknown): Promise<Response> =>
    fetchFn(url, {
      method,
      headers: {
        Authorization: `Bearer ${await tokens.getAccessToken()}`,
        "Content-Type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  const readJson = async (operation: string, response: Response): Promise<unknown> => {
    if (!response.ok) throw new GoogleCalendarRequestError(operation, response.status);
    return response.json();
  };

  const deleteEventQuietly = async (eventId: string): Promise<void> => {
    try {
      await send("DELETE", `${eventsUrl}/${eventId}?sendUpdates=all`);
    } catch (error) {
      console.error("calendar event cleanup failed", eventId, error instanceof Error ? error.message : String(error));
    }
  };

  const readBack = async (eventId: string): Promise<CreatedInterviewEvent> => {
    const body = (await readJson("events.get", await send("GET", `${eventsUrl}/${eventId}`))) as EventResponse;
    return { calendarEventId: typeof body.id === "string" ? body.id : eventId, meetUrl: meetUrlOf(body) };
  };

  return {
    listBusyIntervals: async (fromEpochMilliseconds, toEpochMilliseconds) => {
      const body = (await readJson(
        "freeBusy",
        await send("POST", `${config.apiBaseUrl}/freeBusy`, {
          timeMin: new Date(fromEpochMilliseconds).toISOString(),
          timeMax: new Date(toEpochMilliseconds).toISOString(),
          items: config.hostCalendarIds.map((id) => ({ id })),
        }),
      )) as FreeBusyResponse;
      const busy: BusyInterval[] = [];
      for (const calendarId of config.hostCalendarIds) {
        const calendar = body.calendars?.[calendarId];
        if (calendar === undefined || (calendar.errors?.length ?? 0) > 0) {
          throw new GoogleCalendarRequestError("freeBusy calendar", 0);
        }
        for (const interval of calendar.busy ?? []) {
          busy.push({
            startEpochMilliseconds: Date.parse(interval.start),
            endEpochMilliseconds: Date.parse(interval.end),
          });
        }
      }
      return busy;
    },
    createInterviewEvent: async (event: CreateInterviewEventInput): Promise<CreatedInterviewEvent> => {
      const eventId = eventIdFor(event.requestId, event.startEpochMilliseconds);
      let response: Response;
      try {
        const body = {
          id: eventId,
          summary: event.summary,
          description: event.description,
          start: {
            dateTime: new Date(event.startEpochMilliseconds).toISOString(),
            timeZone: config.timeZone,
          },
          end: {
            dateTime: new Date(
              event.startEpochMilliseconds + event.durationMinutes * 60 * 1000,
            ).toISOString(),
            timeZone: config.timeZone,
          },
          attendees: event.attendeeEmails.map((email) => ({ email })),
          guestsCanSeeOtherGuests: true,
          extendedProperties: { private: event.privateProperties ?? {} },
          ...(event.interviewKind === "human" ? { conferenceData: {
            createRequest: {
              requestId: event.requestId,
              conferenceSolutionKey: { type: "hangoutsMeet" },
            },
          } } : {}),
        };
        response = await send("POST", `${eventsUrl}?${event.interviewKind === "human" ? "conferenceDataVersion=1&" : ""}sendUpdates=all`, body);
      } catch (error) {
        await deleteEventQuietly(eventId);
        throw error;
      }
      if (response.status === 409) return readBack(eventId);
      if (!response.ok) {
        await deleteEventQuietly(eventId);
        throw new GoogleCalendarRequestError("events.insert", response.status);
      }
      const body = (await response.json()) as EventResponse;
      return {
        calendarEventId: typeof body.id === "string" ? body.id : eventId,
        meetUrl: meetUrlOf(body),
      };
    },
  };
};
