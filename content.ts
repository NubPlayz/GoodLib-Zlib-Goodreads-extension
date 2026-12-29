import "./content.css"
import {
  AUDIOBOOKBAY_DOMAIN_KEY,
  DEFAULT_AUDIOBOOKBAY_DOMAIN,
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
  const chips = document.querySelectorAll(`[${CHIP_ATTR}]`)
  chips.forEach((chip) => chip.remove())

  const wrap = document.querySelector(`[${CHIPS_WRAP_ATTR}]`)
  if (wrap && wrap.childElementCount === 0) {
    wrap.remove()
  }
}

type SourceKey = "zlib" | "welib" | "audiobookbay" | "gutenberg" | "oceanofpdf"

const sourceMeta: Record<SourceKey, { label: string; glyph: string }> = {
  zlib: { label: "Z-Lib", glyph: "z" },
  welib: { label: "WeLib", glyph: "W" },
  audiobookbay: { label: "AudiobookBay", glyph: "AB" },
  gutenberg: { label: "Gutenberg", glyph: "PG" },
  oceanofpdf: { label: "OceanofPDF", glyph: "OP" }
}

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

const injectChips = (enabledBySource: Record<SourceKey, boolean>) => {
  const title = getBookTitle()
  if (!title) return

  const bookTitle = getCleanBookTitle(title)
  if (!bookTitle) return

  const primaryAuthor = getPrimaryAuthor()
  const searchQuery = buildSearchQuery(bookTitle, primaryAuthor)

  let wrap = title.querySelector(`[${CHIPS_WRAP_ATTR}]`)
  if (!(wrap instanceof HTMLElement)) {
    wrap = document.createElement("span")
    wrap.setAttribute(CHIPS_WRAP_ATTR, "true")
    wrap.className = "goodlib-chip-wrap"
    if (isBarnesNoblePage()) {
      wrap.classList.add("goodlib-chip-wrap--barnes-noble")
    }
    title.appendChild(wrap)
  }

  const orderedChips: HTMLElement[] = []

  let zlibChip = wrap.querySelector(`[${CHIP_ATTR}="zlib"]`)
  if (!(zlibChip instanceof HTMLElement) && enabledBySource.zlib) {
    zlibChip = makeChip("zlib", searchQuery)
  }
  if (zlibChip instanceof HTMLElement && enabledBySource.zlib) {
    zlibChip.setAttribute("data-search-query", searchQuery)
    orderedChips.push(zlibChip)
  }

  let welibChip = wrap.querySelector(`[${CHIP_ATTR}="welib"]`)
  if (!(welibChip instanceof HTMLElement) && enabledBySource.welib) {
    welibChip = makeChip("welib", searchQuery)
  }
  if (welibChip instanceof HTMLElement && enabledBySource.welib) {
    welibChip.setAttribute("data-search-query", searchQuery)
    orderedChips.push(welibChip)
  }

  let audiobookbayChip = wrap.querySelector(`[${CHIP_ATTR}="audiobookbay"]`)
  if (!(audiobookbayChip instanceof HTMLElement) && enabledBySource.audiobookbay) {
    audiobookbayChip = makeChip("audiobookbay", bookTitle)
  }
  if (audiobookbayChip instanceof HTMLElement && enabledBySource.audiobookbay) {
    audiobookbayChip.setAttribute("data-search-query", bookTitle)
    orderedChips.push(audiobookbayChip)
  }

  let oceanofpdfChip = wrap.querySelector(`[${CHIP_ATTR}="oceanofpdf"]`)
  if (!(oceanofpdfChip instanceof HTMLElement) && enabledBySource.oceanofpdf) {
    oceanofpdfChip = makeChip("oceanofpdf", searchQuery)
  }
  if (oceanofpdfChip instanceof HTMLElement && enabledBySource.oceanofpdf) {
    oceanofpdfChip.setAttribute("data-search-query", searchQuery)
    orderedChips.push(oceanofpdfChip)
  }

  let gutenbergChip = wrap.querySelector(`[${CHIP_ATTR}="gutenberg"]`)
  if (!(gutenbergChip instanceof HTMLElement) && enabledBySource.gutenberg) {
    gutenbergChip = makeChip("gutenberg", searchQuery)
  }
  if (gutenbergChip instanceof HTMLElement && enabledBySource.gutenberg) {
    gutenbergChip.setAttribute("data-search-query", searchQuery)
    orderedChips.push(gutenbergChip)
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
      ZLIB_FILTERS_KEY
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

      enabledBySource.zlib = typeof zlibStored === "boolean" ? zlibStored : true
      enabledBySource.welib = typeof welibStored === "boolean" ? welibStored : true
      enabledBySource.audiobookbay =
        typeof audiobookbayStored === "boolean" ? audiobookbayStored : true
      enabledBySource.oceanofpdf =
        typeof oceanofpdfStored === "boolean" ? oceanofpdfStored : true
      enabledBySource.gutenberg =
        typeof gutenbergStored === "boolean" ? gutenbergStored : true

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

const handleDomChange = () => {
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
