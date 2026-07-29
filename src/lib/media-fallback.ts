// `error` events don't bubble, so this has to listen on the capture phase
// at the document root rather than delegating the usual way.
document.addEventListener(
  "error",
  (event) => {
    const img = event.target;
    if (
      !(img instanceof HTMLImageElement) ||
      !img.hasAttribute("data-media-fallback")
    )
      return;

    img.style.display = "none";
    (img.nextElementSibling as HTMLElement | null)?.style.setProperty(
      "display",
      "flex",
    );
  },
  true,
);
