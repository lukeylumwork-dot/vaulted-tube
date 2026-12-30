import { useEffect, useRef, useState } from "react";
import Thumbnail from "@/components/Thumbnail";
import { useSettings } from "@/context/SettingsContext";

/**
 * For anything with a cover that opens when pressed. With covers blurred, the
 * first tap on a touch screen shows the cover and the second one opens it.
 */
export function useCoverReveal() {
  const { coversBlurred } = useSettings();
  const [isRevealed, setIsRevealed] = useState(false);
  const isTouch = useRef(false);

  useEffect(() => setIsRevealed(false), [coversBlurred]);

  const blurred = coversBlurred && !isRevealed;
  return {
    blurred,
    pressProps: {
      onPointerDown: (e: React.PointerEvent) => { isTouch.current = e.pointerType !== "mouse"; },
      onClick: (e: React.MouseEvent) => {
        if (blurred && isTouch.current) {
          e.preventDefault();
          setIsRevealed(true);
        }
        isTouch.current = false;
      },
    },
  };
}

interface Props {
  id: string;
  title: string;
  src?: string;
  blurred: boolean;
  /** Labels that lie on the picture. */
  children?: React.ReactNode;
}

/** A 16:9 cover for a card. Goes inside an element with the `group` class. */
export default function Cover({ id, title, src, blurred, children }: Props) {
  return (
    <div className="dark relative aspect-video overflow-hidden rounded-lg bg-card text-foreground">
      <div className="cover-art absolute inset-0" data-blurred={blurred || undefined}>
        <Thumbnail videoId={id} title={title} src={src} />
      </div>
      <span className="absolute inset-0 rounded-lg border border-foreground/10 transition-colors group-hover:border-foreground/50" />
      {children}
    </div>
  );
}
