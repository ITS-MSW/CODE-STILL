import { Button } from "@/components/base/button";
import { Card, CardDescription, CardFooter, CardHeader, CardPanel, CardTitle } from "@/components/base/card";
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@/components/base/frame";

export default function CardPreview() {
  return (
    <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Atlas House</CardTitle>
          <CardDescription>Casablanca · 3 floors · 240 desks</CardDescription>
        </CardHeader>
        <CardPanel className="text-muted-foreground text-sm">
          86% of desks were booked this week, up from 79%.
        </CardPanel>
        <CardFooter>
          <Button size="sm" variant="outline">
            Open location
          </Button>
        </CardFooter>
      </Card>
      <Frame>
        <FrameHeader>
          <FrameTitle>Renewals</FrameTitle>
          <FrameDescription>Frame: a card that holds other surfaces</FrameDescription>
        </FrameHeader>
        <FramePanel className="text-sm">8 contracts renew in the next 60 days.</FramePanel>
      </Frame>
    </div>
  );
}
