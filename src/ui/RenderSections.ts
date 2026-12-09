import {
  ADDITIONAL_WORK_SECTION,
  additionalWork,
  CONTACT_LINKS,
  IDENTITY,
  STACK_LEDGER,
  TAVEON_DIGII,
  type AdditionalProject,
} from '../data/portfolio';

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

export function renderAdditionalProjectHtml(project: AdditionalProject): string {
  const primaryView = project.views[0]!;
  const viewButtonsHtml =
    project.views.length > 1
      ? `<div class="view-toggle-group" role="group" aria-label="${escapeHtml(project.title)} desktop view">
          ${project.views
            .map(
              (view, idx) => `
            <button
              type="button"
              class="reel-btn${idx === 0 ? ' is-active' : ''}"
              data-project-view-src="${escapeHtml(view.src)}"
              data-project-view-alt="${escapeHtml(view.alt)}"
              data-project-view-caption="${escapeHtml(view.caption)}"
            >
              ${escapeHtml(view.label)}
            </button>`
            )
            .join('')}
        </div>`
      : '';

  const repoBtnHtml = project.repoUrl
    ? `<a
        href="${escapeHtml(project.repoUrl)}"
        target="_blank"
        rel="noopener noreferrer"
        class="editorial-btn editorial-btn--primary slice-hover-target"
        data-kinetic="snap-decode"
      >
        <span data-decode-text>View Repository ↗</span>
      </a>`
    : '';

  const liveBtnHtml = project.liveUrl
    ? `<a
        href="${escapeHtml(project.liveUrl)}"
        target="_blank"
        rel="noopener noreferrer"
        class="editorial-btn slice-hover-target"
        data-kinetic="snap-decode"
      >
        <span data-decode-text>Live Platform ↗</span>
      </a>`
    : '';

  const mobileStageHtml = project.mobileView
    ? `<div class="robothon-mobile-col">
        <div class="browser-chrome">
          <span class="mono-micro">${escapeHtml(project.mobileView.label)}</span>
        </div>
        <button
          type="button"
          class="robothon-frame-btn"
          data-lightbox-src="${escapeHtml(project.mobileView.src)}"
          data-lightbox-caption="${escapeHtml(project.mobileView.caption)}"
          aria-label="Inspect ${escapeHtml(project.title)} mobile view"
        >
          <img
            src="${escapeHtml(project.mobileView.src)}"
            alt="${escapeHtml(project.mobileView.alt)}"
            class="robothon-mobile-img"
            loading="eager"
          />
        </button>
      </div>`
    : '';

  return `
    <div class="additional-project-meta">
      <div class="additional-meta-left">
        <div class="additional-project-org" data-kinetic="tumbler">
          ${escapeHtml(project.index)} · ${escapeHtml(project.organization)} · ${escapeHtml(project.category)}
        </div>
        <h3 class="project-display" data-kinetic="block-wipe">${escapeHtml(project.title)}</h3>
        <div class="mono-micro" data-kinetic="tumbler">${escapeHtml(project.role)}</div>
      </div>

      <div class="additional-meta-right">
        <p class="body-prose" data-kinetic="block-wipe">${escapeHtml(project.summary)}</p>
        <div class="capability-line" data-kinetic="snap-decode">${escapeHtml(project.capabilities)}</div>
        <div class="robothon-toolbar">
          ${liveBtnHtml}
          ${repoBtnHtml}
          ${viewButtonsHtml}
        </div>
      </div>
    </div>

    <div class="robothon-stage-grid shutter-host" id="additional-stage-host">
      <div class="robothon-desktop-col${project.mobileView ? '' : ' is-full'}">
        <div class="browser-chrome">
          <span class="mono-micro">Desktop · 1440×900</span>
          <span class="mono-micro">${escapeHtml(project.id)}</span>
        </div>
        <button
          type="button"
          id="additional-desktop-trigger"
          class="robothon-frame-btn"
          data-lightbox-src="${escapeHtml(primaryView.src)}"
          data-lightbox-caption="${escapeHtml(primaryView.caption)}"
          aria-label="Inspect ${escapeHtml(project.title)} desktop view"
        >
          <img
            id="additional-desktop-img"
            src="${escapeHtml(primaryView.src)}"
            alt="${escapeHtml(primaryView.alt)}"
            class="robothon-desktop-img"
            loading="eager"
          />
        </button>
      </div>
      ${mobileStageHtml}
    </div>
  `;
}

export function renderPortfolioSections(): void {
  // ACT 02: TAVEON LABS -> DIGII+
  const digiiSec = document.getElementById('act-digii');
  if (digiiSec) {
    const studioLinksHtml = TAVEON_DIGII.studioLinks
      .map(
        (link) => `
        <a
          href="${escapeHtml(link.url)}"
          target="_blank"
          rel="noopener noreferrer"
          class="studio-outbound-link block-sweep-dark"
          data-kinetic="snap-decode"
        >
          <span data-decode-text>${escapeHtml(link.label)}</span>
        </a>`
      )
      .join('');

    const screensHtml = TAVEON_DIGII.product.screens
      .map(
        (screen) => `
        <figure class="digii-reel-item">
          <button
            type="button"
            class="digii-screen-frame"
            data-lightbox-src="${escapeHtml(screen.src)}"
            data-lightbox-caption="${escapeHtml(`${screen.index} ${screen.label} — Digii+`)}"
            aria-label="Inspect Digii+ ${escapeHtml(screen.label)} screen"
          >
            <img
              src="${escapeHtml(screen.src)}"
              alt="${escapeHtml(screen.alt)}"
              class="digii-screen-img"
              loading="eager"
            />
          </button>
          <figcaption class="digii-screen-caption">
            <span class="mono-micro" data-kinetic="tumbler">${escapeHtml(screen.index)}</span>
            <span>${escapeHtml(screen.label)}</span>
          </figcaption>
        </figure>`
      )
      .join('');

    digiiSec.innerHTML = `
      <div class="aperture-frame shutter-host">
        <div class="studio-band-header">
          <div class="studio-band-brand">
            <img
              src="${escapeHtml(TAVEON_DIGII.studioLogo)}"
              alt="${escapeHtml(TAVEON_DIGII.studioName)}"
              class="studio-band-logo"
            />
            <div class="studio-band-copy">
              <span class="studio-band-title" data-kinetic="block-wipe">${escapeHtml(TAVEON_DIGII.studioName)}</span>
              <span class="studio-band-note" data-kinetic="block-wipe">
                <em class="serif-italic">${escapeHtml(TAVEON_DIGII.studioAccentLead)}</em> ${escapeHtml(TAVEON_DIGII.studioStatementRest)}
              </span>
            </div>
          </div>

          <div class="studio-band-links">
            ${studioLinksHtml}
          </div>
        </div>

        <svg class="spatial-connector-svg" viewBox="0 0 120 42" fill="none" aria-hidden="true">
          <path
            class="spatial-connector-path"
            d="M 20 0 L 20 26 L 112 26"
            stroke="#10B981"
            stroke-opacity="0.7"
            stroke-width="1"
          />
          <rect class="spatial-connector-tick" x="112" y="23" width="6" height="6" fill="#FF2E00" />
        </svg>

        <div class="digii-nested-layout">
          <div class="digii-sticky-col">
            <div class="digii-lockup">
              <img
                src="${escapeHtml(TAVEON_DIGII.product.logo)}"
                alt="Digii+ icon"
                class="digii-icon"
              />
              <span class="mono-micro" data-kinetic="tumbler">${escapeHtml(TAVEON_DIGII.product.label)}</span>
            </div>

            <h2 class="section-display kinetic-title" data-kinetic="scrub-decode">${escapeHtml(TAVEON_DIGII.product.title)}</h2>

            <p class="body-prose" data-kinetic="block-wipe">${escapeHtml(TAVEON_DIGII.product.summary)}</p>

            <div class="capability-line" data-kinetic="snap-decode">${escapeHtml(TAVEON_DIGII.product.capabilities)}</div>

            <div>
              <a
                href="${escapeHtml(TAVEON_DIGII.product.primaryLink.url)}"
                target="_blank"
                rel="noopener noreferrer"
                class="editorial-btn editorial-btn--primary slice-hover-target"
                data-kinetic="snap-decode"
              >
                <span data-decode-text>${escapeHtml(TAVEON_DIGII.product.primaryLink.label)}</span>
              </a>
            </div>
          </div>

          <div class="digii-reel-col">
            <div class="reel-toolbar">
              <div class="reel-title-group">
                <span id="digii-reel-count" class="mono-micro reel-counter">01 / 05</span>
                <span class="mono-micro">App Screens · Drag or click to inspect</span>
              </div>
              <div class="reel-controls">
                <button type="button" class="reel-btn" data-reel-dir="-1" aria-label="Previous screens">←</button>
                <button type="button" class="reel-btn" data-reel-dir="1" aria-label="Next screens">→</button>
              </div>
            </div>

            <div id="digii-reel" class="digii-reel-viewport">
              <div class="digii-reel-track">
                ${screensHtml}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ACT 03: ADDITIONAL WORK (SCALABLE MULTI-PROJECT SELECTOR)
  const additionalSec = document.getElementById('additional-work');
  if (additionalSec && additionalWork.length > 0) {
    const firstProject = additionalWork[0]!;
    const totalCount = String(additionalWork.length).padStart(2, '0');

    const tabsHtml = additionalWork
      .map(
        (proj, idx) => `
        <button
          type="button"
          role="tab"
          id="tab-${escapeHtml(proj.id)}"
          class="project-selector-tab block-sweep-dark${idx === 0 ? ' is-active' : ''}"
          aria-selected="${idx === 0 ? 'true' : 'false'}"
          aria-controls="additional-work-panel"
          tabindex="${idx === 0 ? '0' : '-1'}"
          data-project-index="${idx}"
          data-kinetic="snap-decode"
        >
          <span class="selector-tab-inner">
            <span class="selector-idx">${escapeHtml(proj.index)}</span>
            <span class="selector-sep" aria-hidden="true">·</span>
            <span class="selector-name" data-decode-text>${escapeHtml(proj.title)}</span>
            <span class="selector-sep" aria-hidden="true">·</span>
            <span class="selector-org">${escapeHtml(proj.organization)}</span>
          </span>
        </button>`
      )
      .join('');

    additionalSec.innerHTML = `
      <div class="aperture-frame shutter-host">
        <div class="additional-header-row">
          <div class="additional-title-col">
            <div class="mono-micro additional-eyebrow" data-kinetic="scrub-decode">${escapeHtml(ADDITIONAL_WORK_SECTION.eyebrow)}</div>
            <h2 class="section-display kinetic-title" data-kinetic="scrub-decode">${escapeHtml(ADDITIONAL_WORK_SECTION.title)}</h2>
          </div>
          <p class="body-prose additional-subtitle" data-kinetic="block-wipe">${escapeHtml(ADDITIONAL_WORK_SECTION.subtitle)}</p>
        </div>

        <svg class="spatial-connector-svg spatial-connector-svg--amber" viewBox="0 0 120 28" fill="none" aria-hidden="true">
          <path
            class="spatial-connector-path"
            d="M 1 0 L 1 16 L 84 16"
            stroke="#EA580C"
            stroke-opacity="0.75"
            stroke-width="1"
          />
          <rect class="spatial-connector-tick" x="84" y="13" width="6" height="6" fill="#FF2E00" />
        </svg>

        <div class="project-selector-rail">
          <div class="project-selector-tabs" role="tablist" aria-label="Additional Work projects">
            ${tabsHtml}
          </div>
          <div id="additional-work-count" class="mono-micro selector-readout" data-kinetic="tumbler">
            01 / ${escapeHtml(totalCount)}
          </div>
        </div>

        <div
          id="additional-work-panel"
          class="additional-panel shutter-host"
          role="tabpanel"
          aria-labelledby="tab-${escapeHtml(firstProject.id)}"
        >
          ${renderAdditionalProjectHtml(firstProject)}
        </div>
      </div>
    `;
  }

  // ACT 04: ENGINEERING STACK (WARM ALABASTER FINALE)
  const stackSec = document.getElementById('act-stack');
  if (stackSec) {
    const rowsHtml = STACK_LEDGER.map(
      (row) => `
      <div class="stack-ledger-row rule-sweep-row block-sweep-light">
        <span class="rule-sweep-line" aria-hidden="true"></span>
        <div class="stack-row-inner rule-sweep-inner">
          <span class="stack-row-label" data-kinetic="tumbler">${escapeHtml(row.category)}</span>
          <span class="stack-row-items" data-kinetic="tumbler">${escapeHtml(row.items)}</span>
        </div>
      </div>`
    ).join('');

    stackSec.innerHTML = `
      <div class="alabaster-grid">
        <div class="alabaster-intro-col">
          <h2 class="alabaster-display kinetic-title" data-kinetic="scrub-decode">Engineering Stack</h2>
          <p class="alabaster-note" data-kinetic="block-wipe">
            Core languages, mobile release engineering, and verification tooling.
          </p>
        </div>
        <div class="alabaster-rows-col">
          ${rowsHtml}
        </div>
      </div>
    `;
  }

  // ACT 05: CONTACT & COLOPHON (WARM ALABASTER FINALE)
  const contactSec = document.getElementById('act-contact');
  if (contactSec) {
    const rowsHtml = CONTACT_LINKS.map(
      (link) => `
      <a
        href="${escapeHtml(link.url)}"
        target="_blank"
        rel="noopener noreferrer"
        class="alabaster-contact-row rule-sweep-row block-sweep-light"
      >
        <span class="rule-sweep-line" aria-hidden="true"></span>
        <div class="contact-row-inner rule-sweep-inner">
          <span class="alabaster-contact-label">${escapeHtml(link.label)}</span>
          <span class="alabaster-contact-handle">${escapeHtml(link.handle)}</span>
          <span class="alabaster-contact-arrow arrow-swap" aria-hidden="true">
            <span class="arrow-glyph arrow-glyph--out">↗</span>
            <span class="arrow-glyph arrow-glyph--in">↗</span>
          </span>
        </div>
      </a>`
    ).join('');

    contactSec.innerHTML = `
      <div class="alabaster-contact-header">
        <h2 class="alabaster-display kinetic-title" data-kinetic="scrub-decode">Contact</h2>
        <p class="contact-invite" data-kinetic="block-wipe">${escapeHtml(IDENTITY.contactInvite)}</p>
      </div>

      <nav class="alabaster-contact-list" aria-label="External profiles and links">
        ${rowsHtml}
      </nav>

      <div id="email-action-block" class="email-action-block">
        <div class="email-meta-strip">
          <span class="mono-micro email-meta-label" data-kinetic="tumbler">Direct Email</span>
          <span class="email-address-readout">${escapeHtml(IDENTITY.email)}</span>
        </div>
        <div class="email-action-controls">
          <button
            type="button"
            id="copy-email-btn"
            class="alabaster-copy-btn shutter-host slice-hover-target"
            data-email="${escapeHtml(IDENTITY.email)}"
          >
            <span id="copy-email-label">COPY EMAIL</span>
          </button>
          <a
            href="mailto:${escapeHtml(IDENTITY.email)}"
            class="email-mailto-link block-sweep-light"
            rel="noopener noreferrer"
          >
            <span>Open Mail App ↗</span>
          </a>
        </div>
      </div>

      <div class="alabaster-footer-bar">
        <div class="alabaster-copyright" data-kinetic="tumbler">${escapeHtml(IDENTITY.copyright)}</div>
      </div>
    `;
  }
}
