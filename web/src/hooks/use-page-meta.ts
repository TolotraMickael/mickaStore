import { useEffect } from "react";

interface PageMeta {
  title: string;
  description?: string;
  image?: string;
  canonicalPath?: string;
  jsonLd?: Record<string, unknown>;
  noindex?: boolean;
}

const SITE_NAME = "MickaStore";
const SITE_URL = import.meta.env.VITE_SITE_URL || "https://mickastore.mg";

function setMeta(selector: string, attribute: string, value: string) {
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement("meta");
    const [name, content] = selector
      .replace(/^meta\[|\]$/g, "")
      .split("=");
    element.setAttribute(name.replace(/["']/g, ""), content.replace(/["']/g, ""));
    document.head.appendChild(element);
  }
  element.setAttribute(attribute, value);
}

/**
 * Met à jour le title, la description, les balises Open Graph, l'URL
 * canonique et les données structurées JSON-LD de la page courante.
 */
export function usePageMeta({
  title,
  description,
  image,
  canonicalPath,
  jsonLd,
  noindex,
}: PageMeta) {
  useEffect(() => {
    const fullTitle = title.includes(SITE_NAME)
      ? title
      : `${title} - ${SITE_NAME}`;
    document.title = fullTitle;

    setMeta('meta[name="description"]', "content", description ?? "");
    setMeta(
      'meta[name="robots"]',
      "content",
      noindex ? "noindex, nofollow" : "index, follow",
    );
    setMeta('meta[property="og:title"]', "content", fullTitle);
    setMeta(
      'meta[property="og:description"]',
      "content",
      description ?? "",
    );
    setMeta(
      'meta[property="og:url"]',
      "content",
      `${SITE_URL}${canonicalPath ?? window.location.pathname}`,
    );
    if (image) setMeta('meta[property="og:image"]', "content", image);

    const link = document.head.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    if (link) {
      link.href = `${SITE_URL}${canonicalPath ?? window.location.pathname}`;
    }

    const scriptId = "page-jsonld";
    document.getElementById(scriptId)?.remove();
    if (jsonLd) {
      const script = document.createElement("script");
      script.id = scriptId;
      script.type = "application/ld+json";
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
  }, [title, description, image, canonicalPath, jsonLd, noindex]);
}
