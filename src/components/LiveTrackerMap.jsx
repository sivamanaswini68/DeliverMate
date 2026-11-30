import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { OrderTypeArt, PhoneConnectIcon, StarIcon } from "./Icons.jsx";

const STAGE_LIST = ["picked_up", "on_way", "near_gate", "handed_over"];
const DEFAULT_CENTER = [20.5937, 78.9629];
const DEFAULT_ZOOM = 5;

function haversineMeters(a, b) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function formatDistance(meters) {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

function createPinIcon(kind) {
  const isCustomer = kind === "customer";
  const label = isCustomer ? "C" : "P";
  const cls = isCustomer ? "dm-pin dm-pin-customer" : "dm-pin dm-pin-partner";
  return L.divIcon({
    className: "dm-leaflet-pin-wrap",
    html: `<div class="${cls}"><span>${label}</span></div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -16]
  });
}

export default function LiveTrackerMap({
  t,
  stage,
  onSelectStage,
  partnerLangLabel,
  bothConfirmed,
  location,
  partnerReply,
  orderType,
  onChangeOrderType,
  callActive,
  onToggleCall,
  customerGps,
  partnerGps,
  role,
  gpsLoading,
  onUseCurrentLocation,
  onStopSharingLocation,
  delivered
}) {
  const [showOrder, setShowOrder] = useState(false);
  const mapBoxRef = useRef(null);
  const mapRef = useRef(null);
  const customerMarkerRef = useRef(null);
  const partnerMarkerRef = useRef(null);
  const routeLineRef = useRef(null);

  const effectiveStage = bothConfirmed ? "handed_over" : stage;
  const activeIndex = STAGE_LIST.indexOf(effectiveStage);

  const distanceText =
    customerGps && partnerGps
      ? t("distanceApart", { dist: formatDistance(haversineMeters(customerGps, partnerGps)) })
      : null;

  let etaHeadline = distanceText || t("etaAway", { mins: 12 });
  if (delivered) {
    etaHeadline = t("deliveredStatus");
  } else if (bothConfirmed) {
    etaHeadline = t("etaConfirmed");
  } else if (effectiveStage === "handed_over") {
    etaHeadline = t("etaAwaitingConfirm");
  } else if (partnerReply === "accepted-7" || partnerReply === "accepted-730") {
    etaHeadline = t("etaRescheduled");
  } else if (effectiveStage === "near_gate") {
    etaHeadline = t("etaArrived");
  } else if (effectiveStage === "picked_up") {
    etaHeadline = t("etaPicked");
  }

  function recenterMap() {
    const map = mapRef.current;
    if (!map) return;
    if (customerGps && partnerGps) {
      const bounds = L.latLngBounds(
        [customerGps.lat, customerGps.lng],
        [partnerGps.lat, partnerGps.lng]
      );
      map.fitBounds(bounds, { padding: [38, 38], maxZoom: 16 });
    } else if (customerGps) {
      map.setView([customerGps.lat, customerGps.lng], 15);
    } else if (partnerGps) {
      map.setView([partnerGps.lat, partnerGps.lng], 15);
    } else {
      map.setView(DEFAULT_CENTER, DEFAULT_ZOOM);
    }
  }

  // Initialize Leaflet + OpenStreetMap once
  useEffect(() => {
    const container = mapBoxRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: false,
      attributionControl: true
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 19
    }).addTo(map);

    mapRef.current = map;

    let observer = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => {
        map.invalidateSize();
      });
      observer.observe(container);
    }

    return () => {
      if (observer) observer.disconnect();
      map.remove();
      mapRef.current = null;
      customerMarkerRef.current = null;
      partnerMarkerRef.current = null;
      routeLineRef.current = null;
    };
  }, []);

  // Update Customer & Partner markers whenever real GPS coordinates change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (customerGps) {
      const popupHtml = `<strong>${t("customerTag")}</strong><br/>${customerGps.lat.toFixed(5)}, ${customerGps.lng.toFixed(5)}<br/>±${Math.round(customerGps.accuracy)} m`;
      if (!customerMarkerRef.current) {
        customerMarkerRef.current = L.marker([customerGps.lat, customerGps.lng], {
          icon: createPinIcon("customer")
        })
          .addTo(map)
          .bindPopup(popupHtml);
      } else {
        customerMarkerRef.current
          .setLatLng([customerGps.lat, customerGps.lng])
          .setPopupContent(popupHtml);
      }
    } else if (customerMarkerRef.current) {
      customerMarkerRef.current.remove();
      customerMarkerRef.current = null;
    }

    if (partnerGps) {
      const popupHtml = `<strong>${t("riderName")} (${t("partnerTag")})</strong><br/>${partnerGps.lat.toFixed(5)}, ${partnerGps.lng.toFixed(5)}<br/>±${Math.round(partnerGps.accuracy)} m`;
      if (!partnerMarkerRef.current) {
        partnerMarkerRef.current = L.marker([partnerGps.lat, partnerGps.lng], {
          icon: createPinIcon("partner")
        })
          .addTo(map)
          .bindPopup(popupHtml);
      } else {
        partnerMarkerRef.current
          .setLatLng([partnerGps.lat, partnerGps.lng])
          .setPopupContent(popupHtml);
      }
    } else if (partnerMarkerRef.current) {
      partnerMarkerRef.current.remove();
      partnerMarkerRef.current = null;
    }

    if (customerGps && partnerGps) {
      const pts = [
        [partnerGps.lat, partnerGps.lng],
        [customerGps.lat, customerGps.lng]
      ];
      if (!routeLineRef.current) {
        routeLineRef.current = L.polyline(pts, {
          color: "#0d8a72",
          weight: 4,
          dashArray: "8 6"
        }).addTo(map);
      } else {
        routeLineRef.current.setLatLngs(pts);
      }
    } else if (routeLineRef.current) {
      routeLineRef.current.remove();
      routeLineRef.current = null;
    }

    recenterMap();
  }, [customerGps, partnerGps]);

  const stages = [
    { id: "picked_up", label: t("stagePicked") },
    { id: "on_way", label: t("stageOnWay") },
    { id: "near_gate", label: t("stageGate") },
    { id: "handed_over", label: t("stageDone") }
  ];

  const orderTypes = [
    { id: "parcel", label: t("orderTypeParcel") },
    { id: "grocery", label: t("orderTypeGrocery") },
    { id: "food", label: t("orderTypeFood") }
  ];

  const originText =
    orderType === "grocery"
      ? t("orderOriginGrocery")
      : orderType === "food"
        ? t("orderOriginFood")
        : t("orderOriginParcel");

  const itemsList =
    orderType === "grocery"
      ? [
        { name: t("groceryItem1"), qty: "1×" },
        { name: t("groceryItem2"), qty: "1×" },
        { name: t("groceryItem3"), qty: "2×" }
      ]
      : orderType === "food"
        ? [
          { name: t("foodItem1"), qty: "1×" },
          { name: t("foodItem2"), qty: "1×" },
          { name: t("foodItem3"), qty: "1×" }
        ]
        : [
          { name: t("parcelItem1"), qty: "1×" },
          { name: t("parcelItem2"), qty: "1×" },
          { name: t("parcelItem3"), qty: "1×" }
        ];

  const hasAnyGps = Boolean(customerGps || partnerGps);

  return (
    <div className="tracker-card">
      <div className="tracker-top">
        <div className="tracker-status-pill">
          <span className="pulse-dot" />
          <span>{t("orderCodeLabel")}</span>
        </div>

        <div className="order-type-switch" role="group" aria-label={t("viewOrder")}>
          {orderTypes.map((ot) => (
            <button
              key={ot.id}
              type="button"
              className={`order-type-pill ${orderType === ot.id ? "is-active" : ""}`}
              onClick={() => onChangeOrderType(ot.id)}
            >
              {ot.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Leaflet OpenStreetMap */}
      <div className="map-stage leaflet-map-wrap">
        <div
          ref={mapBoxRef}
          className="leaflet-map-box"
          role="region"
          aria-label={t("liveTrackerTitle")}
        />

        {/* Custom Zoom & Recenter Controls */}
        <div className="map-controls-bar">
          <button
            type="button"
            className="map-ctrl-btn"
            aria-label={t("zoomInLabel")}
            title={t("zoomInLabel")}
            onClick={() => mapRef.current?.zoomIn()}
          >
            +
          </button>
          <button
            type="button"
            className="map-ctrl-btn"
            aria-label={t("zoomOutLabel")}
            title={t("zoomOutLabel")}
            onClick={() => mapRef.current?.zoomOut()}
          >
            −
          </button>
          <button
            type="button"
            className="map-ctrl-btn map-recenter-btn"
            onClick={recenterMap}
          >
            {t("recenterMapBtn")}
          </button>
        </div>

        {!hasAnyGps && (
          <div className="map-empty-gps-badge">{t("mapNoMarkersHint")}</div>
        )}

        {/* Floating ETA & Handoff PIN Card */}
        <div className="eta-floating-card">
          <div className="eta-badge-main">
            <span className="eta-title">{etaHeadline}</span>
            <span className="eta-sub">{location || t("landmarkGate")}</span>
          </div>
          <div className="pin-chip">
            <small>{t("handoffPin")}</small>
            <strong>4821</strong>
          </div>
        </div>
      </div>

      {/* Real GPS Coordinates Readout + Active Role GPS Button */}
      <div className="gps-coords-bar">
        <div className="gps-coord-item">
          <span className="gps-dot is-customer" />
          <div>
            <small>{t("customerGpsLabel")}</small>
            <strong>
              {customerGps
                ? `${customerGps.lat.toFixed(5)}, ${customerGps.lng.toFixed(5)} (±${Math.round(customerGps.accuracy)} m)`
                : t("gpsNotSharedYet")}
            </strong>
          </div>
        </div>

        <div className="gps-coord-item">
          <span className="gps-dot is-partner" />
          <div>
            <small>{t("partnerGpsLabel")}</small>
            <strong>
              {partnerGps
                ? `${partnerGps.lat.toFixed(5)}, ${partnerGps.lng.toFixed(5)} (±${Math.round(partnerGps.accuracy)} m)`
                : t("gpsNotSharedYet")}
            </strong>
          </div>
        </div>

        <div className="gps-coord-actions">
          <button
            type="button"
            className="gps-quick-btn"
            disabled={Boolean(gpsLoading)}
            onClick={() => onUseCurrentLocation(role)}
          >
            {gpsLoading ? t("detectingLocation") : t("useCurrentLocationBtn")}
          </button>
          {(role === "customer" ? customerGps : partnerGps) && (
            <button
              type="button"
              className="gps-stop-btn"
              onClick={() => onStopSharingLocation(role)}
            >
              {t("stopSharingBtn")}
            </button>
          )}
        </div>
      </div>

      {/* Interactive 4-stage Delivery Stepper */}
      <div className="stage-stepper" role="group" aria-label={t("liveTrackerTitle")}>
        {stages.map((item, idx) => {
          const done = idx <= activeIndex;
          const current = idx === activeIndex;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectStage(item.id)}
              className={`stage-step ${done ? "is-done" : ""} ${current ? "is-current" : ""}`}
            >
              <span className="stage-dot" />
              <span className="stage-label">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Partner Connect Strip + Expandable Order Details */}
      <div className="rider-strip">
        <div className="rider-avatar" aria-hidden="true">RK</div>
        <div className="rider-info">
          <div className="rider-name-row">
            <strong>{t("riderName")}</strong>
            <span className="rating-pill">
              <StarIcon /> 4.9
            </span>
          </div>
          <span className="rider-meta">{t("riderMeta", { lang: partnerLangLabel })} · {t("sampleDataLabel")}</span>
        </div>

        <div className="rider-actions">
          <button
            type="button"
            className={`connect-call-btn ${callActive ? "is-live" : ""}`}
            onClick={onToggleCall}
          >
            <PhoneConnectIcon />
            <span>{callActive ? t("endCall") : t("connectCall")}</span>
          </button>
          <button
            type="button"
            className="order-toggle-btn"
            onClick={() => setShowOrder((prev) => !prev)}
          >
            {showOrder ? t("hideOrder") : t("viewOrder")}
          </button>
        </div>
      </div>

      {showOrder && (
        <div className="order-drawer">
          <div className="order-drawer-head">
            <OrderTypeArt type={orderType} />
            <div>
              <strong>{originText}</strong>
              <span>{t("orderTotal")}</span>
            </div>
          </div>
          <ul className="order-items-list">
            {itemsList.map((item) => (
              <li key={item.name}>
                <span>{item.name}</span>
                <b>{item.qty}</b>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
