import { forwardRef } from "react";

interface FileImportInputProps {
  /** Accessible name of the file chooser, for example "Import". */
  readonly label: string;
  /** Gets the chosen file; the chooser is emptied, so the same file can be chosen again. */
  readonly onFile: (file: File) => void;
  readonly disabled?: boolean;
  /** The kinds of files that can be chosen. */
  readonly accept?: string;
}

/**
 * The hidden file chooser behind an "Import" button: the button clicks it through the ref. One block for every game
 * that imports its own cards from a file.
 */
export const FileImportInput = forwardRef<HTMLInputElement, FileImportInputProps>(
  function FileImportInput(
    { label, onFile, disabled = false, accept = ".json,application/json" },
    ref,
  ) {
    return (
      <input
        accept={accept}
        aria-label={label}
        className="visually-hidden"
        disabled={disabled}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) onFile(file);
        }}
        ref={ref}
        tabIndex={-1}
        type="file"
      />
    );
  },
);
