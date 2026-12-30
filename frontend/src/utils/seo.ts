import { useEffect } from "react";

export function usePageMeta(title: string, robots: "index, follow" | "noindex, nofollow" = "noindex, nofollow") {
  useEffect(() => {
    document.title = title;
    let tag = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!tag) {
      tag = document.createElement("meta");
      tag.name = "robots";
      document.head.appendChild(tag);
    }
    tag.content = robots;
  }, [title, robots]);
}
