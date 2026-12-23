import { CircleAlertIcon, InfoIcon, TriangleAlertIcon } from "@/components/base/icons";
import { Alert, AlertDescription, AlertTitle } from "@/components/base/alert";

export default function AlertPreview() {
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <Alert variant="info">
        <InfoIcon />
        <AlertTitle>Prices are in US dollars</AlertTitle>
        <AlertDescription>Taxes are added on the invoice, not on the quote.</AlertDescription>
      </Alert>
      <Alert variant="warning">
        <TriangleAlertIcon />
        <AlertTitle>8 contracts renew in the next 60 days</AlertTitle>
        <AlertDescription>Owners get a reminder every Monday until they’re signed.</AlertDescription>
      </Alert>
      <Alert variant="error">
        <CircleAlertIcon />
        <AlertTitle>The card on file was declined</AlertTitle>
        <AlertDescription>INV-00148 is 57 days overdue.</AlertDescription>
      </Alert>
    </div>
  );
}
