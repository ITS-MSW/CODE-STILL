import { Button } from "@/components/base/button";
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/base/drawer";
import { Property, PropertyList } from "@/components/base/property-list";
import { StatusPill } from "@/components/base/status-pill";
import { members, statusTone } from "@/demo/members";

export default function DrawerPreview() {
  const member = members[1];
  return (
    <div className="flex gap-2">
      <Drawer side="right">
        <DrawerTrigger render={<Button size="sm" variant="outline" />}>Open side sheet</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>{member.name}</DrawerTitle>
            <DrawerDescription>
              {member.plan} · {member.location}
            </DrawerDescription>
          </DrawerHeader>
          <DrawerBody>
            <PropertyList>
              <Property label="Status">
                <StatusPill tone={statusTone[member.status]}>{member.status}</StatusPill>
              </Property>
              <Property label="Seats">{member.seats}</Property>
              <Property label="Owner">{member.owner}</Property>
            </PropertyList>
          </DrawerBody>
          <DrawerFooter>
            <DrawerClose render={<Button size="sm" variant="ghost" />}>Close</DrawerClose>
            <Button size="sm">Open record</Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
      <Drawer>
        <DrawerTrigger render={<Button size="sm" variant="outline" />}>Open bottom sheet</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Book a desk</DrawerTitle>
            <DrawerDescription>Drag down to close on touch.</DrawerDescription>
          </DrawerHeader>
          <DrawerBody className="text-muted-foreground text-sm">Atlas House has 18 free desks today.</DrawerBody>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
