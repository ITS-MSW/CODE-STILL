"use client";

import { ChevronDownIcon, CopyIcon, EllipsisIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/base/button";
import { Group, GroupSeparator } from "@/components/base/group";
import { Menu, MenuItem, MenuPopup, MenuSeparator, MenuTrigger } from "@/components/base/menu";

export default function GroupPreview() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <Group aria-label="Quick chat">
        <Button size="sm" variant="outline">
          Quick chat
        </Button>
        <GroupSeparator />
        <Menu>
          <MenuTrigger render={<Button aria-label="Chat options" size="icon-sm" variant="outline" />}>
            <ChevronDownIcon />
          </MenuTrigger>
          <MenuPopup align="end">
            <MenuItem>New chat</MenuItem>
            <MenuItem>Open history</MenuItem>
          </MenuPopup>
        </Menu>
      </Group>
      <Group aria-label="Record actions">
        <Button size="sm" variant="outline">
          <PencilIcon />
          Edit
        </Button>
        <GroupSeparator />
        <Button size="sm" variant="outline">
          <CopyIcon />
          Duplicate
        </Button>
        <GroupSeparator />
        <Menu>
          <MenuTrigger render={<Button aria-label="More" size="icon-sm" variant="outline" />}>
            <EllipsisIcon />
          </MenuTrigger>
          <MenuPopup align="end">
            <MenuItem>Copy link</MenuItem>
            <MenuItem>Add to favorites</MenuItem>
            <MenuSeparator />
            <MenuItem variant="destructive">
              <Trash2Icon />
              Delete
            </MenuItem>
          </MenuPopup>
        </Menu>
      </Group>
    </div>
  );
}
