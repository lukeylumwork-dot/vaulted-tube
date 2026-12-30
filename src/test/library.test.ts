import { describe, expect, it } from "vitest";
import { performers, tags, videos } from "@/data/mockData";
import { preferredVideos } from "@/hooks/usePreferredVideos";
import { formatDay, videoCount } from "@/lib/format";
import { sortPerformers, withVideoCounts } from "@/lib/performerSort";
import { searchLibrary } from "@/lib/search";
import { sortVideos } from "@/lib/videoSort";

const library = { videos, performers, tags };
const titles = (list: { title: string }[]) => list.map((video) => video.title);

describe("searching the library", () => {
  it("finds a performer and the videos they are in", () => {
    const found = searchLibrary("alex", library);
    expect(found.performers.map((performer) => performer.name)).toEqual(["Alex Rivera"]);
    expect(titles(found.videos)).toEqual(["Neon Horizon", "Ember Falls", "Zero Point", "Iron Meridian"]);
    expect(found.titleMatches).toBe(0);
  });

  it("puts title matches before matches in the details", () => {
    const [first, second] = videos;
    const found = searchLibrary("harbour", { ...library, videos: [{ ...first, notes: "By the harbour" }, { ...second, title: "Harbour" }] });
    expect(found.videos.map((video) => video.id)).toEqual([second.id, first.id]);
    expect(found.titleMatches).toBe(1);
  });

  it("matches words spread over the title, performer and category, whatever the case or accents", () => {
    expect(titles(searchLibrary("RIVERA neon sci-fi", library).videos)).toEqual(["Neon Horizon"]);
    expect(searchLibrary("rené", { ...library, performers: [{ ...performers[0], name: "Rene Blue" }] }).performers).toHaveLength(1);
  });

  it("finds nothing for an empty search or unknown words", () => {
    expect(searchLibrary("   ", library).videos).toEqual([]);
    expect(searchLibrary("alex zzz", library)).toMatchObject({ performers: [], categories: [], videos: [] });
  });
});

describe("preferred content", () => {
  const options = ["t1", "t2"];
  const [both, second, neither, first] = [["t1", "t2"], ["t2"], ["t9"], ["t1"]].map((links, i) => ({ ...videos[i], tags: links }));
  const all = [both, second, neither, first];

  it("shows everything until one is chosen", () => {
    expect(preferredVideos(all, null, options)).toBe(all);
  });

  it("hides only videos marked with another choice", () => {
    expect(preferredVideos(all, "t1", options)).toEqual([both, neither, first]);
  });
});

describe("ordering", () => {
  it("counts each performer's videos and sorts by them", () => {
    const counted = withVideoCounts(performers.map((performer) => ({ ...performer, videoCount: 0 })), videos, "performers");
    expect(sortPerformers(counted, "items-desc")[0]).toMatchObject({ name: "Alex Rivera", videoCount: 4 });
    expect(sortPerformers(counted, "z-a")[0].name).toBe("Sam Taylor");
  });

  it("sorts videos without changing the list it was given", () => {
    const before = titles(videos);
    expect(titles(sortVideos(videos, "top")).slice(0, 2)).toEqual(["The Quiet Room", "Ember Falls"]);
    expect(titles(sortVideos(videos, "oldest"))[0]).toBe("Static Bloom");
    expect(titles(sortVideos(videos, "longest"))[0]).toBe("Iron Meridian");
    expect(titles(videos)).toEqual(before);
  });
});

describe("wording", () => {
  it("writes counts and dates in plain words", () => {
    expect([videoCount(0), videoCount(1), videoCount(2)]).toEqual(["0 videos", "1 video", "2 videos"]);
    expect(formatDay("2024-12-08")).toBe("8 December 2024");
    expect(formatDay(`${new Date().getFullYear()}-03-01`)).toBe("1 March");
    expect(formatDay("unknown")).toBe("unknown");
  });
});
