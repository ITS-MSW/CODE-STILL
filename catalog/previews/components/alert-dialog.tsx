import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/base/alert-dialog";
import { Button } from "@/components/base/button";
import type { PreviewProps } from "@/catalog/types";
import { worstCompany } from "@/demo/worst";
import { sample } from "../sample";

export default function AlertDialogPreview({ data }: PreviewProps) {
  const company = sample(data, "Northwind Analytics", worstCompany);
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button size="sm" variant="destructive-outline" />}>End contract</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-words">End {company}’s contract?</AlertDialogTitle>
          <AlertDialogDescription>
            Their 24 seats are released on Jan 31 and the last invoice goes out the same day. You can’t undo this.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button size="sm" variant="ghost" />}>Keep contract</AlertDialogClose>
          <AlertDialogClose render={<Button size="sm" variant="destructive" />} value="confirm">
            End contract
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
