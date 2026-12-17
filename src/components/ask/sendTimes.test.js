// ADDED (ask for review)
import { sendAtFor, formatSendTime, channelWords } from "./sendTimes";

const now = new Date(2026, 11, 16, 14, 30); // Wed Dec 16 2026, 2:30 PM local

describe("sendAtFor", () => {
  it("is null for now", () => expect(sendAtFor("now", "", now)).toBeNull());
  it("is two hours ahead", () => expect(sendAtFor("2h", "", now).getTime() - now.getTime()).toBe(7200000));
  it("is 9 AM the next day", () => {
    const d = sendAtFor("tomorrow", "", now);
    expect([d.getDate(), d.getHours(), d.getMinutes()]).toEqual([17, 9, 0]);
  });
  it("is undefined until a custom time is picked", () => {
    expect(sendAtFor("custom", "", now)).toBeUndefined();
    expect(sendAtFor("custom", "2026-12-18T08:15", now).getHours()).toBe(8);
  });
});

describe("formatSendTime", () => {
  it("says today, tomorrow or the date", () => {
    expect(formatSendTime(new Date(2026, 11, 16, 16, 30), now)).toMatch(/^today at 4:30/);
    expect(formatSendTime(new Date(2026, 11, 17, 9, 0), now)).toMatch(/^tomorrow at 9:00/);
    expect(formatSendTime(new Date(2026, 11, 19, 9, 0), now)).toMatch(/Dec 19 at 9:00/);
  });
});

it("names the channels", () => {
  expect(channelWords("BOTH")).toBe("text and email");
  expect(channelWords("SMS")).toBe("text");
  expect(channelWords("EMAIL")).toBe("email");
});
