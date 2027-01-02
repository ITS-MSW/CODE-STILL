import AccordionPreview from "../previews/components/accordion";
import AlertPreview from "../previews/components/alert";
import AlertDialogPreview from "../previews/components/alert-dialog";
import AutocompletePreview from "../previews/components/autocomplete";
import BreadcrumbPreview from "../previews/components/breadcrumb";
import ButtonPreview from "../previews/components/button";
import CaesuraButtonPreview from "../previews/components/caesura-button";
import CalendarPreview from "../previews/components/calendar";
import CardPreview from "../previews/components/card";
import CheckboxPreview from "../previews/components/checkbox";
import CollapsiblePreview from "../previews/components/collapsible";
import ComboboxPreview from "../previews/components/combobox";
import ContextMenuPreview from "../previews/components/context-menu";
import CountBadgePreview from "../previews/components/count-badge";
import DialogPreview from "../previews/components/dialog";
import DrawerPreview from "../previews/components/drawer";
import EmptyPreview from "../previews/components/empty";
import FieldPreview from "../previews/components/field";
import FileIconPreview from "../previews/components/file-icon";
import ApprovalCardPreview from "../previews/components/approval-card";
import PermissionPickerPreview from "../previews/components/permission-picker";
import FacetListPreview from "../previews/components/facet-list";
import FilterChipsPreview from "../previews/components/filter-chips";
import GradientAvatarPreview from "../previews/components/gradient-avatar";
import ButtonGroupPreview from "../previews/components/button-group";
import InputPreview from "../previews/components/input";
import KbdPreview from "../previews/components/kbd";
import MenuPreview from "../previews/components/menu";
import NumberInputPreview from "../previews/components/number-input";
import OTPInputPreview from "../previews/components/otp-input";
import PaginationPreview from "../previews/components/pagination";
import PopoverPreview from "../previews/components/popover";
import HoverCardPreview from "../previews/components/hover-card";
import ProgressPreview from "../previews/components/progress";
import PropertyListPreview from "../previews/components/property-list";
import RadioCardPreview from "../previews/components/radio-card";
import RadioGroupPreview from "../previews/components/radio-group";
import RelativeTimePreview from "../previews/components/relative-time";
import SegmentedControlPreview from "../previews/components/segmented-control";
import SegmentedProgressPreview from "../previews/components/segmented-progress";
import SelectPreview from "../previews/components/select";
import ScrollAreaPreview from "../previews/components/scroll-area";
import SignalBarsPreview from "../previews/components/signal-bars";
import SliderPreview from "../previews/components/slider";
import StagePreview from "../previews/components/stage-stepper";
import StatPreview from "../previews/components/stat";
import StatusPillPreview from "../previews/components/status-pill";
import SwitchPreview from "../previews/components/switch";
import TablePreview from "../previews/components/table";
import TabsPreview from "../previews/components/tabs";
import TagPreview from "../previews/components/tag";
import ToastPreview from "../previews/components/toast";
import ToggleGroupPreview from "../previews/components/toggle-group";
import ToolbarPreview from "../previews/components/toolbar";
import TooltipPreview from "../previews/components/tooltip";
import TagInputPreview from "../previews/components/tag-input";
import MoneyInputPreview from "../previews/components/money-input";
import CodeEntryPreview from "../previews/components/code-entry";
import PasswordFieldPreview from "../previews/components/password-field";
import SplitButtonPreview from "../previews/components/split-button";
import RatingPreview from "../previews/components/rating";
import SlotPickerPreview from "../previews/components/slot-picker";
import SuggestedEditsPreview from "../previews/components/suggested-edits";
import UploadQueuePreview from "../previews/components/upload-queue";
import ColourFieldPreview from "../previews/components/colour-field";
import PhoneFieldPreview from "../previews/components/phone-field";
import SignaturePadPreview from "../previews/components/signature-pad";
import ShortcutHintsPreview from "../previews/components/shortcut-hints";
import NotchPreview from "../previews/components/notch";
import DatePickerPreview from "../previews/components/date-picker";
import TimePickerPreview from "../previews/components/time-picker";
import DateRangePickerPreview from "../previews/components/date-range-picker";
import FileTriggerPreview from "../previews/components/file-trigger";
import HighlightPreview from "../previews/components/highlight";
import PeekPanelPreview from "../previews/components/peek-panel";
import AgentMarkPreview from "../previews/components/agent-mark";
import BreathingMarkPreview from "../previews/components/breathing-mark";
import EffortDialPreview from "../previews/components/effort-dial";
import ModelPickerPreview from "../previews/components/model-picker";
import type { Entry } from "../types";

const ui = (...names: string[]) => names.map((n) => `components/base/${n}.tsx`);
const base = ["@ui-sdk/react"];

export const components: Entry[] = [
  // Actions
  { Preview: ButtonPreview, category: "Actions", dependencies: base, description: "Primary, outline, secondary, ghost and destructive actions in five sizes, with a pending state that waits for its action.", files: ui("button", "spinner"), name: "Button", section: "components", slug: "button", size: "md" },
  { Preview: CaesuraButtonPreview, aka: ["confirm", "undo", "hold to confirm", "send", "delete"], category: "Actions", dependencies: ["motion"], description: "A pause before anything that sends, pays or deletes: it breathes before acting so you can stop it, then leaves a ‖ Undo for five seconds.", files: ui("caesura-button"), name: "Caesura Button", noWorstCase: true, section: "components", size: "md", slug: "caesura-button" },
  { Preview: ButtonGroupPreview, category: "Actions", dependencies: base, description: "Buttons fused into one control, like a split button or a record's action bar.", files: ui("button-group"), name: "Button Group", section: "components", slug: "button-group", size: "sm", noWorstCase: true },
  { Preview: ToggleGroupPreview, aka: ["view switcher"], category: "Actions", dependencies: base, description: "Pressable toggles for view switches and favorites.", files: ui("toggle"), name: "Toggle Group", section: "components", slug: "toggle-group", size: "sm", noWorstCase: true },
  { Preview: SegmentedControlPreview, aka: ["tabs", "switch"], category: "Actions", dependencies: base, description: "A pill track whose indicator glides to the chosen option. Week or month, monthly or annual.", files: ui("segmented-control"), name: "Segmented Control", section: "components", slug: "segmented-control", size: "sm" },
  { Preview: ToolbarPreview, category: "Actions", dependencies: base, description: "A row of tools with roving focus, for editors and canvases.", files: ui("toolbar"), name: "Toolbar", section: "components", slug: "toolbar", size: "sm", noWorstCase: true },

  // Forms
  { Preview: InputPreview, category: "Forms", dependencies: base, description: "Text inputs, add-ons for icons and prefixes, and textareas.", files: ui("input", "textarea"), name: "Input", section: "components", slug: "input", size: "sm" },
  { Preview: SelectPreview, category: "Forms", dependencies: base, description: "Pick one option from a short list.", files: ui("select"), name: "Select", section: "components", slug: "select" },
  { Preview: ComboboxPreview, aka: ["picker"], category: "Forms", dependencies: base, description: "Type to filter a long list, like choosing a customer.", files: ui("combobox"), name: "Combobox", section: "components", slug: "combobox", size: "sm", height: 380 },
  { Preview: AutocompletePreview, category: "Forms", dependencies: base, description: "Free text with suggestions as you type.", files: ui("autocomplete"), name: "Autocomplete", section: "components", slug: "autocomplete", noWorstCase: true },
  { Preview: CheckboxPreview, category: "Forms", dependencies: base, description: "Checkboxes, alone or grouped, with long labels that wrap.", files: ui("checkbox", "label"), name: "Checkbox", section: "components", slug: "checkbox", size: "sm" },
  { Preview: RadioGroupPreview, category: "Forms", dependencies: base, description: "One choice from a few, with a hint under each option.", files: ui("radio-group"), name: "Radio Group", section: "components", slug: "radio-group", noWorstCase: true },
  { Preview: RadioCardPreview, aka: ["plan picker"], category: "Forms", dependencies: base, description: "Selectable cards for plans and options, price on the right.", files: ui("radio-card", "radio-group"), name: "Radio Card", section: "components", slug: "radio-card", size: "md" },
  { Preview: SwitchPreview, category: "Forms", dependencies: base, description: "On and off settings, in a settings list.", files: ui("switch"), name: "Switch", section: "components", slug: "switch", noWorstCase: true },
  { Preview: SliderPreview, category: "Forms", dependencies: base, description: "Pick a value or a range by dragging.", files: ui("slider"), name: "Slider", section: "components", slug: "slider", size: "sm", noWorstCase: true },
  { Preview: NumberInputPreview, aka: ["seat stepper"], category: "Forms", dependencies: base, description: "A number with steppers: seats, quantities, durations.", files: ui("number-input"), name: "Number Input", section: "components", slug: "number-input", noWorstCase: true },
  { Preview: OTPInputPreview, category: "Forms", dependencies: base, description: "One box per digit for codes.", files: ui("otp-input"), name: "OTP Input", section: "components", slug: "otp-input", noWorstCase: true },
  { Preview: FieldPreview, category: "Forms", dependencies: base, description: "Label, control, description and error wired together, grouped in fieldsets, validated by the form.", files: ui("field", "label"), name: "Field & Form", section: "components", slug: "field", size: "sm", noWorstCase: true, height: 460 },
  { Preview: CalendarPreview, category: "Forms", dependencies: base, description: "A month calendar for picking dates.", files: ui("calendar"), name: "Calendar", section: "components", slug: "calendar", size: "md", noWorstCase: true, height: 420 },

  // Overlays
  { Preview: DialogPreview, aka: ["modal"], category: "Overlays", dependencies: base, description: "A focused task over the page. Stays centered, scales in softly.", files: ui("dialog"), name: "Dialog", section: "components", slug: "dialog", noWorstCase: true },
  { Preview: AlertDialogPreview, aka: ["confirm"], category: "Overlays", dependencies: base, description: "Asks before something that can't be undone.", files: ui("alert-dialog"), name: "Alert Dialog", section: "components", slug: "alert-dialog" },
  { Preview: DrawerPreview, category: "Overlays", dependencies: base, description: "A panel from any edge: a side sheet for records, or a bottom sheet you can swipe away.", files: ui("drawer"), name: "Drawer", section: "components", slug: "drawer", size: "sm", noWorstCase: true },
  { Preview: PeekPanelPreview, aka: ["peek", "side panel", "detail panel", "resizable panel", "expand panel"], category: "Overlays", dependencies: ["motion"], description: "A detail panel over a list: expands half or full by its content, drags to resize or close.", files: ui("peek-panel"), name: "Peek Panel", section: "components", size: "md", slug: "peek-panel" },
  { Preview: ModelPickerPreview, aka: ["model select", "llm picker", "reasoning effort", "agent model"], category: "Overlays", dependencies: base, description: "The model an agent runs on, from a compact trigger with effort as bars. A locked model says why.", files: ui("model-picker"), name: "Model Picker", section: "components", size: "sm", slug: "model-picker" },
  { Preview: PopoverPreview, category: "Overlays", dependencies: base, description: "Rich content anchored to its trigger, growing out of it.", files: ui("popover"), name: "Popover", section: "components", slug: "popover", noWorstCase: true },
  { Preview: TooltipPreview, category: "Overlays", dependencies: base, description: "Short labels for icon buttons. After the first, neighbors open instantly.", files: ui("tooltip"), name: "Tooltip", section: "components", slug: "tooltip", noWorstCase: true },
  { Preview: HoverCardPreview, aka: ["preview card"], category: "Overlays", dependencies: base, description: "A peek at a linked record on hover.", files: ui("hover-card"), name: "Hover Card", section: "components", slug: "hover-card", noWorstCase: true },
  { Preview: MenuPreview, aka: ["dropdown"], category: "Overlays", dependencies: base, description: "Actions for a row or record, with groups, shortcuts and checkable items.", files: ui("menu"), name: "Menu", section: "components", slug: "menu", size: "sm", noWorstCase: true },
  { Preview: ContextMenuPreview, category: "Overlays", dependencies: base, description: "The same actions on right-click.", files: ui("menu"), name: "Context Menu", section: "components", slug: "context-menu", noWorstCase: true },
  { Preview: ToastPreview, aka: ["notification", "undo"], category: "Overlays", dependencies: base, description: "Brief confirmations that stack and can be swiped away, with an undo action.", files: ui("toast"), name: "Toast", section: "components", slug: "toast", size: "md", noWorstCase: true },

  // Navigation
  { Preview: TabsPreview, category: "Navigation", dependencies: base, description: "Underline tabs for records, pill tabs for filters. The indicator moves between them.", files: ui("tabs", "count-badge"), name: "Tabs", section: "components", slug: "tabs", size: "md", noWorstCase: true },
  { Preview: BreadcrumbPreview, category: "Navigation", dependencies: base, description: "Where a record sits, with long names that truncate.", files: ui("breadcrumb"), name: "Breadcrumb", section: "components", slug: "breadcrumb" },
  { Preview: PaginationPreview, category: "Navigation", description: "Page through long tables.", files: ui("pagination"), name: "Pagination", section: "components", slug: "pagination", noWorstCase: true },
  { Preview: AccordionPreview, category: "Navigation", dependencies: base, description: "Stacked sections that open one at a time.", files: ui("accordion"), name: "Accordion", section: "components", slug: "accordion", size: "sm", noWorstCase: true },
  { Preview: CollapsiblePreview, category: "Navigation", dependencies: base, description: "One section that shows and hides.", files: ui("collapsible"), name: "Collapsible", section: "components", slug: "collapsible", noWorstCase: true },

  // Data display
  { Preview: TablePreview, category: "Data display", description: "Rows of records with status, avatars and right-aligned numbers.", files: ui("table"), name: "Table", section: "components", slug: "table", size: "full" },
  { Preview: CardPreview, category: "Data display", description: "Cards and frames, the surfaces that hold content.", files: ui("card", "frame"), name: "Card & Frame", section: "components", slug: "card", size: "md", noWorstCase: true },
  { Preview: StatusPillPreview, aka: ["badge", "status"], category: "Data display", description: "Statuses with a colored dot in soft, outline and plain styles, plus solid badges.", files: ui("status-pill", "badge"), name: "Status Pill", section: "components", slug: "status-pill", size: "md" },
  { Preview: TagPreview, aka: ["label"], category: "Data display", description: "Labels for grouping: outline tags, dotted labels and solid product types.", files: ui("tag"), name: "Tag", section: "components", slug: "tag", size: "sm" },
  { Preview: CountBadgePreview, category: "Data display", description: "Small counts next to labels, shortened when they get large.", files: ui("count-badge"), name: "Count Badge", section: "components", slug: "count-badge" },
  { Preview: GradientAvatarPreview, aka: ["avatar", "logo"], category: "Data display", description: "Soft gradient avatars generated from a name: circles for people, squares for companies, initials for dense lists, stacks with +N.", files: ui("gradient-avatar", "avatar"), name: "Gradient Avatar", section: "components", slug: "gradient-avatar", size: "md", height: 440 },
  { Preview: StatPreview, aka: ["kpi", "metric"], category: "Data display", description: "A metric with its label and hint. The number counts up the first time it's seen.", files: ui("stat", "number-ticker"), name: "Stat", section: "components", slug: "stat", size: "md", dependencies: ["motion"] },
  { Preview: PropertyListPreview, aka: ["details"], category: "Data display", description: "A record's details as aligned label and value rows.", files: ui("property-list"), name: "Property List", section: "components", slug: "property-list", size: "sm", height: 380 },
  { Preview: RelativeTimePreview, category: "Data display", description: "\"in 3 days\" or \"yesterday\", switching to a date after a week.", files: ui("relative-time"), name: "Relative Time", section: "components", slug: "relative-time", noWorstCase: true },
  { Preview: SignalBarsPreview, aka: ["priority", "health"], category: "Data display", description: "Rising bars for priority and account health.", files: ui("signal-bars"), name: "Signal Bars", section: "components", slug: "signal-bars", noWorstCase: true },
  { Preview: FileIconPreview, category: "Data display", description: "File glyphs tinted by type, with long names that truncate.", files: ui("file-icon"), name: "File Icon", section: "components", slug: "file-icon", size: "sm" },
  { Preview: KbdPreview, aka: ["shortcut"], category: "Data display", description: "Keyboard shortcuts.", files: ui("kbd"), name: "Kbd", section: "components", slug: "kbd", noWorstCase: true },
  { Preview: ScrollAreaPreview, category: "Data display", dependencies: base, description: "Scroll areas, separators and skeletons for loading.", files: ui("scroll-area", "separator", "skeleton"), name: "Scroll Area & Skeleton", section: "components", slug: "scroll-area", noWorstCase: true },

  // Feedback
  { Preview: AlertPreview, category: "Feedback", description: "Inline messages for info, warnings and errors.", files: ui("alert"), name: "Alert", section: "components", slug: "alert", noWorstCase: true },
  { Preview: EmptyPreview, aka: ["empty state"], category: "Feedback", description: "What to show when there's nothing yet, and what to do next.", files: ui("empty"), name: "Empty", section: "components", slug: "empty", size: "sm", noWorstCase: true },
  { Preview: ProgressPreview, aka: ["meter", "spinner"], category: "Feedback", dependencies: base, description: "Progress, meters and spinners.", files: ui("progress", "meter", "spinner"), name: "Progress & Meter", section: "components", slug: "progress", size: "sm", noWorstCase: true },
  { Preview: SegmentedProgressPreview, aka: ["wizard steps"], category: "Feedback", description: "Wizard progress as segments that fill in.", files: ui("segmented-progress"), name: "Segmented Progress", section: "components", slug: "segmented-progress", noWorstCase: true },
  { Preview: StagePreview, aka: ["pipeline"], category: "Feedback", description: "A pipeline of stages. Click one to move the record there.", files: ui("stage-stepper"), name: "Stage Stepper", section: "components", slug: "stage-stepper", size: "md" },
  { Preview: PermissionPickerPreview, aka: ["permissions", "roles", "access", "sharing", "capabilities", "rbac"], category: "Forms", dependencies: ["motion"], description: "What someone may do: role presets, linked capabilities, location scope and the changes so far.", files: ui("permission-picker"), name: "Permission Picker", noWorstCase: true, section: "components", size: "md", slug: "permission-picker" },
  { Preview: ApprovalCardPreview, aka: ["approval", "sign-off", "request", "approve reject", "discount approval", "refund"], category: "Actions", dependencies: ["motion"], description: "A request that needs sign-off: policy checks, the approver chain, and approve, reject or ask in place.", files: ui("approval-card"), name: "Approval Card", noWorstCase: true, section: "components", size: "md", slug: "approval-card" },
  { Preview: FacetListPreview, aka: ["facets", "filter rail", "refine", "checkbox filter"], category: "Forms", dependencies: ["motion"], description: "One facet of a filter rail, with counts, Only on hover and Show more.", files: ui("facet-list"), name: "Facet List", noWorstCase: true, section: "components", size: "sm", slug: "facet-list" },
  { Preview: FilterChipsPreview, aka: ["filters", "chips", "toggle group"], category: "Forms", dependencies: ["motion"], description: "Filters switched with one click, one at a time or several. Empty filters dim.", files: ui("filter-chips"), name: "Filter Chips", noWorstCase: true, section: "components", size: "sm", slug: "filter-chips" },
  { Preview: TagInputPreview, aka: ["chips", "recipients", "guests"], category: "Forms", dependencies: ["motion"], description: "Turns typed or pasted text into tags. Pasting a list checks each entry, and bad ones stay editable.", files: ui("tag-input"), name: "Tag Input", noWorstCase: true, section: "components", size: "sm", slug: "tag-input" },
  { Preview: MoneyInputPreview, aka: ["currency", "amount", "price"], category: "Forms", dependencies: ["motion"], description: "An amount that groups digits as you type, with a line that splits it per seat and per month.", files: ui("money-input"), name: "Money Input", noWorstCase: true, section: "components", size: "sm", slug: "money-input" },
  { Preview: CodeEntryPreview, aka: ["otp", "one-time code", "verification"], category: "Forms", dependencies: ["motion"], description: "A one-time code that is checked when full. A pasted code lands digit by digit; a right one turns green left to right.", files: ui("code-entry"), name: "Code Entry", noWorstCase: true, section: "components", size: "sm", slug: "code-entry" },
  { Preview: PasswordFieldPreview, aka: ["new password", "strength"], category: "Forms", dependencies: ["motion"], description: "Show and hide, and for new passwords a ring around the eye that fills as the password gets stronger.", files: ui("password-field"), name: "Password Field", noWorstCase: true, section: "components", size: "sm", slug: "password-field" },
  { Preview: SplitButtonPreview, aka: ["button menu", "dropdown button"], category: "Actions", dependencies: ["motion"], description: "A main action with related ones in a menu. Whichever runs, the button names it and fills while it works.", files: ui("split-button"), name: "Split Button", noWorstCase: true, section: "components", size: "sm", slug: "split-button" },
  { Preview: RatingPreview, aka: ["stars", "feedback", "score"], category: "Forms", dependencies: ["motion"], description: "One to five stars. The gold follows the pointer across the row and settles on a whole star, with a word for each.", files: ui("rating"), name: "Rating", noWorstCase: true, section: "components", size: "sm", slug: "rating" },
  { Preview: SlotPickerPreview, aka: ["time range", "booking", "room booking"], category: "Forms", dependencies: ["motion"], description: "A day as a strip: drag across free time to book it. It stops at the next booking, and arrows move or resize it.", files: ui("slot-picker"), name: "Slot Picker", noWorstCase: true, section: "components", size: "md", slug: "slot-picker" },
  { Preview: SuggestedEditsPreview, aka: ["track changes", "review", "redline"], category: "Forms", dependencies: ["motion"], description: "Proposed changes shown in place. A accepts, R rejects, and accepted words dry from violet into plain text.", files: ui("suggested-edits"), name: "Suggested Edits", noWorstCase: true, section: "components", size: "md", slug: "suggested-edits" },
  { Preview: UploadQueuePreview, aka: ["file upload", "dropzone", "attachments"], category: "Forms", dependencies: ["motion"], description: "Files on their way up. Drag waiting files to change what uploads next; finished ones fold into a stack.", files: ui("upload-queue"), name: "Upload Queue", noWorstCase: true, section: "components", size: "md", slug: "upload-queue" },
  { Preview: ColourFieldPreview, aka: ["color picker", "palette", "contrast"], category: "Forms", dependencies: ["@ui-sdk/react"], description: "Palette first. Hover a swatch to see it on a real button, with contrast on your light and dark backgrounds.", files: ui("colour-field"), name: "Colour Field", noWorstCase: true, section: "components", size: "sm", slug: "colour-field" },
  { Preview: PhoneFieldPreview, aka: ["telephone", "country code", "mobile"], category: "Forms", dependencies: ["motion"], description: "Type a + and a dial code and the country follows, its flag turning over, and the digits space themselves.", files: ui("phone-field"), name: "Phone Field", noWorstCase: true, section: "components", size: "sm", slug: "phone-field" },
  { Preview: SignaturePadPreview, aka: ["sign", "e-signature", "agreement"], category: "Forms", dependencies: ["motion"], description: "Draw with a finger, mouse or pen: slow strokes pool ink. On Sign, the signature draws itself once more.", files: ui("signature-pad"), name: "Signature Pad", noWorstCase: true, section: "components", size: "md", slug: "signature-pad" },
  { Preview: ShortcutHintsPreview, aka: ["keyboard shortcuts", "hotkeys", "key tips"], category: "Overlays", dependencies: ["@ui-sdk/react"], description: "Hold Option and every control with a shortcut shows its key in place; press the letter to use it.", files: ui("shortcut-hints"), name: "Shortcut Hints", noWorstCase: true, section: "components", size: "md", slug: "shortcut-hints" },
  { Preview: NotchPreview, aka: ["toast", "notification", "status", "dynamic island"], category: "Feedback", dependencies: ["motion"], description: "One home at the top centre for saves, uploads, agent status and messages. It grows out to speak and folds back when done.", files: ui("notch"), name: "Notch", noWorstCase: true, section: "components", size: "md", slug: "notch" },
  { Preview: AgentMarkPreview, aka: ["agent avatar", "ai", "assistant", "bot", "aura", "caesura"], category: "Feedback", dependencies: ["motion"], description: "An agent's face: the Caesura's strokes in its own colours, breathing at rest, drifting while it works, held open while it waits.", files: ui("agent-mark"), name: "Agent Mark", noWorstCase: true, section: "components", size: "sm", slug: "agent-mark" },
  { Preview: EffortDialPreview, aka: ["effort", "reasoning", "thinking", "level", "intensity", "model"], category: "Forms", dependencies: ["motion"], description: "How hard a model thinks: rising bars that warm from lavender to rose, pressed, dragged or stepped with keys.", files: ui("effort-dial"), name: "Effort Dial", section: "components", size: "sm", slug: "effort-dial" },
  { Preview: BreathingMarkPreview, aka: ["loading", "working", "spinner", "busy", "caesura"], category: "Feedback", dependencies: ["motion"], description: "The Caesura's working mark: two strokes that breathe while something runs, then come to rest.", files: ui("breathing-mark"), name: "Breathing Mark", noWorstCase: true, section: "components", size: "sm", slug: "breathing-mark" },
  { Preview: DatePickerPreview, aka: ["date input", "date field", "day picker", "due date"], category: "Forms", dependencies: base, description: "A day, typed or picked: reads “tomorrow”, “+3d” or “next mon”, with quick picks beside the calendar.", files: ui("date-picker", "calendar"), name: "Date Picker", section: "components", slug: "date-picker", size: "sm", noWorstCase: true, height: 420 },
  { Preview: TimePickerPreview, aka: ["time input", "time field", "start time", "end time"], category: "Forms", dependencies: base, description: "A time of day, typed like “930” or “9.30pm” or picked from slots, with lengths for an end time.", files: ui("time-picker", "date-picker"), name: "Time Picker", section: "components", slug: "time-picker", size: "sm", noWorstCase: true, height: 380 },
  { Preview: DateRangePickerPreview, aka: ["date range", "period", "from to", "stay"], category: "Forms", dependencies: base, description: "A span of days across two months, previewed on hover, with presets like Last 7 days and This quarter.", files: ui("date-range-picker", "date-picker", "calendar"), name: "Date Range Picker", section: "components", slug: "date-range-picker", size: "md", noWorstCase: true, height: 460 },
  { Preview: FileTriggerPreview, aka: ["file input", "upload", "dropzone", "attach"], category: "Forms", dependencies: base, description: "Any button opens the file picker, and a drop zone takes dropped or pasted files for the same handler.", files: ui("file-trigger"), name: "File Trigger", section: "components", slug: "file-trigger", size: "sm", noWorstCase: true },
  { Preview: HighlightPreview, aka: ["search match", "mark", "highlight text"], category: "Data display", dependencies: [], description: "Marks every match of a search in text, whatever the case.", files: ui("highlight"), name: "Highlight", section: "components", slug: "highlight" },
];
