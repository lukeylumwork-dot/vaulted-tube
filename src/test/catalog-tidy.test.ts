import { beforeEach, describe, expect, it, vi } from "vitest";
import { countItemVideos, deleteItem, mergeItems, renameItem } from "@/lib/catalogApi";

type Row = Record<string, string>;

/** A tiny in-memory stand-in for the database, with its page limit and delete cascades. */
const db = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, string>[]>,
  blocked: new Set<string>(),
  pageLimit: 2,
}));

const LINK_COLUMNS: Record<string, [table: string, column: string]> = {
  performers: ["video_performers", "performer_id"],
  tags: ["video_tags", "tag_id"],
  collections: ["collection_videos", "collection_id"],
};

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getUser: async () => ({ data: { user: { id: "owner" } }, error: null }) },
    from: (table: string) => ({
      select: (_columns: string, options?: { count?: string; head?: boolean }) => ({
        eq: (column: string, value: string) => options?.head ? Promise.resolve({
          count: options.count === "exact" ? db.tables[table].filter((row) => row[column] === value).length : null,
          error: db.blocked.has(`count ${table}`) ? new Error("offline") : null,
        }) : ({
          order: (sortBy: string) => ({
            range: async (from: number, to: number) => ({
              data: db.tables[table]
                .filter((row) => row[column] === value)
                .sort((a, b) => a[sortBy].localeCompare(b[sortBy]))
                .slice(from, Math.min(to + 1, from + db.pageLimit)),
              error: null,
            }),
          }),
        }),
      }),
      update: (changes: Row) => ({
        eq: (column: string, value: string) => ({
          select: async () => {
            const rows = db.blocked.has(`update ${table}`) ? [] : db.tables[table].filter((row) => row[column] === value);
            rows.forEach((row) => Object.assign(row, changes));
            return { data: rows, error: null };
          },
        }),
      }),
      upsert: async (rows: Row[], options: { onConflict: string; ignoreDuplicates: boolean }) => {
        if (db.blocked.has(`upsert ${table}`)) return { error: new Error("offline") };
        const keys = options.onConflict.split(",");
        for (const row of rows) {
          const exists = db.tables[table].some((other) => keys.every((key) => other[key] === row[key]));
          if (exists && !options.ignoreDuplicates) return { error: new Error("would overwrite") };
          if (!exists) db.tables[table].push(row);
        }
        return { error: null };
      },
      delete: () => ({
        eq: (column: string, value: string) => ({
          select: async () => {
            if (db.blocked.has(`delete ${table}`)) return { data: [], error: null };
            const removed = db.tables[table].filter((row) => row[column] === value);
            db.tables[table] = db.tables[table].filter((row) => row[column] !== value);
            const [linkTable, linkColumn] = LINK_COLUMNS[table];
            db.tables[linkTable] = db.tables[linkTable].filter((row) => row[linkColumn] !== value);
            return { data: removed, error: null };
          },
        }),
      }),
    }),
  },
}));

const kinds = [
  ["performer", "performers", "video_performers", "performer_id"],
  ["tag", "tags", "video_tags", "tag_id"],
  ["collection", "collections", "collection_videos", "collection_id"],
] as const;

const videosOf = (table: string, column: string, id: string) =>
  db.tables[table].filter((row) => row[column] === id).map((row) => row.video_id).sort();

beforeEach(() => {
  db.blocked.clear();
  db.tables = {};
  for (const [, table, linkTable, column] of kinds) {
    db.tables[table] = [{ id: "dupe", name: "Dupe" }, { id: "keep", name: "Keep" }, { id: "other", name: "Other" }];
    db.tables[linkTable] = [
      ...["v1", "v2", "v3", "v4", "v5"].map((video_id) => ({ video_id, [column]: "dupe" })),
      { video_id: "v5", [column]: "keep" },
      { video_id: "v6", [column]: "keep" },
      { video_id: "v1", [column]: "other" },
    ];
  }
});

describe.each(kinds)("tidying a %s", (kind, table, linkTable, column) => {
  it("counts its videos past the database's page limit", async () => {
    await expect(countItemVideos(kind, "dupe")).resolves.toBe(5);
  });

  it("reports a count that failed instead of calling it zero", async () => {
    db.blocked.add(`count ${linkTable}`);
    await expect(countItemVideos(kind, "dupe")).rejects.toThrow("offline");
  });

  it("renames only that one", async () => {
    await renameItem(kind, "dupe", "Better");
    expect(db.tables[table].map((row) => row.name)).toEqual(["Better", "Keep", "Other"]);
  });

  it("reports a rename the database refused", async () => {
    db.blocked.add(`update ${table}`);
    await expect(renameItem(kind, "dupe", "Better")).rejects.toThrow("could not be renamed");
  });

  it("deletes it and leaves the others linked", async () => {
    await deleteItem(kind, "dupe");
    expect(db.tables[table].map((row) => row.id)).toEqual(["keep", "other"]);
    expect(videosOf(linkTable, column, "keep")).toEqual(["v5", "v6"]);
  });

  it("reports a delete the database refused", async () => {
    db.blocked.add(`delete ${table}`);
    await expect(deleteItem(kind, "dupe")).rejects.toThrow("could not be deleted");
  });

  it("merges every video across, even past the database's page limit", async () => {
    await mergeItems(kind, "dupe", "keep");
    expect(videosOf(linkTable, column, "keep")).toEqual(["v1", "v2", "v3", "v4", "v5", "v6"]);
    expect(videosOf(linkTable, column, "other")).toEqual(["v1"]);
    expect(db.tables[table].map((row) => row.id)).toEqual(["keep", "other"]);
  });

  it("merges one that no video uses", async () => {
    db.tables[linkTable] = [];
    await mergeItems(kind, "dupe", "keep");
    expect(db.tables[table].map((row) => row.id)).toEqual(["keep", "other"]);
  });

  it("keeps the duplicate when its videos could not be moved", async () => {
    db.blocked.add(`upsert ${linkTable}`);
    await expect(mergeItems(kind, "dupe", "keep")).rejects.toThrow("offline");
    expect(videosOf(linkTable, column, "dupe")).toEqual(["v1", "v2", "v3", "v4", "v5"]);
    expect(db.tables[table]).toHaveLength(3);
  });

  it("refuses to merge something into itself", async () => {
    await expect(mergeItems(kind, "dupe", "dupe")).rejects.toThrow("two different");
    expect(db.tables[table]).toHaveLength(3);
  });
});
