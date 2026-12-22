import MsgType from "@constants/messageTypes";
import {
  getCreatedNotesForDay,
  getModifiedNotesForDay,
} from "../search/GetNotesForDay";
import moment from "moment";
import handlePanelMessage from "../PanelMessageHandler";
import joplin from "api";
import Note from "@constants/Note";
import NoteSearchTypes from "@constants/NoteSearchTypes";
import {
  getMonthCreatedNoteStatistics,
  getMonthModifiedNoteStatistics,
} from "../search/GetMonthStatistics";
import MonthStatistics from "@constants/MonthStatistics";
import { result } from "lodash";
import {
  getNearestDayWithCreatedNote,
  getNearestDayWithModifiedNote,
} from "../search/GetNearestDayWithNote";
import { triggerAllSettingsCallbacks } from "../../settings";

jest.mock(
  "api",
  () => ({
    commands: {
      execute: jest.fn(),
    },
    settings: {
      value: jest.fn(),
    },
    workspace: {
      selectedNote: jest.fn(),
    },
  }),
  { virtual: true }
);
const mockedJoplin = jest.mocked(joplin);

jest.mock("../search/GetNotesForDay");
const mockedGetCreatedNotesForDay = jest.mocked(getCreatedNotesForDay);
const mockedGetModifiedNotesForDay = jest.mocked(getModifiedNotesForDay);

jest.mock("../search/GetMonthStatistics");
const mockedGetMonthCreatedNoteStatistics = jest.mocked(
  getMonthCreatedNoteStatistics
);
const mockedGetMonthModifiedNoteStatistics = jest.mocked(
  getMonthModifiedNoteStatistics
);

jest.mock("../search/GetNearestDayWithNote");
const mockedGetNearestDayWithCreatedNote = jest.mocked(
  getNearestDayWithCreatedNote
);
const mockedGetNearestDayWithModifiedNote = jest.mocked(
  getNearestDayWithModifiedNote
);

jest.mock("../../settings");
const mockedTriggerAllSettingsCallbacks = jest.mocked(
  triggerAllSettingsCallbacks
);

describe("PanelMessageHandler", () => {
  const mockNote1: Note = {
    id: "TestId",
    parent_id: "TestNoteBook",
    title: "TestTitle",
    createdTime: "1970-01-01T00:00:00.000Z",
    updatedTime: "1970-01-01T00:00:00.000Z",
  };
  const currentDate = moment().toISOString();

  it("handles get notes with no note search type", async () => {
    const msg = {
      type: MsgType.GetNotes,
      currentDate: currentDate,
    };

    mockedGetCreatedNotesForDay.mockResolvedValue([mockNote1]);

    await handlePanelMessage(msg);

    expect(getCreatedNotesForDay).toHaveBeenCalled();
  });

  it("handles get notes with multiple note search type", async () => {
    const msg = {
      type: MsgType.GetNotes,
      currentDate: currentDate,
      noteSearchTypes: [NoteSearchTypes.Created, NoteSearchTypes.Modified],
    };

    mockedGetCreatedNotesForDay.mockResolvedValue([mockNote1]);
    mockedGetModifiedNotesForDay.mockResolvedValue([mockNote1]);

    await handlePanelMessage(msg);

    expect(getCreatedNotesForDay).toHaveBeenCalled();
    expect(getModifiedNotesForDay).toHaveBeenCalled();
  });

  it("handles get month statistics with no note search type", async () => {
    const msg = {
      type: MsgType.GetMonthStatistics,
      date: currentDate,
    };

    mockedGetMonthCreatedNoteStatistics.mockResolvedValue({
      notesPerDay: {
        "01-01-1999": 1,
      },
    });

    const result: MonthStatistics = await handlePanelMessage(msg);

    expect(result).toStrictEqual({
      notesPerDay: {
        "01-01-1999": 1,
      },
    });
  });

  it("handles get month statistics with multiple note search type", async () => {
    const msg = {
      type: MsgType.GetMonthStatistics,
      date: currentDate,
      noteSearchTypes: [NoteSearchTypes.Created, NoteSearchTypes.Modified],
    };

    mockedGetMonthCreatedNoteStatistics.mockResolvedValue({
      notesPerDay: {
        "01-01-1999": 1,
      },
    });

    mockedGetMonthModifiedNoteStatistics.mockResolvedValue({
      notesPerDay: {
        "01-01-1999": 1,
      },
    });

    const result = await handlePanelMessage(msg);

    expect(result).toStrictEqual({
      notesPerDay: {
        "01-01-1999": 2,
      },
    });
  });

  it("handles get nearest day with no note search type", async () => {
    const msg = {
      type: MsgType.GetNearestDayWithNote,
      date: currentDate,
      direction: "future",
    };

    mockedGetNearestDayWithCreatedNote.mockResolvedValue({
      date: currentDate,
      note: mockNote1,
    });

    const result = await handlePanelMessage(msg);

    expect(result).toStrictEqual({
      date: currentDate,
      note: mockNote1,
    });
  });

  it("handles get nearest day with multiple note search type", async () => {
    const msg = {
      type: MsgType.GetNearestDayWithNote,
      date: currentDate,
      direction: "future",
      noteSearchTypes: [NoteSearchTypes.Created, NoteSearchTypes.Modified],
    };

    mockedGetNearestDayWithCreatedNote.mockResolvedValue({
      date: currentDate,
      note: mockNote1,
    });

    mockedGetNearestDayWithModifiedNote.mockResolvedValue({
      date: moment().add(10, "days").toISOString(),
      note: mockNote1,
    });

    const result = await handlePanelMessage(msg);

    expect(result).toStrictEqual({
      date: currentDate,
      note: mockNote1,
    });
  });

  it("handles get nearest day with note but none exist", async () => {
    const msg = {
      type: MsgType.GetNearestDayWithNote,
      date: currentDate,
      direction: "future",
      noteSearchTypes: [NoteSearchTypes.Created, NoteSearchTypes.Modified],
    };

    mockedGetNearestDayWithCreatedNote.mockResolvedValue(null);
    mockedGetNearestDayWithModifiedNote.mockResolvedValue(null);

    const result = await handlePanelMessage(msg);

    expect(result).toStrictEqual(null);
  });

  it("handles get nearest day with note but only modified note exist", async () => {
    const msg = {
      type: MsgType.GetNearestDayWithNote,
      date: currentDate,
      direction: "future",
      noteSearchTypes: [NoteSearchTypes.Created, NoteSearchTypes.Modified],
    };

    mockedGetNearestDayWithCreatedNote.mockResolvedValue(null);
    mockedGetNearestDayWithModifiedNote.mockResolvedValue({
      date: currentDate,
      note: mockNote1,
    });

    const result = await handlePanelMessage(msg);

    expect(result).toStrictEqual({
      date: currentDate,
      note: mockNote1,
    });
  });

  it("only returns the ids of the selected note", async () => {
    mockedJoplin.workspace.selectedNote.mockResolvedValue({
      id: "TestId",
      parent_id: "TestNoteBook",
      title: "TestTitle",
      body: "TestBody",
    });

    const result = await handlePanelMessage({ type: MsgType.GetSelectedNote });

    expect(result).toStrictEqual({ id: "TestId", parent_id: "TestNoteBook" });
  });

  it("handles get selected note when no note is selected", async () => {
    mockedJoplin.workspace.selectedNote.mockResolvedValue(undefined);

    const result = await handlePanelMessage({ type: MsgType.GetSelectedNote });

    expect(result).toBeNull();
  });

  it("handles trigger all settings callback", () => {
    const msg = {
      type: MsgType.TriggerAllSettingsCallbacks,
    };

    handlePanelMessage(msg);

    expect(mockedTriggerAllSettingsCallbacks).toHaveBeenCalled();
  });
});
