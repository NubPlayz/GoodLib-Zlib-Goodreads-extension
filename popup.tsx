import { animate } from "animejs"
import { useEffect, useState, type ChangeEvent } from "react"

import "./popup.css"
import kofiLogo from "./assets/ko-fi.png"
import mascotCat from "./mascot cat.png"
import {
  AUDIOBOOKBAY_DOMAIN_KEY,
  DEFAULT_AUDIOBOOKBAY_DOMAIN,
  DEFAULT_WELIB_DOMAIN,
  DEFAULT_ZLIB_DOMAIN,
  WELIB_DOMAIN_KEY,
  ZLIB_DOMAIN_KEY
} from "./search-filters"

const ZLIB_ENABLED_KEY = "zlibEnabled"
const WELIB_ENABLED_KEY = "welibEnabled"
const AUDIOBOOKBAY_ENABLED_KEY = "audiobookbayEnabled"
const GUTENBERG_ENABLED_KEY = "gutenbergEnabled"
const OCEANOFPDF_ENABLED_KEY = "oceanofpdfEnabled"
const DEFAULT_DOMAIN = DEFAULT_ZLIB_DOMAIN

type SourceKey = "zlib" | "welib" | "audiobookbay" | "gutenberg" | "oceanofpdf"

type SourceConfig = {
  avatarClassName?: string
  avatarText: string
  label: string
  rowClassName: string
  storageKey: string
  subtitle: string
  tagClassName: string
  trackClassName: string
}

type SourceState = Record<SourceKey, boolean>
type SubtitleState = Record<SourceKey, string>

const formatDomainSubtitle = (value: string) =>
  value.replace(/^https?:\/\//, "").replace(/\/+$/, "")

const sourceConfig: Record<SourceKey, SourceConfig> = {
  zlib: {
    avatarText: "Z",
    label: "Z-Lib",
    rowClassName: "anime-row-zlib",
    storageKey: ZLIB_ENABLED_KEY,
    subtitle: DEFAULT_ZLIB_DOMAIN,
    tagClassName: "anime-tag-zlib",
    trackClassName: "zlib-switch"
  },
  welib: {
    avatarClassName: "popup-avatar--welib",
    avatarText: "W",
    label: "WeLib",
    rowClassName: "anime-row-welib",
    storageKey: WELIB_ENABLED_KEY,
    subtitle: DEFAULT_WELIB_DOMAIN,
    tagClassName: "anime-tag-welib",
    trackClassName: "welib-switch"
  },
  audiobookbay: {
    avatarClassName: "popup-avatar--audiobookbay",
    avatarText: "AB",
    label: "AudiobookBay",
    rowClassName: "anime-row-audiobookbay",
    storageKey: AUDIOBOOKBAY_ENABLED_KEY,
    subtitle: formatDomainSubtitle(DEFAULT_AUDIOBOOKBAY_DOMAIN),
    tagClassName: "anime-tag-audiobookbay",
    trackClassName: "audiobookbay-switch"
  },
  gutenberg: {
    avatarClassName: "popup-avatar--gutenberg",
    avatarText: "PG",
    label: "Project Gutenberg",
    rowClassName: "anime-row-gutenberg",
    storageKey: GUTENBERG_ENABLED_KEY,
    subtitle: "gutenberg.org",
    tagClassName: "anime-tag-gutenberg",
    trackClassName: "gutenberg-switch"
  },
  oceanofpdf: {
    avatarClassName: "popup-avatar--oceanofpdf",
    avatarText: "OP",
    label: "Ocean of PDF",
    rowClassName: "anime-row-oceanofpdf",
    storageKey: OCEANOFPDF_ENABLED_KEY,
    subtitle: "oceanofpdf.com",
    tagClassName: "anime-tag-oceanofpdf",
    trackClassName: "oceanofpdf-switch"
  }
}

const sourceKeys: SourceKey[] = ["zlib", "welib", "audiobookbay", "oceanofpdf", "gutenberg"]

const defaultSourceState: SourceState = {
  zlib: true,
  welib: true,
  audiobookbay: true,
  gutenberg: true,
  oceanofpdf: true
}

const defaultSubtitles: SubtitleState = {
  zlib: DEFAULT_DOMAIN,
  welib: DEFAULT_WELIB_DOMAIN,
  audiobookbay: formatDomainSubtitle(DEFAULT_AUDIOBOOKBAY_DOMAIN),
  gutenberg: sourceConfig.gutenberg.subtitle,
  oceanofpdf: sourceConfig.oceanofpdf.subtitle
}

const runToggleAnimation = (source: SourceKey, isEnabled: boolean) => {
  animate(`.anime-row-${source}`, {
    scale: [1, 0.96, 1],
    duration: 400,
    easing: "easeOutBack"
  })

  animate(`.anime-tag-${source}`, {
    rotate: isEnabled ? "1turn" : "-1turn",
    scale: isEnabled ? [1, 1.4, 1] : [1, 0.8, 1],
    duration: 800,
    easing: "easeOutElastic(1, .5)"
  })
}

const isBoolean = (value: unknown): value is boolean => typeof value === "boolean"
const isString = (value: unknown): value is string => typeof value === "string"

const getSourceStateFromStorage = (result: Record<string, unknown>): SourceState => ({
  zlib: isBoolean(result[ZLIB_ENABLED_KEY]) ? result[ZLIB_ENABLED_KEY] : defaultSourceState.zlib,
  welib: isBoolean(result[WELIB_ENABLED_KEY]) ? result[WELIB_ENABLED_KEY] : defaultSourceState.welib,
  audiobookbay: isBoolean(result[AUDIOBOOKBAY_ENABLED_KEY])
    ? result[AUDIOBOOKBAY_ENABLED_KEY]
    : defaultSourceState.audiobookbay,
  gutenberg: isBoolean(result[GUTENBERG_ENABLED_KEY])
    ? result[GUTENBERG_ENABLED_KEY]
    : defaultSourceState.gutenberg,
  oceanofpdf: isBoolean(result[OCEANOFPDF_ENABLED_KEY])
    ? result[OCEANOFPDF_ENABLED_KEY]
    : defaultSourceState.oceanofpdf
})

const getSubtitlesFromStorage = (result: Record<string, unknown>): SubtitleState => ({
  zlib: isString(result[ZLIB_DOMAIN_KEY]) ? result[ZLIB_DOMAIN_KEY] : DEFAULT_DOMAIN,
  welib: isString(result[WELIB_DOMAIN_KEY]) ? result[WELIB_DOMAIN_KEY] : DEFAULT_WELIB_DOMAIN,
  audiobookbay: formatDomainSubtitle(
    isString(result[AUDIOBOOKBAY_DOMAIN_KEY])
      ? result[AUDIOBOOKBAY_DOMAIN_KEY]
      : DEFAULT_AUDIOBOOKBAY_DOMAIN
  ),
  gutenberg: sourceConfig.gutenberg.subtitle,
  oceanofpdf: sourceConfig.oceanofpdf.subtitle
})

function Popup() {
  const [sourceState, setSourceState] = useState<SourceState>(() => ({ ...defaultSourceState }))
  const [subtitles, setSubtitles] = useState<SubtitleState>(() => ({ ...defaultSubtitles }))

  useEffect(() => {
    debugger;
    
    chrome.storage.sync.get(
      [
        ZLIB_ENABLED_KEY,
        WELIB_ENABLED_KEY,
        AUDIOBOOKBAY_ENABLED_KEY,
        GUTENBERG_ENABLED_KEY,
        OCEANOFPDF_ENABLED_KEY,
        ZLIB_DOMAIN_KEY,
        WELIB_DOMAIN_KEY,
        AUDIOBOOKBAY_DOMAIN_KEY
      ],
      (result) => {
        setSourceState(getSourceStateFromStorage(result))
        setSubtitles(getSubtitlesFromStorage(result))
      }
    )

    const handleStorageChange = (
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: string
    ) => {
      if (areaName !== "sync") {
        return
      }

      setSourceState((currentState) => {
        let didChange = false
        const nextState = { ...currentState }

        for (const source of sourceKeys) {
          const change = changes[sourceConfig[source].storageKey]
          if (!change) {
            continue
          }

          nextState[source] = isBoolean(change.newValue)
            ? change.newValue
            : defaultSourceState[source]
          didChange = true
        }

        return didChange ? nextState : currentState
      })

      setSubtitles((currentSubtitles) => {
        let didChange = false
        const nextSubtitles = { ...currentSubtitles }

        if (ZLIB_DOMAIN_KEY in changes) {
          nextSubtitles.zlib = isString(changes[ZLIB_DOMAIN_KEY].newValue)
            ? changes[ZLIB_DOMAIN_KEY].newValue
            : DEFAULT_DOMAIN
          didChange = true
        }

        if (WELIB_DOMAIN_KEY in changes) {
          nextSubtitles.welib = isString(changes[WELIB_DOMAIN_KEY].newValue)
            ? changes[WELIB_DOMAIN_KEY].newValue
            : DEFAULT_WELIB_DOMAIN
          didChange = true
        }

        if (AUDIOBOOKBAY_DOMAIN_KEY in changes) {
          nextSubtitles.audiobookbay = formatDomainSubtitle(
            isString(changes[AUDIOBOOKBAY_DOMAIN_KEY].newValue)
              ? changes[AUDIOBOOKBAY_DOMAIN_KEY].newValue
              : DEFAULT_AUDIOBOOKBAY_DOMAIN
          )
          didChange = true
        }

        return didChange ? nextSubtitles : currentSubtitles
      })
    }

    chrome.storage.onChanged.addListener(handleStorageChange)

    return () => {
      chrome.storage.onChanged.removeListener(handleStorageChange)
    }
  }, [])

  const handleToggle =
    (source: SourceKey) =>
      (event: ChangeEvent<HTMLInputElement>) => {
        const nextValue = event.currentTarget.checked

        setSourceState((currentState) => ({
          ...currentState,
          [source]: nextValue
        }))

        chrome.storage.sync.set({ [sourceConfig[source].storageKey]: nextValue })
        runToggleAnimation(source, nextValue)
      }

  const handleOpenSettings = () => {
    chrome.runtime.openOptionsPage()
    window.close()
  }

  return (
    <div className="popup">
      <div className="popup-header">
        <h2 className="popup-title">
          <span className="popup-title-base">Good</span>
          <span className="popup-title-l">L</span>
          <span className="popup-title-i">I</span>
          <span className="popup-title-b">B</span>
        </h2>

        <div className="popup-mascot" aria-label="Goodlib mascot cat" title="Mascot">
          <img className="popup-mascot-image" src={mascotCat} alt="Mascot cat" />
        </div>
      </div>

      <div className="popup-card">
        {sourceKeys.map((source) => {
          const config = sourceConfig[source]
          const avatarClassName = [
            "popup-avatar",
            config.avatarClassName,
            config.tagClassName
          ]
            .filter(Boolean)
            .join(" ")

          return (
            <div
              key={source}
              className={`popup-row ${config.rowClassName}${sourceState[source] ? "" : " popup-row--off"}`}>
              <div className={avatarClassName}>{config.avatarText}</div>

              <div className="popup-copy">
                <div className="popup-name">{config.label}</div>
                <div className="popup-subtitle">{subtitles[source]}</div>
              </div>

              <label className="popup-toggle">
                <input
                  type="checkbox"
                  checked={sourceState[source]}
                  onChange={handleToggle(source)}
                />
                <span className={`popup-toggle-track ${config.trackClassName}`} />
              </label>
            </div>
          )
        })}
      </div>

      <div className="popup-footer">
        <div className="popup-subtitle popup-footer-help">Link not working? Check settings!</div>

        <a
          className="popup-action-btn"
          href="https://github.com/NubPlayz/GoodLib-Zlib-Goodreads-extension"
          target="_blank"
          rel="noopener noreferrer">
          <span className="popup-action-star" aria-hidden="true">
            *
          </span>
          <span>GitHub</span>
        </a>

        <a
          className="popup-action-btn"
          href="https://goodlib.vercel.app"
          target="_blank"
          rel="noopener noreferrer">
          <span>Site</span>
        </a>

        <button className="popup-action-btn popup-settings-btn" onClick={handleOpenSettings}>
          <span className="popup-action-star" aria-hidden="true">
            ⚙
          </span>
          <span>Settings</span>
        </button>

        <a
          className="popup-action-btn popup-kofi-btn"
          href="https://ko-fi.com/nubplayz"
          target="_blank"
          rel="noopener noreferrer">
          <img
            className="popup-kofi-icon"
            src={kofiLogo}
            alt=""
            aria-hidden="true"
          />
          <span>Support me</span>
        </a>
      </div>
    </div>
  )
}

export default Popup
