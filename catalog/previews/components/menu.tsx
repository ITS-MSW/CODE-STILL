import { Button } from "@/components/base/button";
import { ArrowUpRightIcon, CalendarIcon, CheckIcon, EllipsisVerticalIcon, PanelRightIcon, Trash2Icon } from "@/components/base/icons";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIcon,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@/components/base/menu";

export default function MenuPreview() {
  return (
    <Menu>
      <MenuTrigger render={<Button aria-label="Task actions" size="icon" variant="outline" />}>
        <EllipsisVerticalIcon />
      </MenuTrigger>
      <MenuContent align="end" className="w-56">
        <MenuItem shortcut="enter" value="open">
          <MenuItemIcon>
            <PanelRightIcon />
          </MenuItemIcon>
          Open task
        </MenuItem>
        <MenuItem shortcut="mod+d" value="done">
          <MenuItemIcon>
            <CheckIcon />
          </MenuItemIcon>
          Mark as done
        </MenuItem>
        <MenuItem value="company">
          <MenuItemIcon>
            <ArrowUpRightIcon />
          </MenuItemIcon>
          Open Bosphorus Systems
        </MenuItem>
        <MenuSeparator />
        <MenuSub>
          <MenuSubTrigger>
            <MenuItemIcon>
              <CalendarIcon />
            </MenuItemIcon>
            Reschedule
          </MenuSubTrigger>
          <MenuSubContent>
            <MenuGroup>
              <MenuGroupLabel>Move to</MenuGroupLabel>
              <MenuItem value="tomorrow">Tomorrow</MenuItem>
              <MenuItem value="next-week">Next week</MenuItem>
            </MenuGroup>
          </MenuSubContent>
        </MenuSub>
        <MenuCheckboxItem defaultChecked value="notify">
          Notify the owner
        </MenuCheckboxItem>
        <MenuSeparator />
        <MenuItem destructive value="delete">
          <MenuItemIcon>
            <Trash2Icon />
          </MenuItemIcon>
          Delete task
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
