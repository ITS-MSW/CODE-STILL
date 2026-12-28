"use client";

import {
  createFileInputController,
  FileInputDropzone,
  type FileInputDropzoneState,
  FileInput,
  FileInputTrigger,
  type FileRejection,
} from "@ui-sdk/react/file-input";
import * as React from "react";

const NONE: File[] = [];

export interface FileTriggerState {
  /** Opens the system's file picker. Call it from a press. */
  open: () => void;
  /** Files are being dragged over one of its drop zones. */
  dragging: boolean;
}

export interface FileTriggerProps {
  /** Types to take, like the `accept` attribute: "image/*", ".pdf", or a list of them. */
  accept?: string | readonly string[];
  /** Take several files at once. */
  multiple?: boolean;
  /** Pick a whole folder, every file in it. Turns on `multiple`. */
  directory?: boolean;
  /** On phones, open the camera: "user" for the front one, "environment" for the back. */
  capture?: "user" | "environment" | boolean;
  /** Largest file, in bytes. */
  maxSize?: number;
  disabled?: boolean;
  /** Files that were chosen, dropped or pasted and passed the checks. Runs once per choice. */
  onSelect: (files: File[]) => void;
  /** Files left out, each with why: "file-type", "file-too-large" and so on. */
  onReject?: (rejected: FileRejection[]) => void;
  /**
   * The button that opens the picker, like `<Button>Upload</Button>`, or
   * a function of `{ open, dragging }` to lay out several buttons and a
   * FileDropZone yourself.
   */
  children: React.ReactElement | ((state: FileTriggerState) => React.ReactNode);
}

/**
 * Turns any button into a file chooser. The hidden file input lives here
 * and nowhere else; the files arrive in `onSelect` and nothing is kept,
 * so the host owns the list. Put a FileDropZone inside to take drops and
 * pastes too.
 */
export function FileTrigger({ children, onSelect, onReject, ...options }: FileTriggerProps) {
  const [controller] = React.useState(createFileInputController);
  return (
    <FileInput
      {...options}
      controller={controller}
      onReject={onReject && ((rejected) => onReject(rejected))}
      onValueChange={(_, details) => {
        if (details.added.length) onSelect([...details.added]);
      }}
      value={NONE}
    >
      {(state) =>
        typeof children === "function" ? (
          children({ dragging: state.dragging, open: () => controller.open() })
        ) : (
          <FileInputTrigger render={children} />
        )
      }
    </FileInput>
  );
}

export interface FileDropZoneState {
  /** Files are over the zone, or over the page with `page`. */
  dragging: boolean;
  /** The dragged files look acceptable. */
  accepted: boolean;
  /** A dragged file has a type `accept` rules out. */
  rejected: boolean;
}

export interface FileDropZoneProps extends Omit<React.ComponentProps<"div">, "children" | "className" | "onDrop"> {
  /** Take files dropped anywhere on the page, so the zone can be a full-page overlay. */
  page?: boolean;
  /** Also take files pasted while focus is here: "document", or an element like a composer. */
  pasteTarget?: "document" | HTMLElement | null;
  /** Runs when files start or stop being dragged over it. */
  onDraggingChange?: (dragging: boolean) => void;
  className?: string | ((state: FileDropZoneState) => string);
  children?: React.ReactNode | ((state: FileDropZoneState) => React.ReactNode);
}

const stateOf = (state: FileInputDropzoneState): FileDropZoneState => ({
  accepted: state.dragAccept,
  dragging: state.dragging,
  rejected: state.dragReject,
});

function DraggingReport({ dragging, onChange }: { dragging: boolean; onChange?: (dragging: boolean) => void }) {
  const report = React.useEffectEvent((next: boolean) => onChange?.(next));
  React.useEffect(() => report(dragging), [dragging]);
  return null;
}

/**
 * Where files can be dropped or pasted, inside a FileTrigger: its files
 * go to the same `onSelect`. It shows `data-dragging` while files are
 * over it and `data-drag-reject` when they won't be taken. Keep a button
 * inside for keyboard and screen reader users.
 */
export function FileDropZone({ page, pasteTarget, onDraggingChange, className, children, ...props }: FileDropZoneProps) {
  return (
    <FileInputDropzone
      {...props}
      className={typeof className === "function" ? (state) => className(stateOf(state)) : className}
      pasteTarget={pasteTarget ?? undefined}
      target={page ? "document" : undefined}
    >
      {(state) => (
        <>
          {onDraggingChange && <DraggingReport dragging={state.dragging} onChange={onDraggingChange} />}
          {typeof children === "function" ? children(stateOf(state)) : children}
        </>
      )}
    </FileInputDropzone>
  );
}
