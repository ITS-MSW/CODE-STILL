"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Checkbox } from "@/components/base/checkbox";
import { DatePicker } from "@/components/base/date-picker";
import { FilterChips } from "@/components/base/filter-chips";
import { Highlight } from "@/components/base/highlight";
import {
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  BookmarkIcon,
  DownloadIcon,
  EllipsisIcon,
  GripVerticalIcon,
  KanbanIcon,
  LayersIcon,
  LayoutGridIcon,
  ListIcon,
  ListFilterIcon,
  PanelRightIcon,
  PanelsTopLeftIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  SearchXIcon,
  XIcon,
} from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { NumberInput } from "@/components/base/number-input";
import { PeekPanel, PeekPanelBody, PeekPanelExpand, type PeekPanelSize } from "@/components/base/peek-panel";
import { DataViewBoard, type DataViewLane, DataViewRowCheck } from "@/components/blocks/data-view-board";
import { SelectionBar } from "@/components/blocks/selection-bar";
import { Menu, MenuContent, MenuItem, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/base/popover";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { ContentSwap } from "@/components/base/content-swap";
import { useControllableState } from "@/hooks/use-controllable-state";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

/** What a column reads from a row: used to search, sort, filter, group and export. */
export type DataViewValue = string | number | boolean | null | undefined | readonly string[];

/** What a column's value holds. Sets sorting, alignment and range inputs. */
export type DataViewType = "text" | "number" | "date";

/** One column's filter. Range bounds are numbers for number columns and YYYY-MM-DD for dates. */
export type DataViewFilter =
  | { type: "select"; values: string[] }
  | { type: "range"; from: number | string | null; to: number | string | null }
  | { type: "text"; text: string };

/** Filters by column id. */
export type DataViewFilters = Record<string, DataViewFilter>;

export type DataViewDensity = "roomy" | "dense";

/** Table for comparing, list for scanning, board for moving rows between a column's values. */
export type DataViewLayout = "table" | "list" | "board";

export interface DataViewSortKey {
  id: string;
  dir: "asc" | "desc";
}

/** Everything a saved view remembers. Search is left out: it is a moment, not a view. */
export interface DataViewState {
  layout: DataViewLayout;
  filters: DataViewFilters;
  sort: DataViewSortKey[];
  /** The column rows are grouped by. */
  group: string | null;
  /** Column ids in order, the first column left out. */
  order: string[];
  /** Hidden column ids. */
  hidden: string[];
  density: DataViewDensity;
}

export interface DataViewSavedView {
  id: string;
  name: string;
  state: DataViewState;
}

/** An action on the selected rows, shown in the selection bar. */
export interface DataViewBulkAction {
  id: string;
  label: string;
  icon?: React.ReactNode;
  tone?: "default" | "destructive";
  /** Runs on the selected ids. Return a promise to show progress on the button, and a function to offer Undo. */
  run: (ids: string[]) => void | (() => void) | Promise<void | (() => void)>;
  /** Keep the rows selected afterwards. They are cleared by default. */
  keepSelection?: boolean;
  /** Delete or Backspace runs this action. Defaults to true for an action with id "delete". */
  deleteKey?: boolean;
}

export interface DataViewCellContext {
  /** The search text, lowercased and trimmed, for highlighting. */
  query: string;
  dense: boolean;
}

export interface DataViewColumn<T> {
  id: string;
  label: string;
  /** The plain value behind the cell. Arrays act like tags: each item filters and counts on its own. */
  value: (row: T) => DataViewValue;
  /** How the cell looks. Defaults to the formatted value. */
  render?: (row: T, ctx: DataViewCellContext) => React.ReactNode;
  /** Text for a value where there is no render: cells, range chips, list lines. */
  format?: (value: DataViewValue) => string;
  /** Defaults to text. */
  type?: DataViewType;
  /** False turns sorting off; a function sorts rows your way. On by default. */
  sort?: boolean | ((a: T, b: T) => number);
  /** Numbers align to the end by default. */
  align?: "start" | "end";
  /** Minimum width in px. */
  width?: number;
  /** Rows can be grouped by this column, and laid out on a board by it. Tags group by their first item. */
  group?: boolean;
  filter?: "select" | "range" | "text";
  /** Every value in order: sets the order of filter chips, groups and board columns, and keeps empty ones. */
  options?: readonly string[];
  /** How one value looks in group headers and board columns. */
  renderValue?: (value: string) => React.ReactNode;
  /** Hidden until turned on in Columns. */
  hidden?: boolean;
  /** Searched by the search box. On for text columns by default. */
  search?: boolean;
  /** The cell in CSV exports. Defaults to the plain value. */
  csv?: (row: T) => string | number;
}

export interface DataViewProps<T> {
  rows: readonly T[];
  /** The first column is the row's name: always shown and always first. */
  columns: readonly DataViewColumn<T>[];
  getId: (row: T) => string;
  /** What one row is called. */
  noun?: { one: string; other: string };
  /** A select column whose values sit as chips beside the search. */
  quickFilter?: string;
  /** Sort at first, until a header is clicked. */
  defaultSort?: DataViewSortKey[];
  /** A groupable column to group by in the All view; the board's columns too. */
  defaultGroup?: string;
  /** The layouts on offer. Board needs a groupable column. */
  layouts?: DataViewLayout[];
  /** The layout, controlled. */
  layout?: DataViewLayout;
  /** The All view's layout, and the first one shown when not controlled. */
  initialLayout?: DataViewLayout;
  /** The layout was switched, by the switch or by opening or resetting a view. */
  onLayoutChange?: (layout: DataViewLayout) => void;
  /** Column ids for the list layout: a muted line under the name, and values at the end of the row. */
  list?: { secondary?: string[]; meta?: string[] };
  /** Column ids shown on board cards. Defaults to the first three in view. */
  card?: string[];
  /**
   * A card was moved to another board column (by drag, or Shift+Arrow),
   * or a move was undone. The board shows the move at once; update the
   * rows to keep it. A rejected promise puts the card back.
   */
  onMove?: (id: string, columnId: string, value: string) => void | Promise<void>;
  /** State to restore over the opening view, like the last session's filters. */
  initialState?: Partial<DataViewState>;
  /** Filters, sort, grouping, columns, density or layout changed (not on mount). */
  onStateChange?: (state: DataViewState) => void;
  /** Saved views, controlled. */
  views?: DataViewSavedView[];
  /** Saved views at first, when not controlled. */
  initialViews?: DataViewSavedView[];
  /** A view was saved, updated, renamed, duplicated, deleted or restored: the full new list. */
  onViewsChange?: (views: DataViewSavedView[]) => void;
  /** The open view, controlled: "all" or a saved view's id. */
  viewId?: string;
  /** The view open at first, when not controlled. Unknown ids open All. */
  initialViewId?: string;
  /** Another view was opened (picked, saved or its view deleted). */
  onViewChange?: (viewId: string) => void;
  /** A row was clicked or Enter was pressed on it. Without it, both open the peek. */
  onOpen?: (row: T) => void;
  /** A side panel about one row. Space opens it on the row under the cursor; J and K move it along. */
  peek?: (row: T, ctx: { close: () => void }) => React.ReactNode;
  /**
   * The row whose peek is open, controlled; null closes it. It opens on a
   * row the filters or search hide too. An id that isn't among the rows
   * is dropped and reported as null.
   */
  peekId?: string | null;
  /** The peek opened, moved to another row (J, K, arrows) or closed. */
  onPeekChange?: (id: string | null) => void;
  /** The peek's size at first: side, half or full. E or its expand button opens half or full by how much it holds. */
  initialPeekSize?: PeekPanelSize;
  /** The peek was expanded, collapsed or dragged to a new size, for a host that remembers it. */
  onPeekSizeChange?: (size: PeekPanelSize) => void;
  /** Pinned under the peek, like a link to the row's own page. Nothing leaves the bar out. */
  peekFooter?: (row: T, ctx: { close: () => void }) => React.ReactNode;
  /** Actions for the selection bar. Export is always there. Delete or Backspace runs the one marked `deleteKey` (or with id "delete") on the selection, or on the row under the cursor. */
  bulkActions?: DataViewBulkAction[];
  /** The selection changed. */
  onSelectionChange?: (ids: string[]) => void;
  /** Takes over Export: gets the rows (the selection, or the view when nothing is picked) and their CSV. Without it the CSV downloads. */
  onExport?: (rows: T[], csv: string) => void;
  /** The downloaded file's name, without .csv. Defaults to the noun. */
  exportName?: string;
  /** A line under the rows about the rows in view, like their total. */
  summary?: (rows: readonly T[]) => React.ReactNode;
  /** Shown when there are no rows at all. */
  empty?: React.ReactNode;
  /** The host's own controls at the end of the tools row, like the view's New button. */
  actions?: React.ReactNode;
  className?: string;
}

/* ------------------------------------------------------------------ */
/* Values                                                              */
/* ------------------------------------------------------------------ */

const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
const NO_SORT: DataViewSortKey[] = [];
const NO_VIEWS: DataViewSavedView[] = [];
const LAYOUTS: { id: DataViewLayout; label: string; Icon: typeof ListIcon }[] = [
  { Icon: LayoutGridIcon, id: "table", label: "Table" },
  { Icon: ListIcon, id: "list", label: "List" },
  { Icon: KanbanIcon, id: "board", label: "Board" },
];
/** The id of the built-in view that shows every row. */
export const DATA_VIEW_ALL = "all";
const DEFAULT_NOUN = { one: "row", other: "rows" };

const isBlank = (v: DataViewValue) => v == null || v === "" || (Array.isArray(v) && v.length === 0);

/** A value as plain text: arrays joined, booleans as Yes or No. */
export function dataViewText(v: DataViewValue): string {
  if (v == null) return "";
  if (Array.isArray(v)) return v.join(", ");
  if (typeof v === "boolean") return v ? "Yes" : "No";
  return String(v);
}

/** The keys a value files under: one per tag, or "" when it is empty. */
const keysOf = (v: DataViewValue): string[] => {
  if (isBlank(v)) return [""];
  if (Array.isArray(v)) return [...(v as readonly string[])];
  return [dataViewText(v)];
};

const compareValues = (a: DataViewValue, b: DataViewValue) =>
  typeof a === "number" && typeof b === "number" ? a - b : collator.compare(dataViewText(a), dataViewText(b));

const typeOf = <T,>(c: DataViewColumn<T>): DataViewType => c.type ?? "text";
const alignOf = <T,>(c: DataViewColumn<T>) => c.align ?? (typeOf(c) === "number" ? "end" : "start");
const sortable = <T,>(c: DataViewColumn<T>) => c.sort !== false;
const searchable = <T,>(c: DataViewColumn<T>) => c.search ?? typeOf(c) === "text";
const formatOf = <T,>(c: DataViewColumn<T>, v: DataViewValue) => (c.format && v != null && v !== "" ? c.format(v) : dataViewText(v));


const isActive = (f: DataViewFilter | undefined) => {
  if (!f) return false;
  if (f.type === "select") return f.values.length > 0;
  if (f.type === "text") return f.text.trim() !== "";
  return f.from != null || f.to != null;
};

/** Saved order resolved against today's columns: unknown ids dropped, new columns at the end. */
const arrange = <T,>(columns: readonly DataViewColumn<T>[], order: string[]) => {
  const rest = columns.slice(1);
  return [...order.flatMap((id) => rest.filter((c) => c.id === id)), ...rest.filter((c) => !order.includes(c.id))];
};

/** One string per meaningful state, so two states compare equal when they show the same thing. */
const fingerprint = <T,>(s: DataViewState, columns: readonly DataViewColumn<T>[]) =>
  JSON.stringify([
    Object.keys(s.filters)
      .filter((k) => isActive(s.filters[k]))
      .toSorted()
      .map((k) => {
        const f = s.filters[k];
        return [k, f.type === "select" ? f.values.toSorted() : f.type === "text" ? f.text.trim() : [f.from, f.to]];
      }),
    s.sort,
    s.group,
    arrange(columns, s.order).map((c) => c.id),
    s.hidden.toSorted(),
    s.density,
    s.layout,
  ]);

const emptyFilter = (kind: NonNullable<DataViewColumn<unknown>["filter"]>): DataViewFilter =>
  kind === "select" ? { type: "select", values: [] } : kind === "text" ? { text: "", type: "text" } : { from: null, to: null, type: "range" };

function passes(f: DataViewFilter, v: DataViewValue, type: DataViewType) {
  if (f.type === "select") return f.values.length === 0 || keysOf(v).some((k) => f.values.includes(k));
  if (f.type === "text") return dataViewText(v).toLowerCase().includes(f.text.trim().toLowerCase());
  if (f.from == null && f.to == null) return true;
  if (isBlank(v)) return false;
  const n = type === "number" ? Number(v) : dataViewText(v);
  if (f.from != null && n < (type === "number" ? Number(f.from) : String(f.from))) return false;
  if (f.to != null && n > (type === "number" ? Number(f.to) : String(f.to))) return false;
  return true;
}

/** Text in a value, with the part that matches the search marked. */
export function DataViewHighlight({ text, query }: { text: string; query: string }) {
  return <Highlight query={query} text={text} />;
}

/* ------------------------------------------------------------------ */
/* DataView                                                            */
/* ------------------------------------------------------------------ */

/**
 * Any list of records as a table, list or board. Columns say how to
 * read, show and compare their values; the view searches, filters,
 * sorts, groups, saves views, selects in bulk, exports and moves cards,
 * and reports every change through callbacks. Data comes in as props.
 */
export function DataView<T>({
  rows,
  columns,
  getId,
  noun = DEFAULT_NOUN,
  quickFilter,
  defaultSort = NO_SORT,
  defaultGroup,
  layouts,
  layout: layoutProp,
  initialLayout = "table",
  onLayoutChange,
  list: listSetup,
  card,
  onMove,
  initialState,
  onStateChange,
  views: viewsProp,
  initialViews = NO_VIEWS,
  onViewsChange,
  viewId: viewIdProp,
  initialViewId = DATA_VIEW_ALL,
  onViewChange,
  onOpen,
  peek,
  peekId: peekIdProp,
  onPeekChange,
  peekFooter,
  initialPeekSize = "side",
  onPeekSizeChange,
  bulkActions,
  onSelectionChange,
  onExport,
  exportName,
  summary,
  empty,
  actions,
  className,
}: DataViewProps<T>) {
  const [query, setQuery] = React.useState("");
  const base = React.useMemo<DataViewState>(
    () => ({ density: "roomy", filters: {}, group: defaultGroup ?? null, hidden: columns.filter((c) => c.hidden).map((c) => c.id), layout: initialLayout, order: columns.slice(1).map((c) => c.id), sort: defaultSort }),
    [columns, defaultGroup, defaultSort, initialLayout],
  );

  /* Views: All plus the saved ones. Opening one loads its state; changing anything after that makes it dirty. */
  const [views, setViews] = useControllableState({ defaultValue: initialViews, onChange: onViewsChange, value: viewsProp });
  const [viewId, setViewId] = useControllableState({ defaultValue: initialViewId, onChange: onViewChange, value: viewIdProp });
  const active = views.find((v) => v.id === viewId);
  const activeId = active ? active.id : DATA_VIEW_ALL;
  /** A view's state over the All view's, so views saved before a setting existed still open. */
  const stateOf = (v: DataViewSavedView | undefined): DataViewState => ({ ...base, ...v?.state });
  const opened = stateOf(active);
  const [state, setState] = React.useState<DataViewState>(() => ({ ...opened, ...initialState }));
  const [applied, setApplied] = React.useState(activeId);
  const [folded, setFolded] = React.useState<string[]>([]);
  const [picked, setPicked] = React.useState<ReadonlySet<string>>(() => new Set());
  const [cursor, setCursor] = React.useState<string | null>(null);
  const [innerPeek, setInnerPeek] = React.useState<string | null>(null);
  const [peekSize, setPeekSize] = React.useState(initialPeekSize);
  const changePeekSize = (next: PeekPanelSize) => {
    setPeekSize(next);
    onPeekSizeChange?.(next);
  };
  const peekControlled = peekIdProp !== undefined;
  const peekId = peekControlled ? peekIdProp : innerPeek;
  /** Opens, moves or closes the peek. A controlled peek asks the host; the view's own says so once it shows. */
  const setPeekId = (id: string | null) => {
    if (id === peekId) return;
    if (peekControlled) onPeekChange?.(id);
    else setInnerPeek(id);
  };
  if (applied !== activeId) {
    setApplied(activeId);
    setState(opened);
    setFolded([]);
    setPicked(new Set());
  }
  const { filters, sort, group, order, hidden, density } = state;
  const update = (fn: (s: DataViewState) => Partial<DataViewState>) => setState((s) => ({ ...s, ...fn(s) }));
  const setFilters = (fn: (f: DataViewFilters) => DataViewFilters) => update((s) => ({ filters: fn(s.filters) }));
  const setSort = (fn: (k: DataViewSortKey[]) => DataViewSortKey[]) => update((s) => ({ sort: fn(s.sort) }));
  const groupable = columns.filter((c) => c.group);
  const allowed = (layouts ?? LAYOUTS.map((l) => l.id)).filter((l) => l !== "board" || groupable.length > 0);
  const phone = usePhone();
  /** Picking the table on a phone keeps it there. */
  const [phoneTable, setPhoneTable] = React.useState(false);
  const wanted = layoutProp ?? state.layout;
  const fitted: DataViewLayout = allowed.includes(wanted) ? wanted : (allowed[0] ?? "table");
  /* On a phone a table reads as the list when the host gave one, without changing the saved layout. */
  const layout: DataViewLayout = phone && !phoneTable && fitted === "table" && listSetup && allowed.includes("list") ? "list" : fitted;
  const print = fingerprint({ ...state, layout: fitted }, columns);
  const dirty = print !== fingerprint(opened, columns);

  const [naming, setNaming] = React.useState(false);
  const [draft, setDraft] = React.useState("");
  const [renaming, setRenaming] = React.useState<string | null>(null);
  const [toast, setToast] = React.useState<{ id: number; text: string; undo?: () => void } | null>(null);
  const latestViews = React.useRef(views);
  const reported = React.useRef(print);
  const stateListener = React.useRef(onStateChange);
  React.useEffect(() => {
    latestViews.current = views;
    stateListener.current = onStateChange;
  });
  React.useEffect(() => {
    if (reported.current === print) return;
    reported.current = print;
    stateListener.current?.({ ...state, layout });
  }, [print, state, layout]);
  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);
  const say = (text: string, undo?: () => void) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));
  const [editing, setEditing] = React.useState<string | null>(null);
  const [edge, setEdge] = React.useState(false);
  const anchor = React.useRef<string | null>(null);
  const root = React.useRef<HTMLDivElement>(null);
  const search = React.useRef<HTMLInputElement>(null);
  const uid = React.useId();
  const reduce = useReducedMotion();

  const byId = React.useMemo(() => new Map(columns.map((c) => [c.id, c])), [columns]);
  const q = query.trim().toLowerCase();
  const dense = density === "dense";
  const ctx: DataViewCellContext = { dense, query: q };

  /* Columns: the first is pinned; the rest follow the saved order, new ones at the end. */
  const primary = columns[0];
  const arranged = React.useMemo(() => arrange(columns, order), [columns, order]);
  const visible = [primary, ...arranged.filter((c) => !hidden.includes(c.id))];
  const inView = (ids: string[] | undefined) => ids?.flatMap((id) => visible.filter((c) => c.id === id && c !== primary));
  const listMeta = inView(listSetup?.meta) ?? visible.slice(1).slice(-2);
  const listLine = inView(listSetup?.secondary) ?? visible.slice(1).filter((c) => !listMeta.includes(c)).slice(0, 2);

  /* Board moves show at once; they hold until the host hands over new rows. */
  const [moves, setMoves] = React.useState<{ rows: readonly T[]; map: Record<string, Record<string, string>> }>(() => ({ map: {}, rows }));
  if (moves.rows !== rows) setMoves({ map: {}, rows });
  const moved = moves.map;
  const read = React.useCallback(
    (c: DataViewColumn<T>, r: T): DataViewValue => {
      const o = moved[getId(r)]?.[c.id];
      return o === undefined ? c.value(r) : o;
    },
    [moved, getId],
  );

  /** Rows that pass every filter but `skip`, so a filter's counts show what each choice would leave. */
  const filtered = React.useCallback(
    (skip?: string) =>
      rows.filter(
        (r) =>
          Object.entries(filters).every(([id, f]) => {
            const c = byId.get(id);
            return id === skip || !c || passes(f, read(c, r), typeOf(c));
          }) && (!q || columns.some((c) => searchable(c) && formatOf(c, read(c, r)).toLowerCase().includes(q))),
      ),
    [rows, filters, byId, columns, q, read],
  );

  const shown = React.useMemo(() => {
    const list = filtered();
    if (!sort.length) return list;
    return list.toSorted((a, b) => {
      for (const key of sort) {
        const c = byId.get(key.id);
        if (!c) continue;
        let r: number;
        if (typeof c.sort === "function") r = c.sort(a, b);
        else {
          const va = read(c, a);
          const vb = read(c, b);
          if (isBlank(va) || isBlank(vb)) {
            if (isBlank(va) && isBlank(vb)) continue;
            return isBlank(va) ? 1 : -1;
          }
          r = compareValues(va, vb);
        }
        if (r !== 0) return key.dir === "asc" ? r : -r;
      }
      return 0;
    });
  }, [filtered, sort, byId, read]);

  /** The choices for a select filter, each with how many rows it would leave. */
  const choices = (c: DataViewColumn<T>) => {
    const pool = filtered(c.id);
    const known = c.options ?? [...new Set(rows.flatMap((r) => keysOf(read(c, r))))].toSorted(collator.compare);
    return known.map((value) => ({ count: pool.filter((r) => keysOf(read(c, r)).includes(value)).length, label: value || "None", value }));
  };

  /* Groups: in the column's own order, or sorted; empty values last. Sorting by the column flips them. */
  const groupCol = group ? byId.get(group) : undefined;
  const groups = React.useMemo(() => {
    if (!groupCol) return [{ key: "", rows: shown }];
    const keyOf = (r: T) => keysOf(read(groupCol, r))[0];
    const keys = [...new Set(shown.map(keyOf))];
    const known = groupCol.options ?? keys.filter(Boolean).toSorted(collator.compare);
    let list = [...known.filter((k) => keys.includes(k)), ...keys.filter((k) => k && !known.includes(k)), ...(keys.includes("") ? [""] : [])];
    if (sort[0]?.id === groupCol.id && sort[0].dir === "desc") list = list.toReversed();
    return list.map((key) => ({ key, rows: shown.filter((r) => keyOf(r) === key) }));
  }, [groupCol, shown, sort, read]);

  /* Board lanes: every value the column knows, empty ones too, so there is somewhere to drop. */
  const boardCol = layout === "board" ? (groupCol?.group ? groupCol : groupable[0]) : undefined;
  let lanes: DataViewLane<T>[] = [];
  if (boardCol) {
    const keyOf = (r: T) => keysOf(read(boardCol, r))[0];
    const seen = [...new Set(rows.map(keyOf))];
    const known = boardCol.options ?? seen.filter(Boolean).toSorted(collator.compare);
    const keys = [...known, ...seen.filter((k) => k && !known.includes(k)), ...(seen.includes("") ? [""] : [])];
    lanes = keys.map((key) => ({ key, rows: shown.filter((r) => keyOf(r) === key) }));
  }
  const fold = (key: string) => setFolded((all) => (all.includes(key) ? all.filter((k) => k !== key) : [...all, key]));

  /* Selection, cursor and peek. Ids that left the rows drop out on their own. */
  const rowById = React.useMemo(() => new Map(rows.map((r) => [getId(r), r])), [rows, getId]);
  const chosen = React.useMemo(() => [...picked].filter((id) => rowById.has(id)), [picked, rowById]);
  const chosenRows = chosen.map((id) => rowById.get(id) as T);
  const cardFields = inView(card) ?? visible.slice(1).filter((c) => c !== boardCol).slice(0, 3);
  const flat = layout === "board" ? lanes.flatMap((l) => l.rows) : groups.flatMap((g) => (groupCol && folded.includes(g.key) ? [] : g.rows));
  const nameOf = (r: T) => dataViewText(primary.value(r));
  const renderCell = (c: DataViewColumn<T>, r: T) => <Cell column={c} ctx={ctx} row={r} value={read(c, r)} />;
  const tintOf = (id: string) => (picked.has(id) ? "bg-selected/60" : id === peekId || id === cursor ? "bg-accent" : "");
  const flatIds = flat.map(getId);
  const peeked = peekId ? rowById.get(peekId) : undefined;
  /* A peek opened from outside puts the cursor on its row and scrolls to it; one whose row is gone closes. */
  const [peekSeen, setPeekSeen] = React.useState(peekId);
  if (peekSeen !== peekId) {
    setPeekSeen(peekId);
    if (peekId && rowById.has(peekId)) setCursor(peekId);
  }
  if (!peekControlled && innerPeek !== null && !rowById.has(innerPeek)) setInnerPeek(null);
  const peekListener = React.useRef(onPeekChange);
  const reportedPeek = React.useRef(peekId);
  React.useEffect(() => {
    peekListener.current = onPeekChange;
  });
  const peekGone = peekId !== null && !peeked;
  React.useEffect(() => {
    if (peekControlled) {
      if (peekGone) peekListener.current?.(null);
      return;
    }
    if (reportedPeek.current === peekId) return;
    reportedPeek.current = peekId;
    peekListener.current?.(peekId);
  }, [peekId, peekGone, peekControlled]);
  React.useEffect(() => {
    if (!peekId) return;
    const frame = requestAnimationFrame(() => root.current?.querySelector(`[data-row="${CSS.escape(peekId)}"]`)?.scrollIntoView({ block: "nearest" }));
    return () => cancelAnimationFrame(frame);
  }, [peekId]);
  const allIn = flatIds.length > 0 && flatIds.every((id) => picked.has(id));
  const someIn = !allIn && flatIds.some((id) => picked.has(id));
  const selectionListener = React.useRef(onSelectionChange);
  const chosenKey = chosen.join();
  const reportedSelection = React.useRef(chosenKey);
  React.useEffect(() => {
    selectionListener.current = onSelectionChange;
  });
  React.useEffect(() => {
    if (reportedSelection.current === chosenKey) return;
    reportedSelection.current = chosenKey;
    selectionListener.current?.(chosenKey ? chosenKey.split(",") : []);
  }, [chosenKey]);

  const pick = (ids: string[], on: boolean) =>
    setPicked((all) => {
      const next = new Set(all);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  /** Toggles one row, or with Shift every row from the last one toggled. */
  const choose = (id: string, range: boolean) => {
    const on = !picked.has(id);
    const from = anchor.current ? flatIds.indexOf(anchor.current) : -1;
    const to = flatIds.indexOf(id);
    if (range && from >= 0 && to >= 0) pick(flatIds.slice(Math.min(from, to), Math.max(from, to) + 1), picked.has(anchor.current as string));
    else pick([id], on);
    anchor.current = id;
  };
  const clearPicked = React.useCallback(() => setPicked(new Set()), []);
  const reveal = (id: string) =>
    requestAnimationFrame(() => root.current?.querySelector(`[data-row="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "nearest" }));
  /** Closes the peek; if focus was inside it, keys go back to the view. */
  const closePeek = () => {
    const el = document.activeElement;
    if (el instanceof HTMLElement && el.closest("[data-peek]")) el.closest<HTMLElement>("[data-slot=data-view]")?.focus({ preventScroll: true });
    setPeekId(null);
  };
  /** What the host pins under the peek; nothing pins no bar. */
  const footer = peeked && peek ? peekFooter?.(peeked, { close: closePeek }) : null;
  const openRow = (r: T) => {
    const id = getId(r);
    setCursor(id);
    if (onOpen) onOpen(r);
    else if (peek) setPeekId(id);
  };
  /** What a row does when pressed: Shift picks a range, Cmd or Ctrl toggles, a plain press opens. */
  const press = (r: T) => (e: React.MouseEvent) => {
    const id = getId(r);
    if (e.shiftKey) choose(id, true);
    else if (e.metaKey || e.ctrlKey) choose(id, false);
    else return openRow(r);
    setCursor(id);
  };

  /* CSV of the columns in view, as they read, with a BOM so spreadsheets keep accents. */
  const toCsv = (list: readonly T[]) =>
    [visible.map((c) => c.label), ...list.map((r) => visible.map((c) => (c.csv ? c.csv(r) : csvText(read(c, r)))))]
      .map((line) => line.map(csvCell).join(","))
      .join("\n");
  const exportRows = (list: readonly T[]) => {
    const csv = toCsv(list);
    if (onExport) onExport([...list], csv);
    else download(`${exportName ?? noun.other}.csv`, csv);
    say(`Exported ${list.length} ${list.length === 1 ? noun.one : noun.other}`);
  };

  /* Layout. Opening or resetting a view can switch it too, and says so. */
  const tellLayout = (next: DataViewLayout) => {
    if (next !== layout) onLayoutChange?.(next);
  };
  const switchLayout = (next: DataViewLayout) => {
    if (phone) setPhoneTable(next === "table");
    update(() => ({ layout: next }));
    tellLayout(next);
  };
  const goView = (id: string) => {
    setViewId(id);
    tellLayout(stateOf(views.find((v) => v.id === id)).layout);
  };

  /** Moves rows to another board column at once, tells the host, and offers undo. A failed move goes back. */
  const drop = (ids: string[], key: string) => {
    if (!onMove || !boardCol) return;
    const col = boardCol.id;
    const from = ids.flatMap((id) => {
      const r = rowById.get(id);
      const was = r ? keysOf(read(boardCol, r))[0] : key;
      return was === key ? [] : [[id, was] as const];
    });
    if (!from.length) return;
    const place = (pairs: readonly (readonly [string, string])[]) =>
      setMoves((m) => ({ ...m, map: { ...m.map, ...Object.fromEntries(pairs.map(([id, k]) => [id, { ...m.map[id], [col]: k }])) } }));
    const send = (pairs: readonly (readonly [string, string])[], back: readonly (readonly [string, string])[]) => {
      place(pairs);
      for (const [id, k] of pairs)
        (async () => onMove(id, col, k))().catch(() => {
          place(back.filter(([x]) => x === id));
          say(`Couldn't move ${nameOf(rowById.get(id) as T)}`);
        });
    };
    const to = from.map(([id]) => [id, key] as const);
    send(to, from);
    const first = rowById.get(from[0][0]) as T;
    say(`${from.length === 1 ? nameOf(first) : `${from.length} ${noun.other}`} → ${key || "None"}`, () => send(from, to));
  };

  const setFilter = (id: string, f: DataViewFilter | null) =>
    setFilters((all) => {
      const next = { ...all };
      if (f) next[id] = f;
      else delete next[id];
      return next;
    });
  const tokens = Object.keys(filters).filter((id) => id !== quickFilter && byId.has(id));
  const activeCount = Object.values(filters).filter(isActive).length;
  const addable = columns.filter((c) => c.filter && c.id !== quickFilter && !(c.id in filters));
  const quick = quickFilter ? byId.get(quickFilter) : undefined;
  const clearAll = () => {
    setFilters(() => ({}));
    setQuery("");
  };

  /* View actions. Deleting can be undone; the rest are one step from their own undo. */
  const saveNew = () => {
    const name = draft.trim() || `View ${views.length + 1}`;
    const made: DataViewSavedView = { id: `view-${Math.random().toString(36).slice(2, 8)}`, name, state };
    setViews([...views, made]);
    setViewId(made.id);
    setNaming(false);
    setDraft("");
  };
  const overwrite = () => {
    if (!active) return;
    const before = active.state;
    setViews(views.map((v) => (v.id === active.id ? { ...v, state } : v)));
    say(`${active.name} updated`, () => setViews(latestViews.current.map((v) => (v.id === active.id ? { ...v, state: before } : v))));
  };
  const rename = (id: string, name: string) => {
    setRenaming(null);
    if (name.trim() && views.some((v) => v.id === id && v.name !== name.trim())) setViews(views.map((v) => (v.id === id ? { ...v, name: name.trim() } : v)));
  };
  const duplicate = (v: DataViewSavedView) => {
    const made = { ...v, id: `view-${Math.random().toString(36).slice(2, 8)}`, name: `${v.name} copy`, state };
    setViews([...views, made]);
    setViewId(made.id);
  };
  const remove = (v: DataViewSavedView) => {
    const at = views.findIndex((x) => x.id === v.id);
    const wasOpen = activeId === v.id;
    setViews(views.filter((x) => x.id !== v.id));
    if (wasOpen) goView(DATA_VIEW_ALL);
    say(`${v.name} deleted`, () => {
      const now = latestViews.current.filter((x) => x.id !== v.id);
      setViews([...now.slice(0, at), v, ...now.slice(at)]);
      if (wasOpen) goView(v.id);
    });
  };
  const reset = () => {
    setState(opened);
    tellLayout(opened.layout);
  };

  /** Plain click: this column only, asc → desc → off. Shift: add or cycle it as another key. */
  const sortBy = (c: DataViewColumn<T>, add: boolean) =>
    setSort((all) => {
      const first: DataViewSortKey["dir"] = typeOf(c) === "number" ? "desc" : "asc";
      const at = all.find((k) => k.id === c.id);
      const next = (k?: DataViewSortKey): DataViewSortKey | null => (!k ? { dir: first, id: c.id } : k.dir === first ? { dir: first === "asc" ? "desc" : "asc", id: c.id } : null);
      if (!add) {
        const n = next(all.length === 1 ? at : undefined);
        return n ? [n] : [];
      }
      const n = next(at);
      if (at) return all.flatMap((k) => (k.id === c.id ? (n ? [n] : []) : [k]));
      return [...all, n as DataViewSortKey].slice(-3);
    });

  const runBulk = async (a: DataViewBulkAction, ids: string[]) => {
    const undo = await a.run(ids);
    if (!a.keepSelection) clearPicked();
    if (typeof undo === "function") say(`${a.label} · ${ids.length} ${ids.length === 1 ? noun.one : noun.other}`, undo);
  };

  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!(e.target instanceof Node) || !e.currentTarget.contains(e.target)) return;
    const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea");
    if (e.key === "Escape" && typing) {
      if (e.target === search.current && query) setQuery("");
      else e.currentTarget.focus({ preventScroll: true });
      return;
    }
    if (typing) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && toast?.undo) {
      e.preventDefault();
      toast.undo();
      setToast(null);
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "a") {
      e.preventDefault();
      pick(flatIds, true);
      return;
    }
    if (e.key === "Escape") {
      if (peekId) {
        e.stopPropagation();
        closePeek();
      } else if (chosen.length === 0) setCursor(null);
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const onControl = e.target !== e.currentTarget && e.target instanceof HTMLElement && e.target.closest("button, a, [role=checkbox], [role=radio], [role=tab], [role=menuitem], [role=option], [role=slider]");
    const at = cursor ? flatIds.indexOf(cursor) : -1;
    const down = e.key === "j" || e.key === "J" || e.key === "ArrowDown";
    const up = e.key === "k" || e.key === "K" || e.key === "ArrowUp";
    const side = e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "h" || e.key === "l";
    if (e.key === "/") {
      e.preventDefault();
      search.current?.focus();
    } else if (layout === "board" && side && cursor && !(onControl && e.key.startsWith("Arrow"))) {
      const li = lanes.findIndex((l) => l.rows.some((r) => getId(r) === cursor));
      const next = lanes[li + (e.key === "ArrowRight" || e.key === "l" ? 1 : -1)];
      if (li < 0 || !next) return;
      e.preventDefault();
      if (e.shiftKey) drop(picked.has(cursor) ? chosen : [cursor], next.key);
      else {
        const at2 = lanes[li].rows.findIndex((r) => getId(r) === cursor);
        const land = next.rows[Math.min(at2, next.rows.length - 1)];
        if (land) {
          setCursor(getId(land));
          if (peekId) setPeekId(getId(land));
          reveal(getId(land));
        }
      }
    } else if (down || up) {
      if (!flatIds.length || (onControl && e.key.startsWith("Arrow"))) return;
      e.preventDefault();
      const next = flatIds[at < 0 ? 0 : Math.max(0, Math.min(flatIds.length - 1, at + (down ? 1 : -1)))];
      if (e.shiftKey) {
        pick([cursor ?? next, next], true);
        anchor.current = next;
      }
      setCursor(next);
      if (peekId) setPeekId(next);
      reveal(next);
    } else if ((e.key === "Delete" || e.key === "Backspace") && !onControl) {
      const destroy = bulkActions?.find((a) => a.deleteKey ?? a.id === "delete");
      const ids = chosen.length ? chosen : cursor && rowById.has(cursor) ? [cursor] : [];
      if (!destroy || !ids.length) return;
      e.preventDefault();
      // The cursor moves on to the next row still there.
      const next = flatIds.slice(at + 1).find((id) => !ids.includes(id)) ?? flatIds.slice(0, Math.max(at, 0)).findLast((id) => !ids.includes(id)) ?? null;
      runBulk(destroy, ids);
      setCursor(next);
    } else if ((e.key === "x" || e.key === "X") && cursor && at >= 0) {
      choose(cursor, e.shiftKey);
    } else if (e.key === "Enter" && !onControl && cursor && rowById.has(cursor)) {
      e.preventDefault();
      openRow(rowById.get(cursor) as T);
    } else if (e.key === " " && !onControl && peek && cursor && rowById.has(cursor)) {
      e.preventDefault();
      if (peekId === cursor) closePeek();
      else setPeekId(cursor);
    }
  };

  /* The three layouts. Each reads the same rows, selection, cursor and peek. */
  const board = boardCol && (
    <DataViewBoard
      cell={renderCell}
      column={boardCol}
      cursor={cursor}
      dense={dense}
      fields={cardFields}
      getId={getId}
      lanes={lanes}
      nameOf={nameOf}
      onChoose={choose}
      onDrop={onMove ? drop : undefined}
      onPress={press}
      peekId={peekId}
      picked={picked}
      primary={primary}
      summary={summary}
    />
  );

  const listView = (
    <div className="text-sm">
      {groups.map((g) => {
        const closed = groupCol ? folded.includes(g.key) : false;
        return (
          <div aria-label={groupCol ? g.key || "None" : undefined} key={g.key || "none"} role={groupCol ? "group" : undefined}>
            {groupCol && (
              <div className="sticky top-0 z-10 border-b bg-background px-4 py-1.5">
                <GroupToggle closed={closed} column={groupCol} count={g.rows.length} onToggle={() => fold(g.key)} summary={summary?.(g.rows)} value={g.key} />
              </div>
            )}
            {!closed &&
              g.rows.map((r) => {
                const id = getId(r);
                const tint = tintOf(id);
                const line = listLine.map((c) => formatOf(c, read(c, r))).filter(Boolean);
                return (
                  // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- the view's own keys drive rows
                  <div
                    className={cn("group/row relative flex cursor-pointer items-center gap-3 border-b px-4", groupCol ? "scroll-mt-9" : "scroll-mt-1", dense ? "py-1.5" : "py-2.5", tint || "hover:bg-accent/50")}
                    data-row={id}
                    key={id}
                    onClick={press(r)}
                    onMouseDown={(e) => e.shiftKey && e.preventDefault()}
                  >
                    {id === cursor && <span aria-hidden className="absolute inset-y-1 left-0 w-0.5 rounded-full bg-primary" />}
                    <DataViewRowCheck label={nameOf(r)} on={picked.has(id)} onChoose={(range) => choose(id, range)} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">
                        <Cell column={primary} ctx={ctx} row={r} value={read(primary, r)} />
                      </div>
                      {!dense && line.length > 0 && <div className="truncate text-muted-foreground text-xs">{line.join(" · ")}</div>}
                    </div>
                    {listMeta.map((c, i) => (
                      <div className={cn("shrink-0 whitespace-nowrap", alignOf(c) === "end" && "text-right tabular-nums", i > 0 && "max-sm:hidden")} key={c.id}>
                        <Cell column={c} ctx={ctx} row={r} value={read(c, r)} />
                      </div>
                    ))}
                  </div>
                );
              })}
          </div>
        );
      })}
    </div>
  );

  const tableView = (
    <table className="w-full border-separate border-spacing-0 text-sm">
      <thead className="sticky top-0 z-10 bg-background/95 text-left text-muted-foreground text-xs backdrop-blur">
        <tr>
          <th className="sticky left-0 z-1 w-10 min-w-10 border-b bg-background py-2 pl-4" scope="col">
            <Checkbox aria-label="Select all in view" checked={allIn ? true : someIn ? "indeterminate" : false} onCheckedChange={(on) => pick(flatIds, on === true || someIn)} />
          </th>
          {visible.map((c, i) => (
            <HeaderCell column={c} edge={edge} first={i === 0} key={c.id} onSort={(add) => sortBy(c, add)} sort={sort} />
          ))}
        </tr>
      </thead>
      {groups.map((g) => {
        const closed = groupCol ? folded.includes(g.key) : false;
        return (
          <tbody key={g.key || "none"}>
            {groupCol && (
              <tr>
                <td className="border-b bg-muted/40 py-1.5" colSpan={visible.length + 1}>
                  <GroupToggle className="sticky left-4" closed={closed} column={groupCol} count={g.rows.length} onToggle={() => fold(g.key)} summary={summary?.(g.rows)} value={g.key} />
                </td>
              </tr>
            )}
            {!closed &&
              g.rows.map((r) => {
                const id = getId(r);
                const on = picked.has(id);
                const tint = tintOf(id);
                return (
                  <tr
                    className={cn("group/row scroll-mt-9 scroll-mb-2 cursor-pointer", tint || "hover:bg-accent/50")}
                    data-row={id}
                    key={id}
                    onClick={press(r)}
                    onMouseDown={(e) => e.shiftKey && e.preventDefault()}
                  >
                    <td className={cn("sticky left-0 z-1 w-10 min-w-10 border-b bg-background pl-4", dense ? "py-1.5" : "py-2.5")}>
                      <span aria-hidden className={cn("pointer-events-none absolute inset-0", tint || "group-hover/row:bg-accent/50")} />
                      {id === cursor && <span aria-hidden className="absolute inset-y-1 left-0 w-0.5 rounded-full bg-primary" />}
                      <DataViewRowCheck label={nameOf(r)} on={on} onChoose={(range) => choose(id, range)} />
                    </td>
                    {visible.map((c, i) =>
                      i === 0 ? (
                        <td className={cn("sticky left-10 z-1 border-r border-b bg-background pr-5 font-medium transition-[border-color] duration-(--duration-fast)", widthClass(c, true), dense ? "py-1.5" : "py-2.5", edge ? "border-r-border" : "border-r-transparent")} key={c.id} style={widthVar(c)}>
                          <span aria-hidden className={cn("pointer-events-none absolute inset-0", tint || "group-hover/row:bg-accent/50")} />
                          <div className="relative max-w-40 truncate sm:max-w-80">
                            <Cell column={c} ctx={ctx} row={r} value={read(c, r)} />
                          </div>
                        </td>
                      ) : (
                        <td className={cn("whitespace-nowrap border-b pr-5", widthClass(c, false), dense ? "py-1.5" : "py-2.5", alignOf(c) === "end" && "text-right tabular-nums")} key={c.id} style={widthVar(c)}>
                          <Cell column={c} ctx={ctx} row={r} value={read(c, r)} />
                        </td>
                      ),
                    )}
                  </tr>
                );
              })}
          </tbody>
        );
      })}
    </table>
  );

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={cn("relative flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-background outline-none", className)} data-slot="data-view" onKeyDown={onKey} ref={root} tabIndex={-1}>
      {/* Views */}
      <div className="flex items-end gap-2 border-b px-3 sm:px-4">
        <div className="scrollbar-none -mb-px flex min-w-0 flex-1 items-end gap-0.5 overflow-x-auto overflow-y-hidden pt-2">
          {[{ id: DATA_VIEW_ALL, name: `All ${noun.other}`, state: base }, ...views].map((v) => {
            const on = v.id === activeId;
            const saved = v.id !== DATA_VIEW_ALL;
            if (renaming === v.id)
              return (
                <form
                  className="pb-1.5"
                  key={v.id}
                  onSubmit={(e) => {
                    e.preventDefault();
                    rename(v.id, new FormData(e.currentTarget).get("name") as string);
                  }}
                >
                  <Input
                    aria-label="View name"
                    className="w-36"
                    defaultValue={v.name}
                    name="name"
                    onBlur={(e) => rename(v.id, e.currentTarget.value)}
                    onKeyDown={(e) => {
                      if (e.key !== "Escape") return;
                      e.stopPropagation();
                      e.currentTarget.value = v.name;
                      setRenaming(null);
                    }}
                    ref={focusSelect}
                    size="sm"
                  />
                </form>
              );
            return (
              <div className="relative flex shrink-0 items-center" key={v.id}>
                <button
                  aria-pressed={on}
                  className={cn("focus-ring relative flex items-center gap-1.5 rounded-t-md px-2.5 pt-1 pb-2.5 text-sm whitespace-nowrap transition-colors duration-(--duration-fast)", on ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
                  onClick={() => goView(v.id)}
                  onDoubleClick={() => saved && setRenaming(v.id)}
                  type="button"
                >
                  <span className="max-w-48 truncate">{v.name}</span>
                  <AnimatePresence initial={false}>
                    {on && dirty && (
                      <motion.span
                        animate={{ opacity: 1, scale: 1 }}
                        aria-label="Changed"
                        className="size-1.5 rounded-full bg-primary"
                        exit={{ opacity: 0, scale: 0.8 }}
                        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
                        role="img"
                        transition={{ duration: duration.fast, ease: ease.out }}
                      />
                    )}
                  </AnimatePresence>
                  {on && <motion.span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-foreground" layoutId={`${uid}-view`} transition={reduce ? { duration: 0 } : spring.snappy} />}
                </button>
                {on && saved && (
                  <Menu>
                    <MenuTrigger render={<Button aria-label={`${v.name} options`} className="-ml-1.5 mb-1.5" size="icon-xs" variant="ghost" />}>
                      <EllipsisIcon className="size-3.5" />
                    </MenuTrigger>
                    <MenuContent>
                      <MenuItem onSelect={() => setRenaming(v.id)}>Rename</MenuItem>
                      <MenuItem onSelect={() => duplicate(v)}>Duplicate</MenuItem>
                      <MenuSeparator />
                      <MenuItem destructive onSelect={() => remove(v)}>
                        Delete
                      </MenuItem>
                    </MenuContent>
                  </Menu>
                )}
              </div>
            );
          })}
        </div>
        <div className="flex shrink-0 items-center gap-1 pb-1.5">
          <AnimatePresence initial={false} mode="popLayout">
            {naming ? (
              <motion.form
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-1"
                exit={{ opacity: 0, transition: { duration: duration.instant } }}
                initial={{ opacity: 0, x: reduce ? 0 : 6 }}
                key="naming"
                onSubmit={(e) => {
                  e.preventDefault();
                  saveNew();
                }}
                transition={{ duration: duration.fast, ease: ease.out }}
              >
                <Input
                  aria-label="View name"
                  className="w-36"
                  onBlur={() => !draft.trim() && setNaming(false)}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => e.key === "Escape" && (e.stopPropagation(), setNaming(false), setDraft(""))}
                  placeholder="View name"
                  ref={focusSelect}
                  size="sm"
                  value={draft}
                />
                <Button size="xs" type="submit">
                  Save
                </Button>
              </motion.form>
            ) : (
              dirty && (
                <motion.div
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center gap-1"
                  exit={{ opacity: 0, transition: { duration: duration.instant } }}
                  initial={{ opacity: 0, x: reduce ? 0 : 6 }}
                  key="dirty"
                  transition={{ duration: duration.fast, ease: ease.out }}
                >
                  <Button aria-label="Reset view" onClick={reset} size="xs" variant="ghost">
                    <RotateCcwIcon className="size-3" />
                    <span className="max-sm:hidden">Reset</span>
                  </Button>
                  {active && (
                    <Button onClick={overwrite} size="xs" variant="secondary">
                      Save
                    </Button>
                  )}
                  <Button onClick={() => setNaming(true)} size="xs" variant={active ? "ghost" : "secondary"}>
                    <BookmarkIcon className="size-3" />
                    {active ? "Save as" : "Save view"}
                  </Button>
                </motion.div>
              )
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Tools */}
      <div className="flex flex-wrap items-center gap-1.5 border-b px-3 py-2 sm:px-4">
        <div className="relative max-sm:w-full">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label={`Search ${noun.other}`} className="w-52 pr-7 pl-7 max-sm:w-full" onChange={(e) => setQuery(e.target.value)} placeholder="Search" ref={search} size="sm" type="search" value={query} />
          {query ? (
            <button aria-label="Clear search" className="focus-ring absolute top-1/2 right-0 grid size-6 -translate-y-1/2 place-items-center rounded text-muted-foreground transition-colors duration-(--duration-fast) hover:text-foreground" onClick={() => setQuery("")} type="button">
              <XIcon className="size-3" variant="stroke" />
            </button>
          ) : (
            <Kbd className="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2 max-sm:hidden">/</Kbd>
          )}
        </div>
        {quick && (
          <div className="scrollbar-none -mx-1 max-w-full overflow-x-auto overflow-y-hidden px-1 max-sm:order-last max-sm:w-full">
            <FilterChips
              all="All"
              aria-label={quick.label}
              className="flex-nowrap"
              multiple
              onValueChange={(values) => setFilter(quick.id, values.length ? { type: "select", values } : null)}
              options={choices(quick)}
              value={filters[quick.id]?.type === "select" ? (filters[quick.id] as { values: string[] }).values : []}
            />
          </div>
        )}
        {addable.length > 0 && (
          <Menu>
            <MenuTrigger render={<Button size="sm" variant="ghost" />}>
              <ListFilterIcon className="size-3.5" /> Filter
            </MenuTrigger>
            <MenuContent>
              {addable.map((c) => (
                <MenuItem
                  key={c.id}
                  onSelect={() => {
                    setFilter(c.id, emptyFilter(c.filter as NonNullable<typeof c.filter>));
                    setEditing(c.id);
                  }}
                >
                  {c.label}
                </MenuItem>
              ))}
            </MenuContent>
          </Menu>
        )}
        <div className="ml-auto flex items-center gap-1">
          <Button aria-label={chosen.length ? `Export ${chosen.length} selected` : "Export view"} disabled={shown.length === 0} onClick={() => exportRows(chosen.length ? chosenRows : shown)} size="icon-sm" title={chosen.length ? `Export ${chosen.length} selected` : "Export view"} variant="ghost">
            <DownloadIcon className="size-3.5" />
          </Button>
          {groupable.length > 0 && (
            <Menu>
              <MenuTrigger render={<Button aria-label={layout === "board" ? "Board columns" : "Group"} size="sm" variant={groupCol || boardCol ? "secondary" : "ghost"} />}>
                <LayersIcon className="size-3.5" />
                <span className="max-sm:sr-only">{boardCol ? boardCol.label : groupCol ? groupCol.label : "Group"}</span>
              </MenuTrigger>
              <MenuContent align="end">
                <MenuRadioGroup
                  onValueChange={(v) => {
                    update(() => ({ group: v === "none" ? null : String(v) }));
                    setFolded([]);
                  }}
                  value={boardCol ? boardCol.id : (group ?? "none")}
                >
                  {layout !== "board" && <MenuRadioItem value="none">None</MenuRadioItem>}
                  {groupable.map((c) => (
                    <MenuRadioItem key={c.id} value={c.id}>
                      {c.label}
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </MenuContent>
            </Menu>
          )}
          <Popover>
            <PopoverTrigger render={<Button size="sm" variant="ghost" />}>
              <PanelsTopLeftIcon className="size-3.5" />
              <span className="max-sm:sr-only">Columns</span>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64 p-2">
              <ColumnsPanel
                arranged={arranged}
                density={density}
                hidden={hidden}
                onDensity={(d) => update(() => ({ density: d }))}
                onHidden={(ids) => update(() => ({ hidden: ids }))}
                onOrder={(ids) => update(() => ({ order: ids }))}
                onReset={() => update(() => ({ hidden: base.hidden, order: base.order }))}
                primary={primary}
                touched={arranged.some((c, i) => c.id !== columns[i + 1]?.id) || hidden.join() !== columns.filter((c) => c.hidden).map((c) => c.id).join()}
              />
            </PopoverContent>
          </Popover>
          {allowed.length > 1 && (
            <SegmentedControl aria-label="Layout" className="ml-1" onValueChange={(v) => v && switchLayout(v as DataViewLayout)} value={layout}>
              {LAYOUTS.filter((l) => allowed.includes(l.id)).map(({ Icon, id, label }) => (
                <SegmentedControlItem aria-label={label} key={id} size="sm" title={label} value={id}>
                  <Icon className="size-3.5" />
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          )}
          {actions && <div className="ml-1 flex items-center gap-1.5">{actions}</div>}
        </div>
      </div>

      {/* Filters in use */}
      <AnimatePresence initial={false}>
        {tokens.length > 0 && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden border-b"
            exit={{ height: 0, opacity: 0 }}
            initial={{ height: 0, opacity: 0 }}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 sm:px-4">
              {tokens.map((id) => {
                const c = byId.get(id) as DataViewColumn<T>;
                return (
                  <FilterToken
                    choices={filters[id].type === "select" ? choices(c) : undefined}
                    column={c}
                    filter={filters[id]}
                    key={id}
                    onChange={(f) => setFilter(id, f)}
                    onOpenChange={(open) => {
                      setEditing(open ? id : null);
                      if (!open && !isActive(filters[id])) setFilter(id, null);
                    }}
                    onRemove={() => setFilter(id, null)}
                    open={editing === id}
                  />
                );
              })}
              {activeCount > 1 && (
                <button className="focus-ring h-6 rounded px-1.5 text-muted-foreground text-xs transition-colors duration-(--duration-fast) hover:text-foreground" onClick={() => setFilters(() => ({}))} type="button">
                  Clear
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Rows */}
      <div
        className="min-h-0 flex-1 overflow-auto"
        onScroll={(e) => {
          const past = e.currentTarget.scrollLeft > 0;
          if (past !== edge) setEdge(past);
        }}
      >
        <ContentSwap className="h-full" id={`${activeId}:${layout}`}>
          {rows.length === 0 ? (
            (empty ?? <Blank icon={<SearchXIcon className="size-5" />} title={`No ${noun.other} yet`} />)
          ) : shown.length === 0 ? (
            <Blank
              action={
                <Button onClick={clearAll} size="sm" variant="outline">
                  Clear filters
                </Button>
              }
              icon={<SearchXIcon className="size-5" />}
              title="No matches"
            />
          ) : layout === "board" && boardCol ? (
            board
          ) : layout === "list" ? (
            listView
          ) : (
            tableView
          )}
        </ContentSwap>
      </div>

      <footer className="flex items-center gap-2 border-t px-3 py-2 text-muted-foreground text-xs sm:px-4">
        <span className="shrink-0 tabular-nums">
          {shown.length === rows.length ? shown.length : `${shown.length} of ${rows.length}`} {rows.length === 1 ? noun.one : noun.other}
        </span>
        {summary && shown.length > 0 && <span className="min-w-0 truncate tabular-nums">· {summary(shown)}</span>}
        <span className="ml-auto hidden items-center gap-1 sm:flex">
          <Kbd>J</Kbd>
          <Kbd>K</Kbd>
          <Kbd>X</Kbd>
          {peek && <Kbd>Space</Kbd>}
        </span>
      </footer>

      <PeekPanel aria-label={peeked ? dataViewText(primary.value(peeked)) : undefined} className="z-30" data-peek="" draggable onClose={closePeek} onSizeChange={changePeekSize} open={!!(peeked && peek)} size={peekSize}>
        {peeked && peek && (
          <>
            <div className="flex items-center gap-2 border-b px-3 py-2">
              <div className="min-w-0 flex-1 truncate font-medium text-sm">
                <Cell column={primary} ctx={ctx} row={peeked} value={read(primary, peeked)} />
              </div>
              <PeekPanelExpand />
              {onOpen && (
                <Button aria-label="Open" onClick={() => onOpen(peeked)} size="icon-xs" variant="ghost">
                  <PanelRightIcon className="size-3.5" />
                </Button>
              )}
              <Button aria-label="Close" onClick={closePeek} size="icon-xs" variant="ghost">
                <XIcon className="size-3.5" variant="stroke" />
              </Button>
            </div>
            <PeekPanelBody className="p-3">
              <ContentSwap id={peekId ?? ""}>{peek(peeked, { close: closePeek })}</ContentSwap>
            </PeekPanelBody>
            {footer != null && footer !== false && <div className="shrink-0 border-t p-2">{footer}</div>}
          </>
        )}
      </PeekPanel>

      <SelectionBar className={cn("absolute inset-x-0 bottom-12 mx-auto w-[min(40rem,calc(100%-2rem))]", peeked && peek && peekSize === "side" && "sm:right-[20.5rem] sm:w-[min(40rem,calc(100%-22.5rem))]", peeked && peek && peekSize === "half" && "sm:right-1/2 sm:w-[min(40rem,calc(50%-2rem))]")} count={chosen.length} noun={noun.one} plural={noun.other} onClear={clearPicked} summary={summary && chosenRows.length > 0 ? summary(chosenRows) : undefined}>
        {bulkActions?.map((a) => (
          <Button
            key={a.id}
            onClick={() => runBulk(a, chosen)}
            size="sm"
            variant={a.tone === "destructive" ? "destructive-outline" : "secondary"}
          >
            {a.icon}
            <span className={cn(a.icon && "max-sm:sr-only")}>{a.label}</span>
          </Button>
        ))}
        <Button aria-label="Export" onClick={() => exportRows(chosenRows)} size="sm" variant="secondary">
          <DownloadIcon className="size-3.5" />
          <span className="max-sm:sr-only">Export</span>
        </Button>
      </SelectionBar>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className={cn("absolute right-3 z-40 flex", chosen.length ? "bottom-28" : "bottom-12", peeked && peek && peekSize === "side" && "sm:right-[21.5rem]", peeked && peek && peekSize === "half" && "sm:right-[calc(50%+0.5rem)]", "max-w-[calc(100%-1.5rem)] items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md")}
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: reduce ? 0 : 6 }}
            initial={{ opacity: 0, y: reduce ? 0 : 6 }}
            key={toast.id}
            role="status"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <span className="min-w-0 max-w-64 truncate" title={toast.text}>
              {toast.text}
            </span>
            {toast.undo && (
              <button
                className="focus-ring flex h-6 shrink-0 items-center gap-1.5 rounded font-medium text-primary hover:underline"
                onClick={() => {
                  toast.undo?.();
                  setToast(null);
                }}
                type="button"
              >
                Undo <Kbd className="max-sm:hidden">⌘Z</Kbd>
              </button>
            )}
            <button aria-label="Dismiss" className="focus-ring -mr-1.5 grid size-6 shrink-0 place-items-center rounded text-muted-foreground transition-colors duration-(--duration-fast) hover:text-foreground" onClick={() => setToast(null)} type="button">
              <XIcon className="size-3" variant="stroke" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Parts                                                               */
/* ------------------------------------------------------------------ */

function Cell<T>({ column: c, row, value: v, ctx }: { column: DataViewColumn<T>; row: T; value: DataViewValue; ctx: DataViewCellContext }) {
  if (c.render) return <>{c.render(row, ctx)}</>;
  if (isBlank(v)) return <span className="text-muted-foreground">—</span>;
  const text = formatOf(c, v);
  return searchable(c) ? <DataViewHighlight query={ctx.query} text={text} /> : <>{text}</>;
}

/** A column's minimum width, through a variable so the pinned first column can stay narrow on phones. */
const widthVar = <T,>(c: DataViewColumn<T>) => (c.width ? ({ "--col-w": `${c.width}px` } as React.CSSProperties) : undefined);
const widthClass = <T,>(c: DataViewColumn<T>, first: boolean) => (c.width ? (first ? "min-w-36 sm:min-w-(--col-w)" : "min-w-(--col-w)") : undefined);

function GroupToggle<T>({ column, value, count, summary, closed, onToggle, className }: { column: DataViewColumn<T>; value: string; count: number; summary?: React.ReactNode; closed: boolean; onToggle: () => void; className?: string }) {
  return (
    <button aria-expanded={!closed} className={cn("focus-ring inline-flex max-w-full items-center gap-2 rounded text-xs", className)} onClick={onToggle} type="button">
      <ArrowRightIcon className={cn("size-3 shrink-0 text-muted-foreground transition-transform duration-(--duration-fast) ease-out", !closed && "rotate-90")} variant="stroke" />
      <span className="min-w-0 truncate font-medium">{value ? (column.renderValue?.(value) ?? value) : "None"}</span>
      <span className="shrink-0 text-muted-foreground tabular-nums">
        {count}
        {summary && <> · {summary}</>}
      </span>
    </button>
  );
}

function HeaderCell<T>({ column: c, first, edge, sort, onSort }: { column: DataViewColumn<T>; first: boolean; edge: boolean; sort: DataViewSortKey[]; onSort: (add: boolean) => void }) {
  const at = sort.findIndex((k) => k.id === c.id);
  const key = sort[at];
  const end = alignOf(c) === "end";
  const Arrow = key?.dir === "desc" ? ArrowDownIcon : ArrowUpIcon;
  return (
    <th
      aria-sort={key ? (key.dir === "asc" ? "ascending" : "descending") : undefined}
      className={cn(
        "whitespace-nowrap border-b py-2 pr-5 font-normal",
        first && "sticky left-10 z-1 border-r bg-background transition-[border-color] duration-(--duration-fast)",
        widthClass(c, first),
        first && (edge ? "border-r-border" : "border-r-transparent"),
        end && "text-right",
      )}
      scope="col"
      style={widthVar(c)}
    >
      {sortable(c) ? (
        <button
          className={cn("focus-ring group/sort inline-flex items-center gap-1 rounded hover:text-foreground", end && "flex-row-reverse", key && "text-foreground")}
          onClick={(e) => onSort(e.shiftKey)}
          title="Shift-click to sort by more than one column"
          type="button"
        >
          {c.label}
          <span className="relative inline-flex">
            <Arrow className={cn("size-3 transition-opacity duration-(--duration-fast)", key ? "opacity-100" : "opacity-0 group-hover/sort:opacity-40")} variant="stroke" />
            {key && sort.length > 1 && <span className="absolute -top-1.5 -right-1.5 font-mono text-2xs tabular-nums">{at + 1}</span>}
          </span>
        </button>
      ) : (
        c.label
      )}
    </th>
  );
}

function FilterToken<T>({
  column: c,
  filter,
  choices,
  open,
  onOpenChange,
  onChange,
  onRemove,
}: {
  column: DataViewColumn<T>;
  filter: DataViewFilter;
  choices?: { value: string; label: string; count: number }[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (f: DataViewFilter) => void;
  onRemove: () => void;
}) {
  const reduce = useReducedMotion();
  const type = typeOf(c);
  const fmt = (v: number | string) => formatOf(c, type === "number" ? Number(v) : v);
  let said = "";
  if (filter.type === "select") said = filter.values.length === 0 ? "" : filter.values.length === 1 ? filter.values[0] || "None" : `${filter.values[0] || "None"} +${filter.values.length - 1}`;
  else if (filter.type === "text") said = filter.text.trim() ? `“${filter.text.trim()}”` : "";
  else if (filter.from != null && filter.to != null) said = `${fmt(filter.from)}–${fmt(filter.to)}`;
  else if (filter.from != null) said = `≥ ${fmt(filter.from)}`;
  else if (filter.to != null) said = `≤ ${fmt(filter.to)}`;

  return (
    <motion.span
      animate={{ opacity: 1, scale: 1 }}
      className="inline-flex h-7 items-center overflow-hidden rounded-md border bg-card text-xs shadow-xs"
      initial={reduce ? false : { opacity: 0, scale: 0.96 }}
      transition={{ duration: duration.fast, ease: ease.out }}
    >
      <Popover onOpenChange={onOpenChange} open={open}>
        <PopoverTrigger render={<button className="focus-ring flex h-full min-w-0 items-center gap-1.5 px-2 transition-colors duration-(--duration-fast) hover:bg-accent focus-visible:bg-accent" type="button" />}>
          <span className="text-muted-foreground">{c.label}</span>
          {said ? <span className="max-w-40 truncate font-medium tabular-nums" title={said}>{said}</span> : <PlusIcon className="size-3 text-muted-foreground" variant="stroke" />}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80">
          {filter.type === "select" && choices && (
            <FilterChips aria-label={c.label} multiple onValueChange={(values) => onChange({ type: "select", values })} options={choices} value={filter.values} />
          )}
          {filter.type === "text" && (
            <Input aria-label={`${c.label} contains`} onChange={(e) => onChange({ text: e.target.value, type: "text" })} placeholder="Contains" size="sm" value={filter.text} />
          )}
          {filter.type === "range" && type === "date" && (
            <div className="flex items-center gap-2">
              <DatePicker
                aria-label={`${c.label} from`}
                max={typeof filter.to === "string" ? filter.to : undefined}
                onValueChange={(from) => onChange({ ...filter, from })}
                quickPicks={false}
                value={typeof filter.from === "string" ? filter.from : null}
              />
              <span className="text-muted-foreground">–</span>
              <DatePicker
                aria-label={`${c.label} to`}
                min={typeof filter.from === "string" ? filter.from : undefined}
                onValueChange={(to) => onChange({ ...filter, to })}
                quickPicks={false}
                value={typeof filter.to === "string" ? filter.to : null}
              />
            </div>
          )}
          {filter.type === "range" && type !== "date" && (
            <div className="flex items-center gap-2">
              <NumberInput
                aria-label={`${c.label} from`}
                max={typeof filter.to === "number" ? filter.to : undefined}
                onValueChange={(from) => onChange({ ...filter, from })}
                value={typeof filter.from === "number" ? filter.from : null}
              />
              <span className="text-muted-foreground">–</span>
              <NumberInput
                aria-label={`${c.label} to`}
                min={typeof filter.from === "number" ? filter.from : undefined}
                onValueChange={(to) => onChange({ ...filter, to })}
                value={typeof filter.to === "number" ? filter.to : null}
              />
            </div>
          )}
        </PopoverContent>
      </Popover>
      <button aria-label={`Remove ${c.label} filter`} className="focus-ring flex h-full shrink-0 items-center border-l px-1.5 text-muted-foreground transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground focus-visible:bg-accent focus-visible:text-foreground" onClick={onRemove} type="button">
        <XIcon className="size-3" variant="stroke" />
      </button>
    </motion.span>
  );
}

const ROW = 32;

/**
 * Which columns show and in what order, plus density. Rows keep their
 * place in the DOM and slide to their slot, so a drag never loses its
 * pointer; the arrow keys on a grip move it too.
 */
function ColumnsPanel<T>({
  primary,
  arranged,
  hidden,
  density,
  touched,
  onOrder,
  onHidden,
  onDensity,
  onReset,
}: {
  primary: DataViewColumn<T>;
  arranged: DataViewColumn<T>[];
  hidden: string[];
  density: DataViewDensity;
  touched: boolean;
  onOrder: (ids: string[]) => void;
  onHidden: (ids: string[]) => void;
  onDensity: (d: DataViewDensity) => void;
  onReset: () => void;
}) {
  const reduce = useReducedMotion();
  const [drag, setDrag] = React.useState<{ id: string; from: number; y: number } | null>(null);
  const start = React.useRef(0);
  const ids = arranged.map((c) => c.id);
  const stable = arranged.toSorted((a, b) => collator.compare(a.id, b.id));

  /** The order while dragging: the dragged column lifted out and dropped at the nearest slot. */
  const live = React.useMemo(() => {
    if (!drag) return ids;
    const to = Math.max(0, Math.min(ids.length - 1, Math.round((drag.from * ROW + drag.y) / ROW)));
    const rest = ids.filter((id) => id !== drag.id);
    return [...rest.slice(0, to), drag.id, ...rest.slice(to)];
  }, [drag, ids]);

  const move = (id: string, by: number) => {
    const i = ids.indexOf(id);
    const to = i + by;
    if (to < 0 || to >= ids.length) return;
    const next = ids.filter((x) => x !== id);
    next.splice(to, 0, id);
    onOrder(next);
  };
  const toggle = (id: string, on: boolean) => onHidden(on ? hidden.filter((h) => h !== id) : [...hidden, id]);

  return (
    <div className="flex flex-col gap-2">
      <SegmentedControl aria-label="Density" className="w-full" onValueChange={(v) => v && onDensity(v as DataViewDensity)} value={density}>
        <SegmentedControlItem size="sm" value="roomy">
          Roomy
        </SegmentedControlItem>
        <SegmentedControlItem size="sm" value="dense">
          Dense
        </SegmentedControlItem>
      </SegmentedControl>
      <div className="flex flex-col">
        <div className="flex h-8 items-center gap-2 px-1.5 text-sm">
          <span className="w-4" />
          <Checkbox aria-label={primary.label} checked disabled />
          <span className="truncate">{primary.label}</span>
        </div>
        <div className="relative" style={{ height: arranged.length * ROW }}>
          {stable.map((c) => {
            const slot = live.indexOf(c.id);
            const lifted = drag?.id === c.id;
            const on = !hidden.includes(c.id);
            return (
              <motion.div
                animate={{ y: lifted && drag ? drag.from * ROW + drag.y : slot * ROW }}
                className={cn("absolute inset-x-0 top-0 flex h-8 items-center gap-2 rounded-md px-1.5 text-sm", lifted ? "z-1 bg-popover shadow-md ring-1 ring-border" : "hover:bg-accent")}
                initial={false}
                key={c.id}
                transition={lifted || reduce ? { duration: 0 } : spring.snappy}
              >
                <button
                  aria-label={`Move ${c.label}`}
                  className={cn("focus-ring -ml-0.5 grid size-5 touch-none place-items-center rounded text-muted-foreground hover:text-foreground", lifted ? "cursor-grabbing" : "cursor-grab")}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                      e.preventDefault();
                      move(c.id, e.key === "ArrowUp" ? -1 : 1);
                    }
                  }}
                  onPointerCancel={() => setDrag(null)}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    start.current = e.clientY;
                    setDrag({ from: ids.indexOf(c.id), id: c.id, y: 0 });
                  }}
                  onPointerMove={(e) => {
                    if (drag?.id !== c.id) return;
                    const y = Math.max(-drag.from * ROW, Math.min((ids.length - 1 - drag.from) * ROW, e.clientY - start.current));
                    setDrag({ ...drag, y });
                  }}
                  onPointerUp={() => {
                    if (drag?.id === c.id && live.join() !== ids.join()) onOrder(live);
                    setDrag(null);
                  }}
                  type="button"
                >
                  <GripVerticalIcon className="size-3.5" variant="stroke" />
                </button>
                <Checkbox aria-label={c.label} checked={on} onCheckedChange={(v) => toggle(c.id, v === true)} />
                <button className={cn("min-w-0 flex-1 truncate text-left", !on && "text-muted-foreground")} onClick={() => toggle(c.id, !on)} tabIndex={-1} type="button">
                  {c.label}
                </button>
              </motion.div>
            );
          })}
        </div>
      </div>
      {touched && (
        <Button className="self-start" onClick={onReset} size="xs" variant="ghost">
          Reset
        </Button>
      )}
    </div>
  );
}

/** A value for CSV: tags joined with semicolons, the rest as plain text. */
const csvText = (v: DataViewValue) => (Array.isArray(v) ? v.join("; ") : dataViewText(v));
const csvCell = (v: string | number) => {
  const text = String(v);
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

function download(name: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([`\uFEFF${text}`], { type: "text/csv;charset=utf-8" }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

/** Focuses a field as it mounts and selects its text, for naming in place. */
function focusSelect(el: HTMLInputElement | null) {
  el?.focus();
  el?.select();
}

function Blank({ icon, title, action }: { icon: React.ReactNode; title: string; action?: React.ReactNode }) {
  return (
    <div className="flex h-full min-h-48 flex-col items-center justify-center gap-3 p-8 text-center">
      <span className="grid size-10 place-items-center rounded-xl border bg-card text-muted-foreground shadow-xs">{icon}</span>
      <p className="font-medium text-sm">{title}</p>
      {action}
    </div>
  );
}

/** True below 640px wide, after mount (false on the server, so the first paint matches). */
function usePhone() {
  return React.useSyncExternalStore(
    (onChange) => {
      const q = window.matchMedia("(max-width: 639px)");
      q.addEventListener("change", onChange);
      return () => q.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(max-width: 639px)").matches,
    () => false,
  );
}
