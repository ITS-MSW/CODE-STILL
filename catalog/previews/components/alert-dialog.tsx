"use client";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/base/alert-dialog";
import { Button } from "@/components/base/button";
import type { PreviewProps } from "@/catalog/types";
import { worstCompany } from "@/demo/worst";
import { sample } from "../sample";

export default function AlertDialogPreview({ data }: PreviewProps) {
  const company = sample(data, "Fjord Robotics", worstCompany);
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button size="sm" variant="destructive-outline" />}>End contract</AlertDialogTrigger>
      <AlertDialogPopup>
        <AlertDialogHeader>
          <AlertDialogTitle className="[overflow-wrap:anywhere]">End the contract with {company}?</AlertDialogTitle>
          <AlertDialogDescription>
            Their 18 seats free up on Jan 31. Open invoices stay due, and this can’t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button size="sm" variant="ghost" />}>Keep contract</AlertDialogClose>
          <AlertDialogClose render={<Button size="sm" variant="destructive" />}>End contract</AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  );
}
