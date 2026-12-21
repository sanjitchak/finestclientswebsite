# Changelog

## Complete the Grow Online Today partner landing page

- Expanded the Finest Clients page with partner statistics, six coaching challenges, three hiring warnings, illustrated service cards, a four-stage process, an eight-row comparison and three clearly labeled creative concepts. Added six partner reviews, expanded FAQs, mobile navigation, floating shortcuts, closing contact panel and footer links.
- The local plan preview uses the existing table for included services, PPP prices, India rates and email destinations. Growth starts selected. The table and email links work independently of the preview. Existing As Seen On logos, campaign offer and six video dialogs remain in place. No new add-ons or delivery guarantees.
- No API, credential, cookie, form submission, billing or tracking changes. Selecting a plan only updates the page. Email links open the visitor’s mail app. Existing YouTube behavior is unchanged.
- Checked HTML structure, internal links, JSON-LD, price and video IDs, git diff --check and Chrome at 320, 390, 768, 1024 and 1440 px. Verified the menu, shortcuts, all three plan choices, images, FAQs, contrast and desktop/mobile playback and dismissal for all six interviews. Both npm run lint and npm test returned ENOENT because this static website repository has no package.json.
- Roll back by reverting this commit on main and letting GitHub Pages republish.

## Larger testimonial player, page contrast and India pricing

- Size portrait and landscape videos to the available screen with a dark backdrop, white title and yellow close control. Keep essential player styles in the page and version the stylesheet URL to avoid stale styling. Updated text, controls, keyboard focus and pricing colors across the partner page.
- Show ₹11,000, ₹20,000 and ₹30,000 per month for India. Retain the larger $499, $799 and $1,199 PPP figures. Remove plan conversion estimates and update the starting fee. No billing, tracking, API, data collection or credential changes.
- Local Chrome verified all six videos and dismissal on desktop and mobile, prices, portrait and landscape layouts, and the player with the external stylesheet blocked. Axe reported no color contrast failures at 1440, 390, 320 and 844 pixels. Markup, link checks and git diff --check passed. npm run lint and npm test returned ENOENT because the static website has no package.json.
- Revert this commit on main to restore the previous styling and estimated rupee amounts.

## Play partner testimonials on the page

- All six testimonial cards open a responsive dialog with inline playback. Three portrait videos use a taller player. Closing via button, backdrop or Escape removes the player and returns focus. Direct video links remain as a fallback without JavaScript.
- The YouTube privacy-enhanced iframe loads only after activation. Playback contacts YouTube and shares the page origin. Existing thumbnail requests remain unchanged. No API, form, credentials or tracking configuration changes.
- Chrome at 1440 and 390 pixels confirmed playback progressed in each video, all three close methods removed the iframe, focus returned, and the URL stayed unchanged. HTML, links, pricing and git diff --check passed. npm run lint and npm test returned ENOENT because this static repository has no package.json.
- Revert this commit to restore the previous external video links.

## PPP pricing display

- Show the three monthly prices prominently in PPP dollars and smaller rupee equivalents (₹10,978, ₹17,578 and ₹26,378) using the previous partner page’s implied ₹22 per PPP dollar. Apply the same convention to client spending and lead cost. These are illustrative equivalents, with no payment or data processing changes.
- Verified the HTML, pricing table, images, FAQ and plan links in Chrome at 1440, 390 and 320 pixels. Git whitespace checks passed. Both npm commands still return ENOENT because this repository has no package.json.
- Revert this commit to restore the USD-only plan display.

## Meta ads management for coaches

- Redesigned grow-online-today.html in Finest Clients colors with agency partner Grow Online Today, As Seen On logos, service details, client stories, FAQs and a responsive plan comparison.
- Starter ($499), Growth ($799) and Complete ($1,199) are monthly USD fees. Advertising and third-party software are separate. Plan buttons open email inquiries to Sanjit at the partner agency. No checkout or server configuration is required.
- No form submissions, tracking changes, credentials, API or database changes. YouTube serves testimonial thumbnails and opens in a separate tab for playback. Google Fonts serves the page fonts.
- Checked HTML nesting, JSON-LD, links, partner video IDs and prices. Chrome at 1440, 390 and 320 pixels verified the ten service rows, pricing navigation, email links, image loading, FAQ and horizontal fit. Git whitespace checks passed. Both npm run lint and npm test returned ENOENT because this static site has no package.json.
- To roll back, revert this change on main and let GitHub Pages republish.

## Aquarium shake on the main 404 page

- Added phone shake, tilt, desktop window movement and a Shake aquarium button. Water, spray, digits, bubbles and grass respond together. Reduced motion disables the effect.
- Where required, the button requests browser motion permission. Sensor readings stay local. No server configuration changes.
- Checked desktop and mobile button behavior, simulated sensor events, settling, reduced motion and Git whitespace. Physical phone testing remains open. No npm scripts are defined.
- Revert this commit to restore the original floating scene.

## Main website 404 page

- Added a black and yellow Lost at Sea page with floating, draggable digits, ripples, reduced-motion support and a homepage link. GitHub Pages serves it for missing URLs.
- Pointer movement stays in the browser. The page uses the existing logo and Google Fonts. No API, DNS or storage changes.
- Checked desktop and mobile layouts, script syntax and Git whitespace. This static site has no npm scripts.
- Revert this commit on main to restore the default GitHub Pages error page.

## 2026-12-13 · Grow Online Today currency display

- Show all three US dollar PPP amounts first at 24–32px, with the original rupee amounts underneath at 14px. Values and attribution are unchanged.
- Static HTML and page-specific CSS only. No configuration, security, data, tracking or API changes.
- Verified the amounts, font sizes, line placement and page width in Chrome at 320, 390, 768 and 1440px. Git diff checks passed. HTML Tidy retained two aria-current warnings. npm run lint and npm test returned ENOENT because the site has no package.json.
- Revert this commit on main to restore the rupee-first display.

## 2026-12-13 · Grow Online Today partner page

- Reworked the partner page with a responsive funnel illustration, shorter copy and separate agency and client figures. Design review used [Unslop by Damir Sokolovsky](https://github.com/heydamir/unslop).
- Only this page loads the new stylesheet. All 14 link destinations and the structured data are unchanged. No new scripts, data collection, permissions, storage, API or DNS changes.
- Verified locally in Chrome at 320, 390, 768 and 1440 pixels with no horizontal overflow or broken images. Compared links and JSON-LD against production, checked the partner destination and ran git diff --check. HTML Tidy reported only two aria-current warnings. npm run lint and npm test could not run because this static site has no package.json.
- To roll back, revert this commit on main and verify the previous HTML and shared stylesheet on GitHub Pages.

## Homepage legal name

- Added the supplied legal name, SANJIT CHAKRABARTI, directly below the address on the homepage.
- The name is public static text. The change requires no configuration, data collection, or DNS updates.
- Verification covers desktop and mobile footer placement and Git whitespace checks. This static repository has no npm scripts.
- To roll back, revert the commit on `main` and let GitHub Pages republish.

## Footer address label and city

- Added an Address heading and formatted the address beneath it in title case, including New Delhi before the PIN code.
- The footer uses static text and needs no configuration, tracking, or data collection changes.
- Verification covers the heading and address on desktop and mobile, plus Git whitespace checks. This static repository has no npm scripts.
- To roll back, revert the commit on `main` and let GitHub Pages republish.

## 2026-11-20

- Promoted the homepage footer address to a bold heading that wraps within the existing footer grid.
- The same public address remains static, with no configuration, tracking, or data collection changes.
- Verification covers heading semantics, computed bold weight, and fit at desktop and mobile widths. The static repository has no npm scripts.
- To restore the previous paragraph styling, revert the heading change on `main` and let GitHub Pages republish.


- Added the Finest Clients address to the homepage footer. It uses the existing footer typography and responsive layout.
- Publishes the supplied address as static text. No configuration, tracking, or data collection changed.
- Verification covers the footer at desktop and mobile widths and checks the Git diff for whitespace errors.
- To roll back, revert this change on `main` and let GitHub Pages republish.
