"use client";
 
import Link from "next/link";
import { useState } from "react";
import type { Staff } from "@/types";
import { inr } from "@/utils/format";
 
export default function TeamStaffCard({
  s,
  onView,
}: {
  s: Staff;
  onView?: (s: Staff) => void;
}) {
  const [flipped, setFlipped] = useState(false);
  const [imgError, setImgError] = useState(false);
 
  const ini = s.name
    .split(" ")
    .map((x) => x[0])
    .join("");
 
  return (
    <div className={`staff-card-scene ${flipped ? "is-flipped" : ""}`}>
      <div className="staff-card-inner">
 
        {/* FRONT SIDE */}
        <div className="staff-card-face staff-card-front">
          <div className="staff-card-shine" />
 
          <span className="staff-card-model">{s.model}</span>
 
          <div className="staff-card-avatar">
            {s.image && !imgError ? (
              <img
                src={s.image}
                alt={s.name}
                className="h-full w-full rounded-full object-cover object-top"
                onError={() => setImgError(true)}
              />
            ) : (
              ini
            )}
          </div>
 
          <div className="staff-card-front-info">
            <h3>{s.name}</h3>
            <p>{s.service}</p>
 
            <div className="staff-card-tags">
              <span>{s.gender}</span>
              <span>{s.height} cm</span>
              {s.weight !== null && <span>{s.weight} kg</span>}
            </div>
 
            <div className="staff-card-experience">
              {s.exp} YEARS EXPERIENCE
            </div>
          </div>
 
          <button
            type="button"
            className="staff-flip-button"
            onClick={() => setFlipped(true)}
          >
            VIEW DETAILS ↗
          </button>
        </div>
 
        {/* BACK SIDE */}
        <div className="staff-card-face staff-card-back">
          <div className="staff-card-shine" />
 
          <span className="staff-back-label">TEAM PROFILE</span>
 
          <h3>{s.name}</h3>
          <p className="staff-back-service">{s.service}</p>
 
          <div className="staff-back-divider" />
 
          <div className="staff-back-details">
            <p><span>HEIGHT</span>{s.height} cm</p>
            <p><span>WEIGHT</span>{s.weight !== null ? `${s.weight} kg` : "—"}</p>
            <p><span>EXPERIENCE</span>{s.exp} years</p>
            <p><span>SPECIALIZATION</span>{s.spec ?? "—"}</p>
            <p><span>LANGUAGES</span>{s.lang ?? "—"}</p>
            <p><span>LOCATION</span>{s.loc ?? "—"}</p>
          </div>
 
          <div className="staff-back-actions">
            {onView && (
              <button
                type="button"
                className="staff-profile-button"
                onClick={() => onView(s)}
              >
                FULL PROFILE
              </button>
            )}
 
            <Link
              href={`/customer/booking?staffIds=${encodeURIComponent(String(s.id))}`}
              className="staff-select-button"
            >
              SELECT MEMBER
            </Link>
          </div>
 
          <button
            type="button"
            className="staff-flip-back"
            onClick={() => setFlipped(false)}
          >
            ↶ BACK
          </button>
        </div>
 
      </div>
    </div>
  );
}