import { PropsWithChildren } from "react";
import BehaviorShortNames from "./behavior-short-names.json";
import { fitTextFontSize } from "./fitText";

interface KeyProps {
  selected?: boolean;
  width: number;
  height: number;
  oneU: number;
  header?: string;
  onClick?: () => void;
  label?: string;
}

interface BehaviorShortName {
  short?: string;
}

const shortNames: Record<string, BehaviorShortName> = BehaviorShortNames;

const shortenHeader = (header: string | undefined) => {
  if (typeof header === "undefined") {
    return "";
  }
  // Empty string is a valid header for behaviors where we don't want to see a header, which is falsy
  // So we use an undefined check here
  const shortName = shortNames[header]?.short;
  return typeof shortName !== "undefined" ? shortName : header;
};

export const Key = ({
  selected = false,
  width,
  height,
  oneU,
  header,
  onClick,
  label,
  children,
}: PropsWithChildren<KeyProps>) => {
  const pixelWidth = width * oneU - 2;
  const pixelHeight = height * oneU - 2;
  const headerLabel = shortenHeader(header);
  // Shrink long behavior names to fit (wrapping by word over at most two
  // lines) instead of truncating them or cutting words apart.
  const headerFontSize = fitTextFontSize(headerLabel, pixelWidth, 2, 9, 5.5);

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      title={label || header}
      className={`group rounded-md relative flex flex-col overflow-hidden p-0.5 cursor-pointer border border-solid transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${selected ? "bg-primary text-primary-content border-primary ring-2 ring-primary ring-offset-2 ring-offset-base-300" : "bg-base-100 text-base-content border-base-content/20 hover:bg-base-200 hover:border-primary"}`}
      style={{
        width: `${pixelWidth}px`,
        height: `${pixelHeight}px`,
      }}
      onClick={onClick}
    >
      {headerLabel && (
        <div
          className="line-clamp-2 w-full shrink-0 break-normal px-0.5 text-center font-medium opacity-90"
          style={{ fontSize: `${headerFontSize}px`, lineHeight: 1.15 }}
        >
          {headerLabel}
        </div>
      )}
      <div className="flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden text-center">
        {children}
      </div>
    </button>
  );
};
