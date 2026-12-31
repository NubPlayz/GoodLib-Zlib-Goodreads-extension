import { useEffect, useState } from "react"
import { MultiSelectDropdown } from "./MultiSelectDropdown"
import kofiLogo from "./assets/ko-fi.png"
import billiGif from "./billli.gif"
import "./options.css"
import {
  AUDIOBOOKBAY_DOMAIN_KEY,
  BILLI_MODE_KEY,
  DEFAULT_AUDIOBOOKBAY_DOMAIN,
  DEFAULT_BILLI_MODE,
  DEFAULT_WELIB_DOMAIN,
  DEFAULT_ZLIB_DOMAIN,
  WELIB_DOMAIN_KEY,
  WELIB_FILTERS_KEY,
  WELIB_FORMATS,
  WELIB_LANGUAGE_OPTIONS,
  WELIB_SORT_OPTIONS,
  ZLIB_DOMAIN_KEY,
  ZLIB_FILTERS_KEY,
  ZLIB_FORMATS,
  ZLIB_LANGUAGE_OPTIONS,
  ZLIB_SORT_OPTIONS,
  type WelibPreferences,
  type ZlibPreferences
} from "./search-filters"

const domains = [
  "z-lib.sk",
  "z-library.im",
  "z-library.sk",
  "z-lib.fm",
  "1lib.sk",
  "z-lib.gd",
  "z-lib.gl",
  "z-lib.by",
  "z-library.website",
  "zlib.bz",
  "z-library.qa",
  "z-library.ec"
]

const welibDomains = [
  "welib.gl",
  "welib.org",
  "welib.st"
]

const audiobookbayDomains = [
  "https://audiobookbay.lu"
]

const formatDomainLabel = (domain: string) => domain.replace(/^https?:\/\//, "")

const welibFormatOptions = WELIB_FORMATS.map((ext) => ({
  value: ext,
  label: ext
}))

const zlibFormatOptions = ZLIB_FORMATS.map((ext) => ({
  value: ext,
  label: ext
}))

function OptionsIndex() {
  const [selectedDomain, setSelectedDomain] = useState(DEFAULT_ZLIB_DOMAIN)
  const [selectedWelibDomain, setSelectedWelibDomain] = useState(DEFAULT_WELIB_DOMAIN)
  const [selectedAudiobookbayDomain, setSelectedAudiobookbayDomain] = useState(
    DEFAULT_AUDIOBOOKBAY_DOMAIN
  )

  const [welibFilters, setWelibFilters] = useState<WelibPreferences>({
    sort: undefined,
    formats: [],
    languages: []
  })

  const [zlibFilters, setZlibFilters] = useState<ZlibPreferences>({
    order: undefined,
    formats: [],
    languages: []
  })

  const [catMode, setCatMode] = useState(DEFAULT_BILLI_MODE)

  const [isWelibAdvancedOpen, setIsWelibAdvancedOpen] = useState(false)
  const [isZlibAdvancedOpen, setIsZlibAdvancedOpen] = useState(false)

  useEffect(() => {
    chrome.storage.sync.get(
      [
        ZLIB_DOMAIN_KEY,
        WELIB_DOMAIN_KEY,
        AUDIOBOOKBAY_DOMAIN_KEY,
        WELIB_FILTERS_KEY,
        ZLIB_FILTERS_KEY,
        BILLI_MODE_KEY
      ],
      (res) => {
        if (res[ZLIB_DOMAIN_KEY]) setSelectedDomain(res[ZLIB_DOMAIN_KEY])
        if (res[WELIB_DOMAIN_KEY]) setSelectedWelibDomain(res[WELIB_DOMAIN_KEY])
        if (res[AUDIOBOOKBAY_DOMAIN_KEY]) {
          setSelectedAudiobookbayDomain(res[AUDIOBOOKBAY_DOMAIN_KEY])
        }
        if (typeof res[BILLI_MODE_KEY] === "boolean") {
          setCatMode(res[BILLI_MODE_KEY])
        }
        if (res[WELIB_FILTERS_KEY]) {
          setWelibFilters({
            sort: res[WELIB_FILTERS_KEY].sort,
            formats: Array.isArray(res[WELIB_FILTERS_KEY].formats)
              ? res[WELIB_FILTERS_KEY].formats
              : [],
            languages: Array.isArray(res[WELIB_FILTERS_KEY].languages)
              ? res[WELIB_FILTERS_KEY].languages
              : []
          })
        }
        if (res[ZLIB_FILTERS_KEY]) {
          setZlibFilters({
            order: res[ZLIB_FILTERS_KEY].order,
            formats: Array.isArray(res[ZLIB_FILTERS_KEY].formats)
              ? res[ZLIB_FILTERS_KEY].formats
              : [],
            languages: Array.isArray(res[ZLIB_FILTERS_KEY].languages)
              ? res[ZLIB_FILTERS_KEY].languages
              : []
          })
        }
      }
    )
  }, [])

  const handleCatModeChange = (enabled: boolean) => {
    setCatMode(enabled)
    chrome.storage.sync.set({ [BILLI_MODE_KEY]: enabled })
  }

  const handleDomainChange = (domain: string) => {
    setSelectedDomain(domain)
    chrome.storage.sync.set({ [ZLIB_DOMAIN_KEY]: domain })
  }

  const handleWelibDomainChange = (domain: string) => {
    setSelectedWelibDomain(domain)
    chrome.storage.sync.set({ [WELIB_DOMAIN_KEY]: domain })
  }

  const handleAudiobookbayDomainChange = (domain: string) => {
    setSelectedAudiobookbayDomain(domain)
    chrome.storage.sync.set({ [AUDIOBOOKBAY_DOMAIN_KEY]: domain })
  }

  const updateWelibFilters = (updates: Partial<WelibPreferences>) => {
    const next = { ...welibFilters, ...updates }
    setWelibFilters(next)
    chrome.storage.sync.set({ [WELIB_FILTERS_KEY]: next })
  }

  const updateZlibFilters = (updates: Partial<ZlibPreferences>) => {
    const next = { ...zlibFilters, ...updates }
    setZlibFilters(next)
    chrome.storage.sync.set({ [ZLIB_FILTERS_KEY]: next })
  }

  const handleResetWelibFilters = () => {
    const defaultFilters: WelibPreferences = {
      sort: undefined,
      formats: [],
      languages: []
    }
    setWelibFilters(defaultFilters)
    chrome.storage.sync.set({ [WELIB_FILTERS_KEY]: defaultFilters })
  }

  const handleResetZlibFilters = () => {
    const defaultFilters: ZlibPreferences = {
      order: undefined,
      formats: [],
      languages: []
    }
    setZlibFilters(defaultFilters)
    chrome.storage.sync.set({ [ZLIB_FILTERS_KEY]: defaultFilters })
  }

  return (
    <div className="options-container">
      <div className="options-card">
        <div className="header-small">Goodlib Preferences</div>
        <h1 className="title-main">GoodLIB</h1>
        <p className="last-updated">Customize source domains and search filters.</p>
        <section className="settings-section">
          <div className="section-header">
            <h2>
              WeLib Settings{" "}
              <span className="welib-rip">(RIP Anna&apos;s Archive)</span>
            </h2>
          </div>
          <p className="description">
            Configure mirror domain and custom search filters for WeLib.
          </p>

          <div className="form-group">
            <label className="form-label" htmlFor="welib-domain-select">Mirror Domain</label>
            <select
              id="welib-domain-select"
              value={selectedWelibDomain}
              onChange={(e) => handleWelibDomainChange(e.target.value)}
            >
              {!welibDomains.includes(selectedWelibDomain) && (
                <option value={selectedWelibDomain}>{selectedWelibDomain}</option>
              )}
              {welibDomains.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className={`advanced-filters-box ${isWelibAdvancedOpen ? "advanced-filters-box--open" : ""}`}>
            <div className="advanced-filters-header">
              <button
                type="button"
                className="advanced-filters-toggle"
                onClick={() => setIsWelibAdvancedOpen((prev) => !prev)}
                aria-expanded={isWelibAdvancedOpen}
              >
                <span className={`advanced-filters-chevron ${isWelibAdvancedOpen ? "advanced-filters-chevron--open" : ""}`}>
                  ▶
                </span>
                <span className="advanced-filters-title">Advanced Search Filters</span>
              </button>

              {isWelibAdvancedOpen && (
                <button
                  type="button"
                  className="reset-section-btn"
                  onClick={handleResetWelibFilters}
                  title="Reset WeLib filters to default"
                >
                  Revert to Default
                </button>
              )}
            </div>

            {isWelibAdvancedOpen && (
              <div className="advanced-filters-content">
                <div className="form-group">
                  <label className="form-label" htmlFor="welib-sort-select">Sort By</label>
                  <select
                    id="welib-sort-select"
                    value={welibFilters.sort ?? ""}
                    onChange={(e) => updateWelibFilters({ sort: e.target.value })}
                  >
                    {WELIB_SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <MultiSelectDropdown
                  label="File Formats"
                  options={welibFormatOptions}
                  selected={welibFilters.formats || []}
                  onChange={(formats) => updateWelibFilters({ formats })}
                  placeholder="All Formats"
                  searchPlaceholder="Search formats (e.g. epub, pdf)..."
                />

                <MultiSelectDropdown
                  label="Languages"
                  options={WELIB_LANGUAGE_OPTIONS}
                  selected={welibFilters.languages || []}
                  onChange={(languages) => updateWelibFilters({ languages })}
                  placeholder="All Languages"
                  searchPlaceholder="Search languages (e.g. English, French, zh)..."
                />
              </div>
            )}
          </div>
        </section>

        <section className="settings-section">
          <div className="section-header">
            <h2>Z-Library Settings</h2>
          </div>
          <p className="description">
            Configure mirror domain and custom search filters for Z-Library.
          </p>

          <div className="form-group">
            <label className="form-label" htmlFor="zlib-domain-select">Mirror Domain</label>
            <select
              id="zlib-domain-select"
              value={selectedDomain}
              onChange={(e) => handleDomainChange(e.target.value)}
            >
              {!domains.includes(selectedDomain) && (
                <option value={selectedDomain}>{selectedDomain}</option>
              )}
              {domains.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className={`advanced-filters-box ${isZlibAdvancedOpen ? "advanced-filters-box--open" : ""}`}>
            <div className="advanced-filters-header">
              <button
                type="button"
                className="advanced-filters-toggle"
                onClick={() => setIsZlibAdvancedOpen((prev) => !prev)}
                aria-expanded={isZlibAdvancedOpen}
              >
                <span className={`advanced-filters-chevron ${isZlibAdvancedOpen ? "advanced-filters-chevron--open" : ""}`}>
                  ▶
                </span>
                <span className="advanced-filters-title">Advanced Search Filters</span>
              </button>

              {isZlibAdvancedOpen && (
                <button
                  type="button"
                  className="reset-section-btn"
                  onClick={handleResetZlibFilters}
                  title="Reset Z-Library filters to default"
                >
                  Revert to Default
                </button>
              )}
            </div>

            {isZlibAdvancedOpen && (
              <div className="advanced-filters-content">
                <div className="form-group">
                  <label className="form-label" htmlFor="zlib-sort-select">Sort By</label>
                  <select
                    id="zlib-sort-select"
                    value={zlibFilters.order ?? "bestmatch"}
                    onChange={(e) => updateZlibFilters({ order: e.target.value })}
                  >
                    {ZLIB_SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <MultiSelectDropdown
                  label="File Formats"
                  options={zlibFormatOptions}
                  selected={zlibFilters.formats || []}
                  onChange={(formats) => updateZlibFilters({ formats })}
                  placeholder="All Formats"
                  searchPlaceholder="Search formats (e.g. EPUB, PDF)..."
                />

                <MultiSelectDropdown
                  label="Languages"
                  options={ZLIB_LANGUAGE_OPTIONS}
                  selected={zlibFilters.languages || []}
                  onChange={(languages) => updateZlibFilters({ languages })}
                  placeholder="All Languages"
                  searchPlaceholder="Search languages (e.g. English, Traditional Chinese)..."
                />
              </div>
            )}
          </div>
        </section>

        <section className="settings-section">
          <div className="section-header">
            <h2>AudiobookBay Mirror</h2>
          </div>
          <p className="description">Select the domain used to search for books on AudiobookBay.</p>
          <div className="form-group">
            <select
              id="audiobookbay-domain-select"
              value={selectedAudiobookbayDomain}
              onChange={(e) => handleAudiobookbayDomainChange(e.target.value)}
            >
              {!audiobookbayDomains.includes(selectedAudiobookbayDomain) && (
                <option value={selectedAudiobookbayDomain}>
                  {formatDomainLabel(selectedAudiobookbayDomain)}
                </option>
              )}
              {audiobookbayDomains.map((domain) => (
                <option key={domain} value={domain}>
                  {formatDomainLabel(domain)}
                </option>
              ))}
            </select>
          </div>
        </section>

        <section className="settings-section">
          <div className="section-header">
            <h2>Alternative Display: Cat Badge</h2>
            <label className="options-switch" htmlFor="cat-mode-toggle">
              <input
                id="cat-mode-toggle"
                type="checkbox"
                checked={catMode}
                onChange={(e) => handleCatModeChange(e.target.checked)}
              />
              <span className="options-switch-track" aria-hidden="true" />
            </label>
          </div>
          <p className="description">Keep all your sources together</p>
          <div className="cat-mode-preview">
            <img
              className="cat-mode-preview-gif"
              src={billiGif}
              alt="Cat Badge preview"
            />
          </div>
        </section>

        <section className="settings-section">
          <div className="section-header">
            <h2>Support the Project</h2>
          </div>
          <p className="description">
            If GoodLIB or any of my other free and open-source projects have
            been helpful to you, consider supporting my work on Ko-fi.
          </p>
          <a
            className="kofi-link-btn"
            href="https://ko-fi.com/nubplayz"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              className="kofi-icon"
              src={kofiLogo}
              alt=""
              aria-hidden="true"
            />
            <span>Support me on Ko-fi</span>
          </a>
        </section>

        <footer className="footer">
          <p>
            Made with ❤️ by <a href="https://github.com/NubPlayz">NubPlayz</a>
          </p>
          <p className="footer-feedback">
            Facing an issue, want to suggest something, or found a broken mirror link?{" "}
            <a
              href="https://forms.gle/2Khb8czfxLUgE1F78"
              target="_blank"
              rel="noopener noreferrer"
            >
              Use this google form to report
            </a>
          </p>
        </footer>
      </div>
    </div>
  )
}

export default OptionsIndex
