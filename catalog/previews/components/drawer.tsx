"use client";

import { Button } from "@/components/base/button";
import {
  Drawer,
  DrawerClose,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerPopup,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/base/drawer";

export default function DrawerPreview() {
  return (
    <Drawer>
      <DrawerTrigger render={<Button size="sm" variant="outline" />}>Check in a visitor</DrawerTrigger>
      <DrawerPopup showBar>
        <DrawerHeader className="text-center">
          <DrawerTitle>Visitor checked in</DrawerTitle>
          <DrawerDescription>Veronica Han was told her guest arrived at reception.</DrawerDescription>
        </DrawerHeader>
        <DrawerFooter className="justify-center sm:justify-center" variant="bare">
          <DrawerClose render={<Button size="sm" variant="outline" />}>Done</DrawerClose>
        </DrawerFooter>
      </DrawerPopup>
    </Drawer>
  );
}
