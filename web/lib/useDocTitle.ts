import { useEffect } from "react";

/** Sets document.title for client-rendered routes (App Router client pages
 *  can't export static metadata). Helps tab labels and screen-reader context. */
export function useDocTitle(title: string) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}
