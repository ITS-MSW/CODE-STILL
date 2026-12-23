import { Button } from "@/components/base/button";
import { ButtonGroup, ButtonGroupText } from "@/components/base/button-group";
import { ChevronDownIcon, MailIcon, MessageSquareIcon, PencilIcon } from "@/components/base/icons";

export default function ButtonGroupPreview() {
  return (
    <div className="flex flex-col items-center gap-4">
      <ButtonGroup aria-label="Reach out">
        <Button size="sm" variant="outline">
          <MailIcon />
          Email
        </Button>
        <Button size="sm" variant="outline">
          <MessageSquareIcon />
          Chat
        </Button>
        <Button aria-label="More ways to reach out" size="icon" variant="outline">
          <ChevronDownIcon variant="stroke" />
        </Button>
      </ButtonGroup>
      <ButtonGroup aria-label="Record actions">
        <Button size="sm">
          <PencilIcon />
          Edit record
        </Button>
        <Button aria-label="More actions" size="icon">
          <ChevronDownIcon variant="stroke" />
        </Button>
      </ButtonGroup>
      <ButtonGroup aria-label="Seats">
        <ButtonGroupText>Seats</ButtonGroupText>
        <Button size="sm" variant="outline">
          24
        </Button>
      </ButtonGroup>
    </div>
  );
}
