import AccordionPreview from "../previews/components/accordion";
import AlertPreview from "../previews/components/alert";
import AlertDialogPreview from "../previews/components/alert-dialog";
import AutocompletePreview from "../previews/components/autocomplete";
import BreadcrumbPreview from "../previews/components/breadcrumb";
import ButtonPreview from "../previews/components/button";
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
import GradientAvatarPreview from "../previews/components/gradient-avatar";
import ButtonGroupPreview from "../previews/components/button-group";
import InputPreview from "../previews/components/input";
import KbdPreview from "../previews/components/kbd";
import MenuPreview from "../previews/components/menu";
import NumberFieldPreview from "../previews/components/number-field";
import OTPFieldPreview from "../previews/components/otp-field";
import PaginationPreview from "../previews/components/pagination";
import PopoverPreview from "../previews/components/popover";
import PreviewCardPreview from "../previews/components/preview-card";
import ProgressPreview from "../previews/components/progress";
import PropertyListPreview from "../previews/components/property-list";
import RadioCardPreview from "../previews/components/radio-card";
import RadioGroupPreview from "../previews/components/radio-group";
import RelativeTimePreview from "../previews/components/relative-time";
import SegmentedControlPreview from "../previews/components/segmented-control";
import SegmentedProgressPreview from "../previews/components/segmented-progress";
import SelectPreview from "../previews/components/select";
import ScrollAreaPreview from "../previews/components/scroll-area";
import SheetPreview from "../previews/components/sheet";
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
import type { Entry } from "../types";

const ui = (...names: string[]) => names.map((n) => `components/base/${n}.tsx`);
const base = ["@base-ui/react"];

export const components: Entry[] = [
  // Actions
  { Preview: ButtonPreview, category: "Actions", dependencies: base, description: "Primary, outline, secondary, ghost and destructive actions in five sizes, with a loading state.", files: ui("button", "spinner"), name: "Button", section: "components", slug: "button" },
  { Preview: ButtonGroupPreview, category: "Actions", dependencies: base, description: "Buttons fused into one control, like a split button or a record's action bar.", files: ui("group"), name: "Button Group", section: "components", slug: "button-group", noWorstCase: true },
  { Preview: ToggleGroupPreview, aka: ["view switcher"], category: "Actions", dependencies: base, description: "Pressable toggles for view switches and favorites.", files: ui("toggle-group", "toggle"), name: "Toggle Group", section: "components", slug: "toggle-group", noWorstCase: true },
  { Preview: SegmentedControlPreview, aka: ["tabs", "switch"], category: "Actions", dependencies: base, description: "A pill track whose indicator glides to the chosen option. Week or month, monthly or annual.", files: ui("segmented-control"), name: "Segmented Control", section: "components", slug: "segmented-control" },
  { Preview: ToolbarPreview, category: "Actions", dependencies: base, description: "A row of tools with roving focus, for editors and canvases.", files: ui("toolbar"), name: "Toolbar", section: "components", slug: "toolbar", noWorstCase: true },

  // Forms
  { Preview: InputPreview, category: "Forms", dependencies: base, description: "Text inputs, add-ons for icons and prefixes, and textareas.", files: ui("input", "input-group", "textarea"), name: "Input", section: "components", slug: "input" },
  { Preview: SelectPreview, category: "Forms", dependencies: base, description: "Pick one option from a short list.", files: ui("select"), name: "Select", section: "components", slug: "select" },
  { Preview: ComboboxPreview, aka: ["picker"], category: "Forms", dependencies: base, description: "Type to filter a long list, like choosing a customer.", files: ui("combobox"), name: "Combobox", section: "components", slug: "combobox", height: 380 },
  { Preview: AutocompletePreview, category: "Forms", dependencies: base, description: "Free text with suggestions as you type.", files: ui("autocomplete"), name: "Autocomplete", section: "components", slug: "autocomplete", noWorstCase: true },
  { Preview: CheckboxPreview, category: "Forms", dependencies: base, description: "Checkboxes, alone or grouped, with long labels that wrap.", files: ui("checkbox", "checkbox-group", "label"), name: "Checkbox", section: "components", slug: "checkbox" },
  { Preview: RadioGroupPreview, category: "Forms", dependencies: base, description: "One choice from a few, with a hint under each option.", files: ui("radio-group"), name: "Radio Group", section: "components", slug: "radio-group", noWorstCase: true },
  { Preview: RadioCardPreview, aka: ["plan picker"], category: "Forms", dependencies: base, description: "Selectable cards for plans and options, price on the right.", files: ui("radio-card", "radio-group"), name: "Radio Card", section: "components", slug: "radio-card" },
  { Preview: SwitchPreview, category: "Forms", dependencies: base, description: "On and off settings, in a settings list.", files: ui("switch"), name: "Switch", section: "components", slug: "switch", noWorstCase: true },
  { Preview: SliderPreview, category: "Forms", dependencies: base, description: "Pick a value or a range by dragging.", files: ui("slider"), name: "Slider", section: "components", slug: "slider", noWorstCase: true },
  { Preview: NumberFieldPreview, aka: ["seat stepper"], category: "Forms", dependencies: base, description: "A number with steppers: seats, quantities, durations.", files: ui("number-field"), name: "Number Field", section: "components", slug: "number-field", noWorstCase: true },
  { Preview: OTPFieldPreview, category: "Forms", dependencies: base, description: "One box per digit for codes.", files: ui("otp-field"), name: "OTP Field", section: "components", slug: "otp-field", noWorstCase: true },
  { Preview: FieldPreview, category: "Forms", dependencies: base, description: "Label, control, description and error wired together, grouped in fieldsets, validated by the form.", files: ui("field", "fieldset", "form", "label"), name: "Field & Form", section: "components", slug: "field", noWorstCase: true, height: 460 },
  { Preview: CalendarPreview, category: "Forms", dependencies: ["@daypicker/react"], description: "A month calendar for picking dates.", files: ui("calendar"), name: "Calendar", section: "components", slug: "calendar", noWorstCase: true, height: 420 },

  // Overlays
  { Preview: DialogPreview, aka: ["modal"], category: "Overlays", dependencies: base, description: "A focused task over the page. Stays centered, scales in softly.", files: ui("dialog"), name: "Dialog", section: "components", slug: "dialog", noWorstCase: true },
  { Preview: AlertDialogPreview, aka: ["confirm"], category: "Overlays", dependencies: base, description: "Asks before something that can't be undone.", files: ui("alert-dialog"), name: "Alert Dialog", section: "components", slug: "alert-dialog" },
  { Preview: SheetPreview, aka: ["side panel"], category: "Overlays", dependencies: base, description: "A panel that slides in from an edge for forms and details.", files: ui("sheet"), name: "Sheet", section: "components", slug: "sheet", noWorstCase: true },
  { Preview: DrawerPreview, category: "Overlays", dependencies: base, description: "A bottom drawer you can swipe away, for phones.", files: ui("drawer"), name: "Drawer", section: "components", slug: "drawer", noWorstCase: true },
  { Preview: PopoverPreview, category: "Overlays", dependencies: base, description: "Rich content anchored to its trigger, growing out of it.", files: ui("popover"), name: "Popover", section: "components", slug: "popover", noWorstCase: true },
  { Preview: TooltipPreview, category: "Overlays", dependencies: base, description: "Short labels for icon buttons. After the first, neighbors open instantly.", files: ui("tooltip"), name: "Tooltip", section: "components", slug: "tooltip", noWorstCase: true },
  { Preview: PreviewCardPreview, aka: ["hover card"], category: "Overlays", dependencies: base, description: "A peek at a linked record on hover.", files: ui("preview-card"), name: "Preview Card", section: "components", slug: "preview-card", noWorstCase: true },
  { Preview: MenuPreview, aka: ["dropdown"], category: "Overlays", dependencies: base, description: "Actions for a row or record, with groups, shortcuts and checkable items.", files: ui("menu"), name: "Menu", section: "components", slug: "menu", noWorstCase: true },
  { Preview: ContextMenuPreview, category: "Overlays", dependencies: base, description: "The same actions on right-click.", files: ui("context-menu"), name: "Context Menu", section: "components", slug: "context-menu", noWorstCase: true },
  { Preview: ToastPreview, aka: ["notification", "undo"], category: "Overlays", dependencies: base, description: "Brief confirmations that stack and can be swiped away, with an undo action.", files: ui("toast"), name: "Toast", section: "components", slug: "toast", noWorstCase: true },

  // Navigation
  { Preview: TabsPreview, category: "Navigation", dependencies: base, description: "Underline tabs for records, pill tabs for filters. The indicator moves between them.", files: ui("tabs", "count-badge"), name: "Tabs", section: "components", slug: "tabs", noWorstCase: true },
  { Preview: BreadcrumbPreview, category: "Navigation", dependencies: base, description: "Where a record sits, with long names that truncate.", files: ui("breadcrumb"), name: "Breadcrumb", section: "components", slug: "breadcrumb" },
  { Preview: PaginationPreview, category: "Navigation", description: "Page through long tables.", files: ui("pagination"), name: "Pagination", section: "components", slug: "pagination", noWorstCase: true },
  { Preview: AccordionPreview, category: "Navigation", dependencies: base, description: "Stacked sections that open one at a time.", files: ui("accordion"), name: "Accordion", section: "components", slug: "accordion", noWorstCase: true },
  { Preview: CollapsiblePreview, category: "Navigation", dependencies: base, description: "One section that shows and hides.", files: ui("collapsible"), name: "Collapsible", section: "components", slug: "collapsible", noWorstCase: true },

  // Data display
  { Preview: TablePreview, category: "Data display", description: "Rows of records with status, avatars and right-aligned numbers.", files: ui("table"), name: "Table", section: "components", slug: "table" },
  { Preview: CardPreview, category: "Data display", description: "Cards and frames, the surfaces that hold content.", files: ui("card", "frame"), name: "Card & Frame", section: "components", slug: "card", noWorstCase: true },
  { Preview: StatusPillPreview, aka: ["badge", "status"], category: "Data display", description: "Statuses with a colored dot in soft, outline and plain styles, plus solid badges.", files: ui("status-pill", "badge"), name: "Status Pill", section: "components", slug: "status-pill" },
  { Preview: TagPreview, aka: ["label"], category: "Data display", description: "Labels for grouping: outline tags, dotted labels and solid product types.", files: ui("tag"), name: "Tag", section: "components", slug: "tag" },
  { Preview: CountBadgePreview, category: "Data display", description: "Small counts next to labels, shortened when they get large.", files: ui("count-badge"), name: "Count Badge", section: "components", slug: "count-badge" },
  { Preview: GradientAvatarPreview, aka: ["avatar", "logo"], category: "Data display", description: "Soft gradient avatars generated from a name: circles for people, squares for companies, initials for dense lists, stacks with +N.", files: ui("gradient-avatar", "avatar"), name: "Gradient Avatar", section: "components", slug: "gradient-avatar", height: 440 },
  { Preview: StatPreview, aka: ["kpi", "metric"], category: "Data display", description: "A metric with its label and hint. The number counts up the first time it's seen.", files: ui("stat", "number-ticker"), name: "Stat", section: "components", slug: "stat", dependencies: ["motion"] },
  { Preview: PropertyListPreview, aka: ["details"], category: "Data display", description: "A record's details as aligned label and value rows.", files: ui("property-list"), name: "Property List", section: "components", slug: "property-list", height: 380 },
  { Preview: RelativeTimePreview, category: "Data display", description: "\"in 3 days\" or \"yesterday\", switching to a date after a week.", files: ui("relative-time"), name: "Relative Time", section: "components", slug: "relative-time", noWorstCase: true },
  { Preview: SignalBarsPreview, aka: ["priority", "health"], category: "Data display", description: "Rising bars for priority and account health.", files: ui("signal-bars"), name: "Signal Bars", section: "components", slug: "signal-bars", noWorstCase: true },
  { Preview: FileIconPreview, category: "Data display", description: "File glyphs tinted by type, with long names that truncate.", files: ui("file-icon"), name: "File Icon", section: "components", slug: "file-icon" },
  { Preview: KbdPreview, aka: ["shortcut"], category: "Data display", description: "Keyboard shortcuts.", files: ui("kbd"), name: "Kbd", section: "components", slug: "kbd", noWorstCase: true },
  { Preview: ScrollAreaPreview, category: "Data display", dependencies: base, description: "Scroll areas, separators and skeletons for loading.", files: ui("scroll-area", "separator", "skeleton"), name: "Scroll Area & Skeleton", section: "components", slug: "scroll-area", noWorstCase: true },

  // Feedback
  { Preview: AlertPreview, category: "Feedback", description: "Inline messages for info, warnings and errors.", files: ui("alert"), name: "Alert", section: "components", slug: "alert", noWorstCase: true },
  { Preview: EmptyPreview, aka: ["empty state"], category: "Feedback", description: "What to show when there's nothing yet, and what to do next.", files: ui("empty"), name: "Empty", section: "components", slug: "empty", noWorstCase: true },
  { Preview: ProgressPreview, aka: ["meter", "spinner"], category: "Feedback", dependencies: base, description: "Progress, meters and spinners.", files: ui("progress", "meter", "spinner"), name: "Progress & Meter", section: "components", slug: "progress", noWorstCase: true },
  { Preview: SegmentedProgressPreview, aka: ["wizard steps"], category: "Feedback", description: "Wizard progress as segments that fill in.", files: ui("segmented-progress"), name: "Segmented Progress", section: "components", slug: "segmented-progress", noWorstCase: true },
  { Preview: StagePreview, aka: ["pipeline"], category: "Feedback", description: "A pipeline of stages. Click one to move the record there.", files: ui("stage-stepper"), name: "Stage Stepper", section: "components", slug: "stage-stepper" },
];
