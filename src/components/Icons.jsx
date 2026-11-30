import React from "react";

export function BrandLogoIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 2.5C7.86 2.5 4.5 5.86 4.5 10c0 5.24 6.13 10.67 7.05 11.45a.7.7 0 0 0 .9 0C13.37 20.67 19.5 15.24 19.5 10c0-4.14-3.36-7.5-7.5-7.5Z"
        fill="currentColor"
      />
      <path
        d="M8.7 10.2h6.6M12.6 7.4l2.8 2.8-2.8 2.8"
        stroke="#fff"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function GlobeTranslateIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth="1.9" />
      <path
        d="M3.4 9.5h17.2M3.4 14.5h17.2M12 2.8c2.6 2.7 4 5.9 4 9.2s-1.4 6.5-4 9.2c-2.6-2.7-4-5.9-4-9.2s1.4-6.5 4-9.2Z"
        stroke="currentColor"
        strokeWidth="1.7"
      />
    </svg>
  );
}

export function MicIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="9" y="2.5" width="6" height="11.5" rx="3" stroke="currentColor" strokeWidth="2" />
      <path
        d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function VolumePlayIcon({ active = false }) {
  return active ? (
    <span className="eq-bars" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  ) : (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 9.5v5h4l5 4V5.5l-5 4H4ZM16.8 8.4a5 5 0 0 1 0 7.2M19.4 6a8.5 8.5 0 0 1 0 12"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ScooterIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="8.5" cy="23.5" r="3.5" fill="#1C1C1C" stroke="#fff" strokeWidth="1.5" />
      <circle cx="24" cy="23.5" r="3.5" fill="#1C1C1C" stroke="#fff" strokeWidth="1.5" />
      <path
        d="M6 21h4l3-6h6l3 6h4M18 15l-1.5-5.5H20M9 12h6v5H9z"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="7" y="10" width="7" height="5.5" rx="1.4" fill="#FFCB45" />
    </svg>
  );
}

export function SwapIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M7 7h11m0 0-3.5-3.5M18 7l-3.5 3.5M17 17H6m0 0 3.5-3.5M6 17l3.5 3.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M21 3 10 14M21 3l-6.5 18-4-7.5L3 9.5 21 3Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function InstructionIcon({ type }) {
  if (type === "door") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M3 21h18" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        <circle cx="13.5" cy="12" r="1.2" fill="currentColor" />
      </svg>
    );
  }
  if (type === "guard") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3 4.5 6v5.8c0 4.6 3.2 8.7 7.5 9.7 4.3-1 7.5-5.1 7.5-9.7V6L12 3Z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
        <path d="M9.2 12.2 11 14l3.8-4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (type === "call") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M5.5 4h3l1.6 4-2 1.6a13 13 0 0 0 6.3 6.3l1.6-2 4 1.6v3a1.5 1.5 0 0 1-1.6 1.5A15.5 15.5 0 0 1 4 5.6 1.5 1.5 0 0 1 5.5 4Z"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M8 11V6.5a1.5 1.5 0 0 1 3 0V11m0-3.5a1.5 1.5 0 0 1 3 0V11m0-2a1.5 1.5 0 0 1 3 0v5.5a5.5 5.5 0 0 1-11 0V11a1.5 1.5 0 0 1 2 0Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function OrderTypeArt({ type = "parcel" }) {
  if (type === "food") {
    return (
      <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#FFF3E8" />
        <path d="M10 24h28c0 7.7-6.3 14-14 14s-14-6.3-14-14Z" fill="#E23744" />
        <path d="M12 24c0-4.8 5.4-8.5 12-8.5s12 3.7 12 8.5H12Z" fill="#FFB84D" />
        <circle cx="19" cy="21" r="2.2" fill="#22A06B" />
        <circle cx="25.5" cy="19.5" r="2.3" fill="#FFF8EC" />
        <circle cx="29" cy="22" r="1.8" fill="#E23744" />
      </svg>
    );
  }
  if (type === "grocery") {
    return (
      <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#E9F8F2" />
        <path d="M13 20h22l-2.5 15h-17L13 20Z" fill="#1BA672" />
        <path d="M18 20v-3.5a6 6 0 0 1 12 0V20" stroke="#0E7A52" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="20" cy="27" r="2.2" fill="#FFB84D" />
        <circle cx="28" cy="28" r="2.2" fill="#E23744" />
      </svg>
    );
  }
  return (
    <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="#FFF1F2" />
      <path d="M12 18.5 24 12l12 6.5v12.5L24 37.5 12 31V18.5Z" fill="#FC8019" />
      <path d="M12 18.5 24 25l12-6.5" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      <path d="M24 25v12.5" stroke="#fff" strokeWidth="2" />
      <path d="m18 15.2 12 6.5" stroke="#FFE6CC" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function PhoneConnectIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5.5 4h3l1.6 4-2 1.6a13 13 0 0 0 6.3 6.3l1.6-2 4 1.6v3a1.5 1.5 0 0 1-1.6 1.5A15.5 15.5 0 0 1 4 5.6 1.5 1.5 0 0 1 5.5 4Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StarIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.3l-5.9 3.2 1.2-6.5L2.5 9.4l6.6-.9L12 2.5Z" />
    </svg>
  );
}

export function CheckCircleIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="currentColor" fillOpacity="0.14" />
      <path d="m8 12.3 2.7 2.7 5.5-5.7" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
