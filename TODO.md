* The "Features" section needs a full redesign.
* Mobile pass.

-----

NEED:
* Caching and delivery. Confirm Brotli or gzip compression, immutable long-lived caching for hashed assets, sensible caching for HTML, CDN behavior, correct MIME types, and HTTP/2 or HTTP/3 support. Make sure remote images and fonts are not defeating caching.
* Security and privacy. Add or review CSP, HSTS, Referrer-Policy, Permissions-Policy, frame restrictions, cookie attributes, dependency vulnerabilities, exposed environment variables, and data retention. Verify that third-party resources do not receive user data unnecessarily.

-----

DONE:
* Semantic HTML - do a pass were you focus on using semantic HTML whereever possible. This is a good habit to have for both SEO and a11y reasons. Semantic HTML should always be used when it makes sense to do so.
* Font performance. Remove unused families, styles, and weights. Prefer WOFF2, subset where worthwhile, preload only fonts needed immediately, and use appropriate fallback fonts and font-display behavior to minimize layout movement. Astro now provides a unified font API. Astro fonts guide (https://docs.astro.build/en/guides/fonts).
* Run a pass through the website where you remove any redundant code. Components that are not used, comments that just explains the obvious or are outdated, lines of code that are unnecessarily complex.
* Image performance. The website is VERY image-dense. We need to make sure it's optimized for the user. The more lightweight the better!
* Astro islands and rendering strategy. Review every hydrated component and its client:* directive. Prefer static Astro components; use client:visible, client:idle, or client:media instead of client:load where possible. Treat client:only as a last resort. Remove unused framework integrations, and keep dynamic or personalized rendering isolated. Astro's server islands can preserve caching for the rest of the page.
* JavaScript. Our goal with this website is to ship just the necessary JavaScript. So, let's go through all the JS that we're shipping to the user and check if we need it, or if HTML/CSS already have native solutions to our problems, or if we have other workarounds. Moreover, whereever we DO need JS, we need to think about how it works without JS in case the user has it disabled. We do not need to reinvent the wheel for them.
* Styles that can be TailwindCSS. We have SO MUCH STYLING on this website. We need to check what we need to put into our actual globals.css design system. Anything we're missing? Any colors we're hard-coding that needs to be there? What about consistency in things like fonts, radius, shadows, etc? So let's do a pass where we clean this up.
* Architecture. Does it follow the best practices for Astro projects? Any improvements?