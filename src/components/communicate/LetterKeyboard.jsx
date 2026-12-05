import { Delete } from "lucide-react";

const LETTERS = [
  "ا", "ب", "ت", "ث", "ج", "ح",
  "خ", "د", "ذ", "ر", "ز", "س",
  "ش", "ص", "ض", "ط", "ظ", "ع",
  "غ", "ف", "ق", "ك", "ل", "م",
  "ن", "ه", "و", "ي", "ة", "ء",
];

export function LetterKeyboard({ onLetter, onBackspace }) {
  return (
    <div className="grid grid-cols-6 gap-2">
      {LETTERS.map((letter) => (
        <button
          key={letter}
          type="button"
          onClick={() => onLetter(letter)}
          className="tile-surface grid h-14 place-items-center font-heading text-xl font-medium transition-transform active:scale-[0.96]"
        >
          {letter}
        </button>
      ))}
      <button
        type="button"
        onClick={() => onLetter(" ")}
        className="tile-surface col-span-3 grid h-14 place-items-center text-sm font-medium text-muted-foreground transition-transform active:scale-[0.96]"
      >
        مسافة
      </button>
      <button
        type="button"
        onClick={onBackspace}
        className="tile-surface col-span-3 flex h-14 items-center justify-center gap-2 text-sm font-medium transition-transform active:scale-[0.96]"
      >
        <Delete className="h-5 w-5" aria-hidden="true" />
        حذف
      </button>
    </div>
  );
}