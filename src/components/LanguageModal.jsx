import React from "react";
import { UI_LANGUAGES } from "../data/translations.js";
import { CheckCircleIcon, GlobeTranslateIcon } from "./Icons.jsx";

export default function LanguageModal({ open, currentLang, onSelect, onClose, t }) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="lang-modal-title" onClick={onClose}>
      <div className="lang-modal" onClick={(e) => e.stopPropagation()}>
        <div className="lang-modal-head">
          <div className="lang-modal-icon">
            <GlobeTranslateIcon />
          </div>
          <div>
            <h3 id="lang-modal-title">{t("chooseLanguageTitle")}</h3>
            <p>{t("chooseLanguageSub")}</p>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label={t("close")}>
            ✕
          </button>
        </div>

        <div className="lang-grid">
          {UI_LANGUAGES.map((lang) => {
            const active = lang.code === currentLang;
            return (
              <button
                key={lang.code}
                type="button"
                className={`lang-option-card ${active ? "is-active" : ""}`}
                onClick={() => {
                  onSelect(lang.code);
                  onClose();
                }}
              >
                <div className="lang-option-top">
                  <span className="lang-native">{lang.native}</span>
                  {active ? (
                    <span className="lang-check"><CheckCircleIcon size={18} /></span>
                  ) : (
                    <span className="lang-badge-short">{lang.short}</span>
                  )}
                </div>
                <span className="lang-english">{lang.label}</span>
                <span className="lang-greeting">“{lang.greeting}”</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
