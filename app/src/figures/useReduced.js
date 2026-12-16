import { useEffect, useState } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";
const osOn = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(QUERY).matches;
const switchOn = () => typeof document !== "undefined" && document.documentElement.dataset.motion === "reduced";

/** True when the OS asks for reduced motion OR the site Motion switch (html data-motion) is "reduced". Live. */
export function useReduced() {
  const [os, setOs] = useState(osOn);
  const [sw, setSw] = useState(switchOn);
  useEffect(() => {
    const sync = () => {
      setOs(osOn());
      setSw(switchOn());
    };
    sync(); // either source may flip between first render and this effect
    const mq = typeof window.matchMedia === "function" ? window.matchMedia(QUERY) : null;
    const onMq = (e) => setOs(typeof e?.matches === "boolean" ? e.matches : osOn());
    if (mq?.addEventListener) mq.addEventListener("change", onMq);
    else mq?.addListener?.(onMq);
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
    return () => {
      if (mq?.removeEventListener) mq.removeEventListener("change", onMq);
      else mq?.removeListener?.(onMq);
      mo.disconnect();
    };
  }, []);
  return os || sw;
}
