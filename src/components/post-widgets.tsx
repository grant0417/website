import { Suspense, useEffect, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { WIDGETS } from "@/widgets";
import { MissingWidget } from "@/widgets/kit";

type Slot = { name: string; el: HTMLElement };

/**
 * Mounts interactive widgets into the `widget` slots of a post's HTML.
 * They render on the client only; the slot reserves space until then.
 */
export function PostWidgets({
  article,
  html,
}: {
  article: RefObject<HTMLElement | null>;
  html: string;
}) {
  const [slots, setSlots] = useState<Slot[]>([]);

  useEffect(() => {
    const root = article.current;
    if (!root) return;
    setSlots(
      Array.from(root.querySelectorAll<HTMLElement>("[data-widget]")).map(
        (fig) => ({
          name: fig.dataset.widget ?? "",
          el: fig.querySelector<HTMLElement>(".widget-mount") ?? fig,
        }),
      ),
    );
  }, [article, html]);

  return slots.map(({ name, el }, i) => {
    const Widget = WIDGETS[name];
    return createPortal(
      <Suspense fallback={null}>
        {Widget ? <Widget /> : <MissingWidget name={name} />}
      </Suspense>,
      el,
      `${name}-${i}`,
    );
  });
}
