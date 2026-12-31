import { animate } from "animejs"
import mascotCat from "url:./assets/mascot-cat.png"
import "./content.css"
import {
  AUDIOBOOKBAY_DOMAIN_KEY,
  BILLI_MODE_KEY,
  DEFAULT_AUDIOBOOKBAY_DOMAIN,
  DEFAULT_BILLI_MODE,
  DEFAULT_WELIB_DOMAIN,
  DEFAULT_ZLIB_DOMAIN,
  WELIB_DOMAIN_KEY,
  WELIB_FILTERS_KEY,
  ZLIB_DOMAIN_KEY,
  ZLIB_FILTERS_KEY,
  buildWelibSearchUrl,
  buildZlibSearchUrl,
  type WelibPreferences,
  type ZlibPreferences
} from "./search-filters"

export const config = {
  matches: [
    "https://goodreads.com/book/*",
    "https://goodreads.com/*/book/*",
    "https://www.goodreads.com/book/*",
    "https://www.goodreads.com/*/book/*",
    "https://hardcover.app/*",
    "https://app.thestorygraph.com/*",
    "https://beta.thestorygraph.com/*",
    "https://www.thestorygraph.com/*",
    "https://www.babelio.com/livres/*",
    "https://www.novelupdates.com/series/*",
    // Start before SPA navigation from the homepage or a category to a book.
    "https://www.barnesandnoble.com/*"
  ]
}

const CHIP_ATTR = "data-goodlib-zlib-chip"
const CHIP_CLASS = "goodlib-chip"
const ZLIB_ENABLED_KEY = "zlibEnabled"
const WELIB_ENABLED_KEY = "welibEnabled"
const AUDIOBOOKBAY_ENABLED_KEY = "audiobookbayEnabled"
const GUTENBERG_ENABLED_KEY = "gutenbergEnabled"
const OCEANOFPDF_ENABLED_KEY = "oceanofpdfEnabled"
const CHIPS_WRAP_ATTR = "data-goodlib-chip-wrap"
const BILLI_TRIGGER_ATTR = "data-goodlib-billi-trigger"
const BILLI_MENU_ATTR = "data-goodlib-billi-menu"
const HARDCOVER_HOST = "hardcover.app"
const GOODREADS_HOST = "goodreads.com"
const STORYGRAPH_HOST = "thestorygraph.com"
const BABELIO_HOST = "babelio.com"
const NOVELUPDATES_HOST = "novelupdates.com"
const BARNES_NOBLE_HOST = "www.barnesandnoble.com"

const DEFAULT_DOMAIN = DEFAULT_ZLIB_DOMAIN

let currentZlibDomain = DEFAULT_DOMAIN
let currentWelibDomain = DEFAULT_WELIB_DOMAIN
let currentAudiobookbayDomain = DEFAULT_AUDIOBOOKBAY_DOMAIN

let welibFilters: WelibPreferences = {}
let zlibFilters: ZlibPreferences = {}

let billiMode = DEFAULT_BILLI_MODE

let activeBilliTrigger: HTMLButtonElement | null = null
let activeBilliMenu: HTMLDivElement | null = null
let currentBookTitle = ""
let currentSearchQuery = ""

const goodreadsTitleSelectors = [
  "h1[data-testid='bookTitle']",
  "h1.Text__title1",
  "h1"
]

const goodreadsAuthorSelectors = [
  "a[data-testid='name']",
  "[data-testid='authorName']",
  ".ContributorLinksList a.ContributorLink",
  "a.ContributorLink",
  "span.ContributorLink__name"
]

const hardcoverTitleSelectors = ["main h1", "h1"]
const storyGraphTitleSelectors = [
  ".book-title-author-and-series h3",
  "[data-testid='book-title']",
  "h3.font-semibold.text-2xl",
  "h3.font-semibold",
  "h3.font-bold",
  "h3"
]
const storyGraphAuthorSelectors = [".book-title-author-and-series a[href^='/authors/']", "a[href^='/authors/']"]

const babelioTitleSelectors = ["h1[itemprop='name']", "h1"]
const babelioAuthorSelectors = ["span[itemprop='author'] [itemprop='name']", "a[href^='/auteur/']", ".author", "[itemprop='author']"]

const novelUpdatesTitleSelectors = [".seriestitlenu", ".seriestitle", "div.seriestitlenu", ".series-title"]
const novelUpdatesAuthorSelectors = ["a[id='authtag']", "#authtag", "a[href*='/nauthor/']", ".author"]

const barnesNobleTitleSelectors = ["h1.product__title"]
const barnesNobleAuthorSelectors = [
  ".product__header .product__contributor a[href^='/authors/']"
]

const isHardcoverPage = () => window.location.hostname === HARDCOVER_HOST
const isGoodreadsPage = () => window.location.hostname.endsWith(GOODREADS_HOST)
const isStoryGraphPage = () =>
  window.location.hostname.endsWith(STORYGRAPH_HOST) &&
  window.location.pathname.includes("/books/")
const isBabelioPage = () =>
  window.location.hostname.endsWith(BABELIO_HOST) &&
  window.location.pathname.includes("/livres/")
const isNovelUpdatesPage = () =>
  window.location.hostname.endsWith(NOVELUPDATES_HOST) &&
  window.location.pathname.includes("/series/")

const isBarnesNoblePage = () => {
  const productPath = /^\/w\/[^/]+\/([1-9]\d*)\/?$/
  const productId = window.location.pathname.match(productPath)?.[1]
  if (window.location.hostname !== BARNES_NOBLE_HOST || !productId) {
    return false
  }

  const selectedEan = new URLSearchParams(window.location.search).get("ean") ?? ""
  const selectedFormat = normalizeText(
    document.querySelector(".product__header .product__prices > div:first-child")?.textContent ?? ""
  )
  const hasBookFormat = /^(?:Paperback|Hardcover|eBook|Audiobook|Large Print(?: \((?:Paperback|Hardcover)\))?)$/i.test(selectedFormat)

  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const data = JSON.parse(script.textContent ?? "")
      const nodes = Array.isArray(data) ? data : data?.["@graph"] ?? [data]
      if (!Array.isArray(nodes)) continue

      const hasBook = nodes.some((node) => {
        const types = [node?.["@type"], node?.additionalType].flat()
        if (!types.some((type) => /^(?:https?:\/\/schema\.org\/)?(?:Book|Audiobook)$/.test(type))) {
          return (
            types.includes("Product") &&
            hasBookFormat &&
            /^97[89]\d{10}$/.test(selectedEan) &&
            node?.sku === selectedEan
          )
        }

        const id = node?.["@id"] ?? node?.url
        if (typeof id !== "string") return false
        const url = new URL(id, window.location.href)
        return (
          url.hostname === BARNES_NOBLE_HOST &&
          url.pathname.match(productPath)?.[1] === productId
        )
      })
      if (hasBook) return true
    } catch {
      // Ignore malformed structured data and inspect the remaining scripts.
    }
  }
  return false
}

const getHardcoverTitle = (): HTMLElement | null => {
  for (const selector of hardcoverTitleSelectors) {
    const nodes = document.querySelectorAll(selector)
    for (let index = 0; index < nodes.length; index += 1) {
      const node = nodes[index]
      if (!(node instanceof HTMLElement)) continue
      const text = normalizeText(node.textContent ?? "")
      if (text.length === 0) continue

      const authorLink = node.parentElement?.querySelector('a[href^="/authors/"]')
      if (authorLink instanceof HTMLElement) {
        return node
      }
    }
  }

  return null
}

const getBookTitle = (): HTMLElement | null => {
  if (isHardcoverPage()) {
    return getHardcoverTitle()
  }

  const selectors = isStoryGraphPage()
    ? storyGraphTitleSelectors
    : isGoodreadsPage()
      ? goodreadsTitleSelectors
      : isBabelioPage()
        ? babelioTitleSelectors
        : isNovelUpdatesPage()
          ? novelUpdatesTitleSelectors
          : isBarnesNoblePage()
            ? barnesNobleTitleSelectors
            : null

  if (!selectors) return null

  for (const selector of selectors) {
    const nodes = document.querySelectorAll(selector)
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i]
      if (!(node instanceof HTMLElement)) continue
      if ((node.textContent ?? "").trim().length === 0) continue
      if (node.offsetParent === null && node.tagName !== "BODY") continue
      return node
    }
  }

  return null
}

const normalizeText = (value: string) => value.replace(/\s+/g, " ").trim()

const getCleanBookTitle = (title: HTMLElement): string => {
  const clone = title.cloneNode(true) as HTMLElement
  const injectedWrap = clone.querySelector(`[${CHIPS_WRAP_ATTR}]`)
  if (injectedWrap) {
    injectedWrap.remove()
  }

  return normalizeText(clone.textContent ?? "")
}

const getPrimaryAuthor = (): string => {
  if (isHardcoverPage()) {
    const title = getBookTitle()
    const titleBlock = title?.parentElement
    if (titleBlock) {
      const authorLinks = titleBlock.querySelectorAll('a[href^="/authors/"]')
      for (let index = 0; index < authorLinks.length; index += 1) {
        const node = authorLinks[index]
        if (!(node instanceof HTMLElement)) continue
        const text = normalizeText(node.textContent ?? "")
        if (text.length > 0) {
          return text
        }
      }
    }
  }

  const selectors = isStoryGraphPage()
    ? storyGraphAuthorSelectors
    : isGoodreadsPage()
      ? goodreadsAuthorSelectors
      : isBabelioPage()
        ? babelioAuthorSelectors
        : isNovelUpdatesPage()
          ? novelUpdatesAuthorSelectors
          : isBarnesNoblePage()
            ? barnesNobleAuthorSelectors
            : null

  if (!selectors) return ""

  for (const selector of selectors) {
    const node = document.querySelector(selector)
    if (!(node instanceof HTMLElement)) continue
    const text = normalizeText(node.textContent ?? "")
    if (text.length > 0) {
      return text
    }
  }

  return ""
}

const buildSearchQuery = (title: string, author?: string) =>
  [title, author].filter(Boolean).join(" ")

const removeChip = () => {
  closeBilliMenu()

  const chips = document.querySelectorAll(`[${CHIP_ATTR}]`)
  chips.forEach((chip) => chip.remove())

  const triggers = document.querySelectorAll(`[${BILLI_TRIGGER_ATTR}]`)
  triggers.forEach((trigger) => trigger.remove())
  activeBilliTrigger = null

  const wraps = document.querySelectorAll(`[${CHIPS_WRAP_ATTR}]`)
  wraps.forEach((wrap) => {
    if (wrap.childElementCount === 0) {
      wrap.remove()
    }
  })
}

type SourceKey = "zlib" | "welib" | "audiobookbay" | "gutenberg" | "oceanofpdf"

const SOURCE_ORDER: SourceKey[] = ["zlib", "welib", "audiobookbay", "oceanofpdf", "gutenberg"]

const sourceMeta: Record<
  SourceKey,
  { label: string; menuLabel: string; glyph: string; menuGlyph: string }
> = {
  zlib: { label: "Z-Lib", menuLabel: "Z-Lib", glyph: "z", menuGlyph: "Z" },
  welib: { label: "WeLib", menuLabel: "WeLib", glyph: "W", menuGlyph: "W" },
  audiobookbay: { label: "AudiobookBay", menuLabel: "AudiobookBay", glyph: "AB", menuGlyph: "AB" },
  gutenberg: { label: "Gutenberg", menuLabel: "Project Gutenberg", glyph: "PG", menuGlyph: "PG" },
  oceanofpdf: { label: "OceanofPDF", menuLabel: "Ocean of PDF", glyph: "OP", menuGlyph: "OP" }
}

const getSourceSubtitle = (source: SourceKey): string => {
  if (source === "zlib") return currentZlibDomain
  if (source === "welib") return currentWelibDomain
  if (source === "audiobookbay") {
    return currentAudiobookbayDomain.replace(/^https?:\/\//, "").replace(/\/+$/, "")
  }
  if (source === "oceanofpdf") return "oceanofpdf.com"
  return "gutenberg.org"
}

const getSourceQuery = (source: SourceKey, bookTitle: string, searchQuery: string) =>
  source === "audiobookbay" ? bookTitle : searchQuery

const getEnabledSources = (state: Record<SourceKey, boolean>): SourceKey[] =>
  SOURCE_ORDER.filter((source) => state[source])

const normalizeAudiobookbayDomain = (value: string) => {
  const trimmed = value.trim().replace(/\/+$/, "")
  if (!trimmed) {
    return DEFAULT_AUDIOBOOKBAY_DOMAIN
  }

  return /^https?:\/\//.test(trimmed) ? trimmed : `https://${trimmed}`
}

const buildSourceUrl = (source: SourceKey, query: string) => {
  if (source === "welib") {
    return buildWelibSearchUrl(query, welibFilters, currentWelibDomain)
  }
  if (source === "zlib") {
    return buildZlibSearchUrl(query, zlibFilters, currentZlibDomain)
  }
  const encoded = encodeURIComponent(query)
  if (source === "audiobookbay") {
    const normalizedAudiobookQuery = String(query).toLowerCase()
    const url = new URL("/", normalizeAudiobookbayDomain(currentAudiobookbayDomain))
    url.searchParams.set("s", normalizedAudiobookQuery)
    url.searchParams.set("cat", "undefined,undefined")
    return url.toString()
  }
  if (source === "gutenberg") {
    return `https://www.gutenberg.org/ebooks/search/?query=${encoded}`
  }
  if (source === "oceanofpdf") {
    return `https://oceanofpdf.com/?s=${encoded}`
  }

  return buildZlibSearchUrl(query, zlibFilters, currentZlibDomain)
}

const makeChip = (source: SourceKey, searchQuery: string) => {
  const chip = document.createElement("span")
  chip.setAttribute(CHIP_ATTR, source)
  chip.className = `${CHIP_CLASS} ${CHIP_CLASS}--${source}`
  chip.setAttribute("data-search-query", searchQuery)
  const glyph = sourceMeta[source].glyph
  const glyphClass =
    glyph.length > 1 ? "goodlib-chip-glyph goodlib-chip-glyph--wide" : "goodlib-chip-glyph"

  const icon = document.createElement("span")
  icon.className = "goodlib-chip-icon"

  const glyphNode = document.createElement("span")
  glyphNode.className = glyphClass
  glyphNode.textContent = glyph
  icon.appendChild(glyphNode)

  const label = document.createElement("span")
  label.className = "goodlib-chip-label"
  label.textContent = sourceMeta[source].label

  chip.replaceChildren(icon, label)
  chip.addEventListener("click", () => {
    const query = chip.getAttribute("data-search-query") ?? searchQuery
    window.open(buildSourceUrl(source, query), "_blank", "noopener,noreferrer")
  })

  return chip
}

const positionBilliMenu = (trigger: HTMLElement, menu: HTMLElement) => {
  const rect = trigger.getBoundingClientRect()
  if (rect.bottom < 0 || rect.top > window.innerHeight) {
    closeBilliMenu()
    return
  }

  const prevScrollTop = menu.scrollTop
  menu.style.maxHeight = ""
  const menuRect = menu.getBoundingClientRect()
  const gap = 8
  const pad = 8
  const spaceRight = window.innerWidth - rect.right - gap - pad

  let left: number
  let top: number
  let maxHeight = window.innerHeight - pad * 2

  if (spaceRight >= menuRect.width) {
    left = rect.right + gap
    top = Math.max(
      pad,
      Math.min(rect.top, window.innerHeight - pad - Math.min(menuRect.height, maxHeight))
    )
  } else {
    left = Math.max(
      pad,
      Math.min(
        rect.left + menuRect.width > window.innerWidth - pad ? rect.right - menuRect.width : rect.left,
        window.innerWidth - menuRect.width - pad
      )
    )
    top = rect.bottom + gap
    const spaceBelow = window.innerHeight - top - pad
    if (spaceBelow >= 120) {
      maxHeight = spaceBelow
    } else {
      top = Math.max(pad, window.innerHeight - pad - Math.min(menuRect.height, maxHeight))
    }
  }

  menu.style.left = `${Math.round(left)}px`
  menu.style.top = `${Math.round(top)}px`
  menu.style.maxHeight = `${Math.round(maxHeight)}px`
  if (prevScrollTop > 0) {
    menu.scrollTop = prevScrollTop
  }
}

const onMenuOutsideClick = (event: MouseEvent) => {
  const target = event.target as Node | null
  if (!target || activeBilliMenu?.contains(target) || activeBilliTrigger?.contains(target)) {
    return
  }
  closeBilliMenu()
}

const onMenuKeydown = (event: KeyboardEvent) => {
  if (event.key !== "Escape") return
  event.preventDefault()
  closeBilliMenu(true)
}

const onMenuViewportChange = (event?: Event) => {
  if (event?.target instanceof Node && activeBilliMenu?.contains(event.target)) {
    return
  }
  if (!activeBilliTrigger?.isConnected || !activeBilliMenu) {
    closeBilliMenu()
    return
  }
  positionBilliMenu(activeBilliTrigger, activeBilliMenu)
}

const closeBilliMenu = (restoreFocus = false) => {
  const focusTarget = restoreFocus ? activeBilliTrigger : null
  activeBilliMenu?.remove()
  activeBilliMenu = null
  document.querySelectorAll(`[${BILLI_MENU_ATTR}]`).forEach((el) => el.remove())

  if (activeBilliTrigger) {
    activeBilliTrigger.setAttribute("aria-expanded", "false")
    activeBilliTrigger.classList.remove("goodlib-billi-trigger--open")
  }

  document.removeEventListener("click", onMenuOutsideClick, true)
  document.removeEventListener("keydown", onMenuKeydown, true)
  window.removeEventListener("scroll", onMenuViewportChange, true)
  window.removeEventListener("resize", onMenuViewportChange)

  if (focusTarget?.isConnected) {
    focusTarget.focus()
  }
}

const populateBilliMenu = (menu: HTMLElement, state: Record<SourceKey, boolean>) => {
  const items = getEnabledSources(state).map((source) => {
    const query = getSourceQuery(source, currentBookTitle, currentSearchQuery)
    const item = document.createElement("button")
    item.type = "button"
    item.className = "goodlib-billi-row"
    item.setAttribute("role", "menuitem")
    item.setAttribute("data-goodlib-source", source)

    const avatar = document.createElement("span")
    avatar.className = `goodlib-billi-avatar goodlib-billi-avatar--${source}`
    avatar.textContent = sourceMeta[source].menuGlyph

    const copy = document.createElement("span")
    copy.className = "goodlib-billi-copy"

    const name = document.createElement("span")
    name.className = "goodlib-billi-name"
    name.textContent = sourceMeta[source].menuLabel

    const subtitle = document.createElement("span")
    subtitle.className = "goodlib-billi-subtitle"
    subtitle.textContent = getSourceSubtitle(source)

    copy.replaceChildren(name, subtitle)
    item.replaceChildren(avatar, copy)

    item.addEventListener("mouseenter", () => {
      animate(avatar, {
        scale: [1, 1.14, 1.06],
        rotate: [-6, 6, 0],
        duration: 380,
        ease: "outBack"
      })
      animate(item, {
        translateX: 4,
        duration: 200,
        ease: "outQuad"
      })
    })

    item.addEventListener("mouseleave", () => {
      animate(avatar, {
        scale: 1,
        rotate: 0,
        duration: 220,
        ease: "outQuad"
      })
      animate(item, {
        translateX: 0,
        duration: 200,
        ease: "outQuad"
      })
    })

    item.addEventListener("click", (event) => {
      event.preventDefault()
      event.stopPropagation()
      closeBilliMenu()
      window.open(buildSourceUrl(source, query), "_blank", "noopener,noreferrer")
    })
    return item
  })

  menu.replaceChildren(...items)
}

const openBilliMenu = (trigger: HTMLButtonElement) => {
  closeBilliMenu()
  if (getEnabledSources(enabledBySource).length === 0) return

  activeBilliTrigger = trigger
  const menu = document.createElement("div")
  menu.setAttribute(BILLI_MENU_ATTR, "true")
  menu.setAttribute("role", "menu")
  menu.className = "goodlib-billi-menu"

  populateBilliMenu(menu, enabledBySource)
  document.body.appendChild(menu)
  activeBilliMenu = menu

  trigger.setAttribute("aria-expanded", "true")
  trigger.classList.add("goodlib-billi-trigger--open")
  positionBilliMenu(trigger, menu)

  animate(menu, {
    opacity: [0, 1],
    translateY: [-8, 0],
    scale: [0.95, 1],
    duration: 240,
    ease: "outBack"
  })

  const rows = menu.querySelectorAll(".goodlib-billi-row")
  if (rows.length > 0) {
    animate(rows, {
      opacity: [0, 1],
      translateX: [-6, 0],
      delay: (_el, i) => i * 30,
      duration: 220,
      ease: "outQuad"
    })
  }

  document.addEventListener("click", onMenuOutsideClick, true)
  document.addEventListener("keydown", onMenuKeydown, true)
  window.addEventListener("scroll", onMenuViewportChange, true)
  window.addEventListener("resize", onMenuViewportChange)
}

const makeBilliTrigger = (): HTMLButtonElement => {
  const trigger = document.createElement("button")
  trigger.type = "button"
  trigger.setAttribute(BILLI_TRIGGER_ATTR, "true")
  trigger.setAttribute("aria-label", "Open GoodLIB sources")
  trigger.setAttribute("aria-haspopup", "menu")
  trigger.setAttribute("aria-expanded", "false")
  trigger.title = "GoodLIB"
  trigger.className = "goodlib-billi-trigger"

  const img = document.createElement("img")
  img.src = mascotCat.includes("://")
    ? mascotCat
    : chrome.runtime.getURL(mascotCat.replace(/^\//, ""))
  img.alt = ""
  img.className = "goodlib-billi-cat"
  img.draggable = false
  trigger.appendChild(img)

  trigger.addEventListener("mouseenter", () => {
    animate(img, {
      scale: 1.1,
      duration: 160,
      ease: "outCubic"
    })
  })

  trigger.addEventListener("mouseleave", () => {
    animate(img, {
      scale: 1,
      duration: 140,
      ease: "outCubic"
    })
  })

  trigger.addEventListener("click", (event) => {
    event.preventDefault()
    event.stopPropagation()

    animate(trigger, {
      scale: [0.9, 1],
      duration: 180,
      ease: "outCubic"
    })

    if (activeBilliMenu && activeBilliTrigger === trigger) {
      closeBilliMenu()
    } else {
      openBilliMenu(trigger)
    }
  })

  return trigger
}

const injectBilliTrigger = (
  wrap: HTMLElement,
  state: Record<SourceKey, boolean>
) => {
  wrap.classList.add("goodlib-chip-wrap--billi")
  wrap.classList.remove("goodlib-chip-wrap--barnes-noble")

  const existingTrigger = wrap.querySelector(`[${BILLI_TRIGGER_ATTR}]`)
  const trigger =
    existingTrigger instanceof HTMLButtonElement ? existingTrigger : makeBilliTrigger()

  if (trigger !== existingTrigger) {
    wrap.replaceChildren(trigger)
  } else {
    wrap.querySelectorAll(`[${CHIP_ATTR}]`).forEach((chip) => chip.remove())
  }

  activeBilliTrigger = trigger

  if (activeBilliMenu) {
    if (getEnabledSources(state).length === 0) {
      closeBilliMenu()
    } else {
      populateBilliMenu(activeBilliMenu, state)
      positionBilliMenu(trigger, activeBilliMenu)
    }
  }
}

const injectChips = (state: Record<SourceKey, boolean>) => {
  const title = getBookTitle()
  if (!title) return

  const bookTitle = getCleanBookTitle(title)
  if (!bookTitle) return

  const primaryAuthor = getPrimaryAuthor()
  const searchQuery = buildSearchQuery(bookTitle, primaryAuthor)
  currentBookTitle = bookTitle
  currentSearchQuery = searchQuery

  const existingWrap = title.querySelector(`[${CHIPS_WRAP_ATTR}]`)
  let wrap: HTMLElement
  if (existingWrap instanceof HTMLElement) {
    wrap = existingWrap
  } else {
    wrap = document.createElement("span")
    wrap.setAttribute(CHIPS_WRAP_ATTR, "true")
    wrap.className = "goodlib-chip-wrap"
    title.appendChild(wrap)
  }

  if (billiMode) {
    injectBilliTrigger(wrap, state)
    return
  }

  closeBilliMenu()
  wrap.classList.remove("goodlib-chip-wrap--billi")
  wrap.classList.toggle("goodlib-chip-wrap--barnes-noble", isBarnesNoblePage())
  const existingTrigger = wrap.querySelector(`[${BILLI_TRIGGER_ATTR}]`)
  if (existingTrigger) {
    existingTrigger.remove()
  }
  activeBilliTrigger = null

  const orderedChips: HTMLElement[] = []

  for (const source of SOURCE_ORDER) {
    if (!state[source]) continue
    const query = getSourceQuery(source, bookTitle, searchQuery)
    const existingChip = wrap.querySelector(`[${CHIP_ATTR}="${source}"]`)
    const chip = existingChip instanceof HTMLElement ? existingChip : makeChip(source, query)
    chip.setAttribute("data-search-query", query)
    orderedChips.push(chip)
  }

  const currentOrder = Array.from(wrap.children).filter(
    (node) => node instanceof HTMLElement && node.hasAttribute(CHIP_ATTR)
  )

  const needsReorder =
    currentOrder.length !== orderedChips.length ||
    currentOrder.some((node, index) => node !== orderedChips[index])

  if (needsReorder) {
    wrap.replaceChildren(...orderedChips)
  }
}

const enabledBySource: Record<SourceKey, boolean> = {
  zlib: true,
  welib: true,
  audiobookbay: true,
  oceanofpdf: true,
  gutenberg: true
}

const syncChipToState = () => {
  if (
    !enabledBySource.zlib &&
    !enabledBySource.welib &&
    !enabledBySource.audiobookbay &&
    !enabledBySource.gutenberg &&
    !enabledBySource.oceanofpdf
  ) {
    removeChip()
    return
  }

  injectChips(enabledBySource)
}

const initializeEnabledState = () => {
  chrome.storage.sync.get(
    [
      ZLIB_ENABLED_KEY,
      WELIB_ENABLED_KEY,
      AUDIOBOOKBAY_ENABLED_KEY,
      GUTENBERG_ENABLED_KEY,
      OCEANOFPDF_ENABLED_KEY,
      ZLIB_DOMAIN_KEY,
      WELIB_DOMAIN_KEY,
      AUDIOBOOKBAY_DOMAIN_KEY,
      WELIB_FILTERS_KEY,
      ZLIB_FILTERS_KEY,
      BILLI_MODE_KEY
    ],
    (result) => {
      const zlibStored = result[ZLIB_ENABLED_KEY]
      const welibStored = result[WELIB_ENABLED_KEY]
      const audiobookbayStored = result[AUDIOBOOKBAY_ENABLED_KEY]
      const gutenbergStored = result[GUTENBERG_ENABLED_KEY]
      const oceanofpdfStored = result[OCEANOFPDF_ENABLED_KEY]
      const domainStored = result[ZLIB_DOMAIN_KEY]
      const welibDomainStored = result[WELIB_DOMAIN_KEY]
      const audiobookbayDomainStored = result[AUDIOBOOKBAY_DOMAIN_KEY]
      const welibFiltersStored = result[WELIB_FILTERS_KEY]
      const zlibFiltersStored = result[ZLIB_FILTERS_KEY]
      const billiModeStored = result[BILLI_MODE_KEY]

      enabledBySource.zlib = typeof zlibStored === "boolean" ? zlibStored : true
      enabledBySource.welib = typeof welibStored === "boolean" ? welibStored : true
      enabledBySource.audiobookbay =
        typeof audiobookbayStored === "boolean" ? audiobookbayStored : true
      enabledBySource.oceanofpdf =
        typeof oceanofpdfStored === "boolean" ? oceanofpdfStored : true
      enabledBySource.gutenberg =
        typeof gutenbergStored === "boolean" ? gutenbergStored : true

      billiMode = typeof billiModeStored === "boolean" ? billiModeStored : DEFAULT_BILLI_MODE

      if (domainStored) {
        currentZlibDomain = domainStored
      }
      if (welibDomainStored) {
        currentWelibDomain = welibDomainStored
      }
      if (audiobookbayDomainStored) {
        currentAudiobookbayDomain = normalizeAudiobookbayDomain(audiobookbayDomainStored)
      }
      if (welibFiltersStored) {
        welibFilters = welibFiltersStored
      }
      if (zlibFiltersStored) {
        zlibFilters = zlibFiltersStored
      }

      syncChipToState()
    }
  )
}

initializeEnabledState()

let injectTimeout: ReturnType<typeof setTimeout> | null = null
let lastUrl = window.location.href

const isGoodlibNode = (node: Node): boolean => {
  if (!(node instanceof Element)) return false
  return (
    node.hasAttribute(BILLI_MENU_ATTR) ||
    node.hasAttribute(CHIPS_WRAP_ATTR) ||
    node.hasAttribute(BILLI_TRIGGER_ATTR) ||
    node.hasAttribute(CHIP_ATTR) ||
    Boolean(node.closest(`[${BILLI_MENU_ATTR}]`))
  )
}

const handleDomChange = (mutations?: MutationRecord[]) => {
  if (
    mutations &&
    mutations.length > 0 &&
    mutations.every((mutation) => {
      if (isGoodlibNode(mutation.target)) return true
      const changed = [...Array.from(mutation.addedNodes), ...Array.from(mutation.removedNodes)]
      return changed.length > 0 && changed.every(isGoodlibNode)
    })
  ) {
    return
  }

  if (
    !enabledBySource.zlib &&
    !enabledBySource.welib &&
    !enabledBySource.audiobookbay &&
    !enabledBySource.gutenberg &&
    !enabledBySource.oceanofpdf
  ) {
    return
  }

  if (injectTimeout) {
    // Let a pending B&N retry run even while page widgets keep updating.
    if (window.location.hostname === BARNES_NOBLE_HOST) return
    clearTimeout(injectTimeout)
  }

  injectTimeout = setTimeout(() => {
    injectTimeout = null
    if (lastUrl !== window.location.href) {
      lastUrl = window.location.href
      removeChip()
    }
    injectChips(enabledBySource)
  }, 120)
}

const observer = new MutationObserver(handleDomChange)

observer.observe(document.body, { childList: true, subtree: true })

setInterval(() => {
  if (lastUrl !== window.location.href) {
    handleDomChange()
  }
}, 500)

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "sync") return

  if (ZLIB_DOMAIN_KEY in changes) {
    currentZlibDomain = changes[ZLIB_DOMAIN_KEY].newValue || DEFAULT_DOMAIN
  }
  if (WELIB_DOMAIN_KEY in changes) {
    currentWelibDomain = changes[WELIB_DOMAIN_KEY].newValue || DEFAULT_WELIB_DOMAIN
  }
  if (AUDIOBOOKBAY_DOMAIN_KEY in changes) {
    currentAudiobookbayDomain =
      normalizeAudiobookbayDomain(
        changes[AUDIOBOOKBAY_DOMAIN_KEY].newValue || DEFAULT_AUDIOBOOKBAY_DOMAIN
      )
  }

  if (WELIB_FILTERS_KEY in changes) {
    welibFilters = changes[WELIB_FILTERS_KEY].newValue || {}
  }
  if (ZLIB_FILTERS_KEY in changes) {
    zlibFilters = changes[ZLIB_FILTERS_KEY].newValue || {}
  }

  if (BILLI_MODE_KEY in changes) {
    const billiModeNext = changes[BILLI_MODE_KEY].newValue
    billiMode = typeof billiModeNext === "boolean" ? billiModeNext : DEFAULT_BILLI_MODE
  }

  if (ZLIB_ENABLED_KEY in changes) {
    const zlibNext = changes[ZLIB_ENABLED_KEY].newValue
    enabledBySource.zlib = typeof zlibNext === "boolean" ? zlibNext : false
  }
  if (WELIB_ENABLED_KEY in changes) {
    const welibNext = changes[WELIB_ENABLED_KEY].newValue
    enabledBySource.welib = typeof welibNext === "boolean" ? welibNext : true
  }
  if (AUDIOBOOKBAY_ENABLED_KEY in changes) {
    const audiobookbayNext = changes[AUDIOBOOKBAY_ENABLED_KEY].newValue
    enabledBySource.audiobookbay =
      typeof audiobookbayNext === "boolean" ? audiobookbayNext : false
  }
  if (OCEANOFPDF_ENABLED_KEY in changes) {
    const oceanofpdfNext = changes[OCEANOFPDF_ENABLED_KEY].newValue
    enabledBySource.oceanofpdf =
      typeof oceanofpdfNext === "boolean" ? oceanofpdfNext : false
  }
  if (GUTENBERG_ENABLED_KEY in changes) {
    const gutenbergNext = changes[GUTENBERG_ENABLED_KEY].newValue
    enabledBySource.gutenberg =
      typeof gutenbergNext === "boolean" ? gutenbergNext : true
  }
  syncChipToState()
})
