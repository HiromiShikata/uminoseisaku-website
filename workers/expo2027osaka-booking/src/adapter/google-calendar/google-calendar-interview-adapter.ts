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

type InsertEventResponse = {
  id?: unknown;
  hangoutLink?: unknown;
  conferenceData?: {
    entryPoints?: { entryPointType?: unknown; uri?: unknown }[];
  };
};

export const createGoogleCalendarInterviewAdapter = (input: {
  config: GoogleCalendarConfig;
  tokens: AccessTokenProvider;
  fetchFn: typeof fetch;
}): InterviewCalendarPort => {
  const { config, tokens, fetchFn } = input;

  const authorizedJson = async (
    operation: string,
    url: string,
    init: { method: string; body: unknown },
  ): Promise<unknown> => {
    const response = await fetchFn(url, {
      method: init.method,
      headers: {
        Authorization: `Bearer ${await tokens.getAccessToken()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(init.body),
    });
    if (!response.ok) throw new GoogleCalendarRequestError(operation, response.status);
    return response.json();
  };

  return {
    listBusyIntervals: async (fromEpochMilliseconds, toEpochMilliseconds) => {
      const body = (await authorizedJson(
        "freeBusy",
        `${config.apiBaseUrl}/freeBusy`,
        {
          method: "POST",
          body: {
            timeMin: new Date(fromEpochMilliseconds).toISOString(),
            timeMax: new Date(toEpochMilliseconds).toISOString(),
            items: config.hostCalendarIds.map((id) => ({ id })),
          },
        },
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
      const body = (await authorizedJson(
        "events.insert",
        `${config.apiBaseUrl}/calendars/${encodeURIComponent(config.eventCalendarId)}/events?conferenceDataVersion=1&sendUpdates=all`,
        {
          method: "POST",
          body: {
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
            conferenceData: {
              createRequest: {
                requestId: event.requestId,
                conferenceSolutionKey: { type: "hangoutsMeet" },
              },
            },
          },
        },
      )) as InsertEventResponse;
      const video = body.conferenceData?.entryPoints?.find(
        (entryPoint) => entryPoint.entryPointType === "video",
      );
      const meetUrl =
        typeof body.hangoutLink === "string"
          ? body.hangoutLink
          : typeof video?.uri === "string"
            ? video.uri
            : null;
      if (typeof body.id !== "string" || meetUrl === null) {
        throw new Error("Google Calendar event response has no id or Meet link");
      }
      return { calendarEventId: body.id, meetUrl };
    },
  };
};
