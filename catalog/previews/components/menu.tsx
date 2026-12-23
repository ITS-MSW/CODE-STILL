"use client";

import { ArrowUpRightIcon, CalendarIcon, CheckIcon, EllipsisVerticalIcon, PanelRightIcon } from "lucide-react";
import { Button } from "@/components/base/button";
import {
  Menu,
  MenuCheckboxItem,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuPopup,
  MenuSeparator,
  MenuShortcut,
  MenuTrigger,
} from "@/components/base/menu";

export default function MenuPreview() {
  return (
    <Menu>
      <MenuTrigger render={<Button aria-label="Task actions" size="icon-sm" variant="outline" />}>
        <EllipsisVerticalIcon />
      </MenuTrigger>
      <MenuPopup align="end" className="w-56">
        <MenuItem>
          <PanelRightIcon />
          Open task
          <MenuShortcut>↵</MenuShortcut>
        </MenuItem>
        <MenuItem>
          <CheckIcon />
          Mark as done
        </MenuItem>
        <MenuItem>
          <ArrowUpRightIcon />
          Open Bosphorus Systems
        </MenuItem>
        <MenuSeparator />
        <MenuGroup>
          <MenuGroupLabel>Reschedule</MenuGroupLabel>
          <MenuItem>
            <CalendarIcon />
            Move to tomorrow
          </MenuItem>
          <MenuItem>
            <CalendarIcon />
            Move to next week
          </MenuItem>
        </MenuGroup>
        <MenuSeparator />
        <MenuCheckboxItem defaultChecked>Notify the owner</MenuCheckboxItem>
      </MenuPopup>
    </Menu>
  );
}
