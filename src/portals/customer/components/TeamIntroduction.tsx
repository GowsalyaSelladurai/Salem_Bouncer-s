
"use client";

import { useEffect, useMemo, useState } from "react";
import type { Staff } from "@/types";
import { STAFF, SERVICES } from "@/data/mock";
import StaffCard from "./StaffCard";

export default function TeamIntroduction() {
  const [search, setSearch] = useState("");
  const [service, setService] = useState("All Services");
  const [gender, setGender] = useState("All");

  const [minHeight, setMinHeight] = useState(150);
  const [maxHeight, setMaxHeight] = useState(190);

  const [minWeight, setMinWeight] = useState(40);
  const [maxWeight, setMaxWeight] = useState(100);

  const [selectedMember, setSelectedMember] = useState<Staff | null>(null);

  // FILTER STAFF
  const filteredStaff = useMemo(() => {
    return STAFF.filter((member) => {
      const searchValue = search.toLowerCase().trim();

      const matchesSearch =
        member.name.toLowerCase().includes(searchValue) ||
        member.service.toLowerCase().includes(searchValue) ||
        member.loc.toLowerCase().includes(searchValue);

      const matchesService =
        service === "All Services" || member.service === service;

      const matchesGender =
        gender === "All" || member.gender === gender;

      const matchesHeight =
        member.height >= minHeight && member.height <= maxHeight;

      const matchesWeight =
        member.weight >= minWeight && member.weight <= maxWeight;

      return (
        matchesSearch &&
        matchesService &&
        matchesGender &&
        matchesHeight &&
        matchesWeight
      );
    });
  }, [
    search,
    service,
    gender,
    minHeight,
    maxHeight,
    minWeight,
    maxWeight,
  ]);

  // PROFILE MODAL ESCAPE HANDLING
  useEffect(() => {
    if (!selectedMember) return;

    const previousOverflow = document.body.style.overflow;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedMember(null);
      }
    };

    document.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = previousOverflow;
    };
  }, [selectedMember]);

  // RESET FILTERS
  const resetFilters = () => {
    setSearch("");
    setService("All Services");
    setGender("All");

    setMinHeight(150);
    setMaxHeight(190);

    setMinWeight(40);
    setMaxWeight(100);
  };

  // OPEN PROFILE
  const openProfile = (member: Staff) => {
    setSelectedMember(member);
  };

  return (
    <section id="team-introduction" className="team-intro-section">

      <div className="team-glow team-glow-one" />
      <div className="team-glow team-glow-two" />

      <div className="team-intro-container">

        {/* SECTION HEADING */}

        <div className="team-intro-heading">
          <span className="team-eyebrow">
            STRENGTH · DISCIPLINE · TEAMWORK
          </span>

          <h2>
            INTRODUCING <span>OUR TEAM</span>
          </h2>

          <p>
            Meet the professionals behind your safety and protection.
          </p>

          <div className="team-heading-line" />
        </div>

        {/* TWO COLUMN LAYOUT */}

        <div className="team-content-layout">

          {/* LEFT SIDE - FILTER PANEL */}

          <aside className="team-filter-column">

            <div className="team-filter-panel">

              <div className="team-filter-heading">
                <div>
                  <span className="team-filter-eyebrow">
                    FIND YOUR TEAM
                  </span>

                  <h3>Explore Our Professionals</h3>
                </div>

                <button
                  type="button"
                  className="team-reset-button"
                  onClick={resetFilters}
                >
                  ↻ RESET FILTERS
                </button>
              </div>

              {/* SEARCH */}

              <div className="team-search-row">
                <label className="team-filter-field team-search-field">
                  <span>SEARCH STAFF</span>

                  <input
                    type="search"
                    placeholder="Search name, service or location..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </label>
              </div>

              {/* SERVICE AND GENDER */}

              <div className="team-filter-grid">

                <label className="team-filter-field">
                  <span>SERVICE</span>

                  <select
                    value={service}
                    onChange={(event) => setService(event.target.value)}
                  >
                    <option value="All Services">All Services</option>

                    {SERVICES.map((item) => (
                      <option key={item.slug} value={item.name}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="team-filter-field">
                  <span>GENDER</span>

                  <select
                    value={gender}
                    onChange={(event) => setGender(event.target.value)}
                  >
                    <option value="All">All</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </label>

              </div>

              {/* HEIGHT AND WEIGHT */}

              <div className="team-measurement-grid">

                <div className="team-measurement-box">

                  <span className="team-measurement-title">
                    HEIGHT RANGE
                  </span>

                  <div className="team-number-fields">

                    <label>
                      <span>MIN (CM)</span>

                      <input
                        type="number"
                        min={0}
                        value={minHeight}
                        onChange={(event) =>
                          setMinHeight(Number(event.target.value))
                        }
                      />
                    </label>

                    <label>
                      <span>MAX (CM)</span>

                      <input
                        type="number"
                        min={0}
                        value={maxHeight}
                        onChange={(event) =>
                          setMaxHeight(Number(event.target.value))
                        }
                      />
                    </label>

                  </div>
                </div>

                <div className="team-measurement-box">

                  <span className="team-measurement-title">
                    WEIGHT RANGE
                  </span>

                  <div className="team-number-fields">

                    <label>
                      <span>MIN (KG)</span>

                      <input
                        type="number"
                        min={0}
                        value={minWeight}
                        onChange={(event) =>
                          setMinWeight(Number(event.target.value))
                        }
                      />
                    </label>

                    <label>
                      <span>MAX (KG)</span>

                      <input
                        type="number"
                        min={0}
                        value={maxWeight}
                        onChange={(event) =>
                          setMaxWeight(Number(event.target.value))
                        }
                      />
                    </label>

                  </div>
                </div>

              </div>

              {/* FILTER RESULT COUNT */}

              <div className="team-filter-count">
                <span>AVAILABLE TEAM MEMBERS</span>
                <strong>{filteredStaff.length}</strong>
              </div>

            </div>

          </aside>

          {/* RIGHT SIDE - VERTICAL CAROUSEL */}

          <div className="team-carousel-column">

            {/* RESULT HEADING */}

            <div className="team-results-heading">

              <div>
                <span>OUR PROFESSIONALS</span>
                <h3>Meet the Team</h3>
              </div>

              <p>
                Showing <strong>{filteredStaff.length}</strong> of{" "}
                <strong>{STAFF.length}</strong>
              </p>

            </div>

            {/* VERTICAL CAROUSEL */}

            {filteredStaff.length > 0 ? (

              <div className="team-vertical-window">

                <div
                  className={`team-vertical-track ${
                    filteredStaff.length < 2
                      ? "team-vertical-static"
                      : ""
                  }`}
                >

                  {/* FIRST SET */}

                  <div className="team-vertical-group">

                    {filteredStaff.map((member) => (
                      <div
                        className="team-carousel-card"
                        key={member.id}
                      >
                        <StaffCard
                          s={member}
                          onView={openProfile}
                        />
                      </div>
                    ))}

                  </div>

                  {/* DUPLICATE SET FOR CONTINUOUS LOOP */}

                  {filteredStaff.length > 1 && (
                    <div
                      className="team-vertical-group team-vertical-duplicate"
                      aria-hidden="true"
                    >
                      {filteredStaff.map((member) => (
                        <div
                          className="team-carousel-card"
                          key={`duplicate-${member.id}`}
                        >
                          <StaffCard s={member} />
                        </div>
                      ))}
                    </div>
                  )}

                </div>

                {/* CAROUSEL LABEL */}

                {filteredStaff.length > 1 && (
                  <div className="team-carousel-indicator">
                    <span />
                    VERTICAL TEAM SHOWCASE
                    <span />
                  </div>
                )}

              </div>

            ) : (

              /* NO RESULTS */

              <div className="team-no-results">

                <span>✦</span>

                <h3>No Team Members Found</h3>

                <p>
                  No staff members match your selected filters.
                  Try changing your search or filter values.
                </p>

                <button type="button" onClick={resetFilters}>
                  CLEAR ALL FILTERS
                </button>

              </div>

            )}

          </div>

        </div>

      </div>

      {/* FULL PROFILE MODAL */}

      {selectedMember && (

        <div
          className="team-modal-overlay"
          onClick={() => setSelectedMember(null)}
        >

          <div
            className="team-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="team-modal-name"
            onClick={(event) => event.stopPropagation()}
          >

            <button
              type="button"
              className="team-modal-close"
              onClick={() => setSelectedMember(null)}
              aria-label="Close profile"
            >
              ×
            </button>

            <div className="team-modal-content">

              <span className="team-modal-label">
                SALEM BOUNCERS · TEAM PROFILE
              </span>

              <div className="team-modal-avatar">
                {selectedMember.name
                  .split(" ")
                  .map((part) => part[0])
                  .join("")}
              </div>

              <h2 id="team-modal-name">
                {selectedMember.name}
              </h2>

              <h3>{selectedMember.service}</h3>

              <div className="team-modal-line" />

              <div className="team-profile-details">

                <div>
                  <span>GENDER</span>
                  <strong>{selectedMember.gender}</strong>
                </div>

                <div>
                  <span>HEIGHT</span>
                  <strong>{selectedMember.height} cm</strong>
                </div>

                <div>
                  <span>WEIGHT</span>
                  <strong>{selectedMember.weight} kg</strong>
                </div>

                <div>
                  <span>EXPERIENCE</span>
                  <strong>{selectedMember.exp} years</strong>
                </div>

                <div>
                  <span>SPECIALIZATION</span>
                  <strong>{selectedMember.spec}</strong>
                </div>

                <div>
                  <span>LANGUAGES</span>
                  <strong>{selectedMember.lang}</strong>
                </div>

                <div>
                  <span>LOCATION</span>
                  <strong>{selectedMember.loc}</strong>
                </div>

                <div>
                  <span>WORK MODEL</span>
                  <strong>{selectedMember.model}</strong>
                </div>

              </div>

              <div className="team-modal-footer">
                STRENGTH · DISCIPLINE · TRUST
              </div>

            </div>

          </div>

        </div>

      )}

      {/* COMPONENT CSS */}

      <style jsx>{`

        /* MAIN SECTION */

        .team-intro-section {
          position: relative;
          isolation: isolate;
          width: 100%;
          padding: 65px 20px;
          overflow: hidden;
          color: #FAF9F6;
          background:
            radial-gradient(
              ellipse at 50% 45%,
              #29251b 0%,
              transparent 50%
            ),
            linear-gradient(
              135deg,
              #111111,
              #202020 48%,
              #111111
            );
        }

        .team-intro-container {
          position: relative;
          z-index: 2;
          width: 100%;
          max-width: 1350px;
          margin: 0 auto;
        }

        .team-glow {
          position: absolute;
          z-index: -1;
          width: 380px;
          height: 380px;
          border-radius: 50%;
          background: #E6B325;
          filter: blur(100px);
          opacity: 0.13;
          pointer-events: none;
        }

        .team-glow-one {
          top: 10%;
          left: -180px;
        }

        .team-glow-two {
          right: -180px;
          bottom: 0;
        }

        /* MAIN HEADING */

        .team-intro-heading {
          margin-bottom: 42px;
          text-align: center;
        }

        .team-eyebrow {
          color: #E6B325;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 4px;
        }

        .team-intro-heading h2 {
          margin-top: 12px;
          font-size: clamp(27px, 4vw, 43px);
          line-height: 1.2;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .team-intro-heading h2 span {
          color: #E6B325;
        }

        .team-intro-heading p {
          margin-top: 12px;
          color: #BDBDBD;
          font-size: 13px;
        }

        .team-heading-line {
          width: 65px;
          height: 2px;
          margin: 19px auto 0;
          background: linear-gradient(
            90deg,
            transparent,
            #E6B325,
            transparent
          );
        }

        /* TWO COLUMN LAYOUT */

        .team-content-layout {
          display: grid;
          grid-template-columns:
            minmax(280px, 0.85fr)
            minmax(0, 1.5fr);
          align-items: start;
          gap: 30px;
          width: 100%;
        }

        .team-filter-column,
        .team-carousel-column {
          min-width: 0;
        }

        .team-carousel-column {
          overflow: hidden;
        }

        /* FILTER PANEL */

        .team-filter-panel {
          padding: 25px;
          border: 1px solid rgba(230, 179, 37, 0.35);
          border-radius: 16px;
          background: linear-gradient(
            145deg,
            rgba(55, 55, 55, 0.8),
            rgba(17, 17, 17, 0.94)
          );
          box-shadow: 0 15px 40px rgba(0, 0, 0, 0.3);
        }

        .team-filter-heading {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 15px;
          margin-bottom: 22px;
        }

        .team-filter-eyebrow,
        .team-results-heading > div > span {
          color: #E6B325;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2.5px;
        }

        .team-filter-heading h3,
        .team-results-heading h3 {
          margin-top: 6px;
          color: #FAF9F6;
          font-size: 20px;
          font-weight: 800;
        }

        .team-reset-button {
          padding: 10px 15px;
          border: 1px solid rgba(230, 179, 37, 0.5);
          border-radius: 25px;
          color: #E6B325;
          background: transparent;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1px;
          cursor: pointer;
          transition: 0.25s ease;
        }

        .team-reset-button:hover {
          color: #111111;
          background: #E6B325;
        }

        .team-search-row {
          margin-bottom: 18px;
        }

        .team-filter-grid,
        .team-measurement-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          gap: 18px;
          margin-top: 18px;
        }

        .team-filter-field {
          display: flex;
          flex-direction: column;
          gap: 9px;
          min-width: 0;
        }

        .team-filter-field > span,
        .team-number-fields label > span {
          color: #C7B77E;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .team-filter-field input,
        .team-filter-field select,
        .team-number-fields input {
          width: 100%;
          min-width: 0;
          height: 44px;
          padding: 0 13px;
          border: 1px solid rgba(230, 179, 37, 0.3);
          border-radius: 8px;
          outline: none;
          color: #FAF9F6;
          background: #171717;
          font-size: 12px;
          transition: border-color 0.2s ease;
        }

        .team-filter-field input:focus,
        .team-filter-field select:focus,
        .team-number-fields input:focus {
          border-color: #E6B325;
        }

        .team-filter-field select option {
          color: #FAF9F6;
          background: #171717;
        }

        /* HEIGHT AND WEIGHT */

        .team-measurement-box {
          padding: 16px;
          border: 1px solid rgba(230, 179, 37, 0.2);
          border-radius: 10px;
          background: rgba(17, 17, 17, 0.65);
        }

        .team-measurement-title {
          color: #E6B325;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .team-number-fields {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
          margin-top: 13px;
        }

        .team-number-fields label {
          display: flex;
          flex-direction: column;
          gap: 7px;
          min-width: 0;
        }

        .team-filter-count {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-top: 22px;
          padding: 15px;
          border: 1px solid rgba(230, 179, 37, 0.25);
          border-radius: 9px;
          background: rgba(230, 179, 37, 0.06);
        }

        .team-filter-count span {
          color: #C7B77E;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .team-filter-count strong {
          color: #E6B325;
          font-size: 22px;
        }

        /* RESULTS HEADING */

        .team-results-heading {
          display: flex;
          align-items: end;
          justify-content: space-between;
          gap: 15px;
          margin: 0 0 22px;
        }

        .team-results-heading p {
          color: #BDBDBD;
          font-size: 11px;
        }

        .team-results-heading p strong {
          color: #E6B325;
        }

        /* VERTICAL CAROUSEL WINDOW */

        .team-vertical-window {
          position: relative;
          width: 100%;
          height: 700px;
          overflow: hidden;
          padding: 12px 5px 42px;
          border: 1px solid rgba(230, 179, 37, 0.35);
          border-radius: 16px;
          background:
            radial-gradient(
              ellipse at center,
              rgba(230, 179, 37, 0.07),
              transparent 65%
            ),
            rgba(17, 17, 17, 0.65);

          -webkit-mask-image: linear-gradient(
            to bottom,
            transparent,
            black 7%,
            black 93%,
            transparent
          );

          mask-image: linear-gradient(
            to bottom,
            transparent,
            black 7%,
            black 93%,
            transparent
          );
        }

        /* MOVING TRACK */

        .team-vertical-track {
          display: flex;
          flex-direction: column;
          width: 100%;
          animation: teamVerticalMove 32s linear infinite;
          will-change: transform;
        }

        .team-vertical-window:hover .team-vertical-track {
          animation-play-state: paused;
        }

        /* STATIC WHEN ONLY ONE RESULT */

        .team-vertical-track.team-vertical-static {
          animation: none;
        }

        /* STAFF GROUP */

        .team-vertical-group {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 25px;
          width: 100%;
          padding: 10px 0 25px;
        }

        .team-carousel-card {
          width: 100%;
          max-width: 330px;
          min-width: 0;
          flex-shrink: 0;
          transition:
            transform 0.35s ease,
            filter 0.35s ease;
        }

        .team-carousel-card:hover {
          transform: scale(1.015);
          filter: drop-shadow(
            0 0 12px rgba(230, 179, 37, 0.16)
          );
        }

        .team-vertical-duplicate {
          pointer-events: none;
        }

        /* VERTICAL ANIMATION */

        @keyframes teamVerticalMove {
          from {
            transform: translateY(0);
          }

          to {
            transform: translateY(-50%);
          }
        }

        /* CAROUSEL LABEL */

        .team-carousel-indicator {
          position: absolute;
          right: 0;
          bottom: 0;
          left: 0;
          z-index: 3;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          min-height: 38px;
          color: #E6B325;
          background: rgba(17, 17, 17, 0.95);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .team-carousel-indicator span {
          width: 25px;
          height: 1px;
          background: #B8860B;
        }

        /* NO RESULTS */

        .team-no-results {
          padding: 55px 20px;
          border: 1px dashed rgba(230, 179, 37, 0.4);
          border-radius: 14px;
          text-align: center;
          background: rgba(17, 17, 17, 0.55);
        }

        .team-no-results > span {
          color: #E6B325;
          font-size: 30px;
        }

        .team-no-results h3 {
          margin-top: 12px;
          color: #FAF9F6;
          font-size: 19px;
        }

        .team-no-results p {
          margin-top: 9px;
          color: #BDBDBD;
          font-size: 12px;
          line-height: 1.7;
        }

        .team-no-results button {
          margin-top: 20px;
          padding: 11px 20px;
          border: 1px solid #E6B325;
          border-radius: 25px;
          color: #111111;
          background: #E6B325;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1px;
          cursor: pointer;
        }

        /* PROFILE MODAL */

        .team-modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 9999;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(0, 0, 0, 0.86);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
        }

        .team-modal {
          position: relative;
          width: min(650px, 100%);
          max-height: 88vh;
          overflow-y: auto;
          border: 1px solid #E6B325;
          border-radius: 18px;
          background: linear-gradient(145deg, #292929, #111111);
          box-shadow: 0 0 45px rgba(230, 179, 37, 0.2);
        }

        .team-modal-close {
          position: absolute;
          top: 12px;
          right: 15px;
          z-index: 2;
          width: 38px;
          height: 38px;
          border: 1px solid rgba(230, 179, 37, 0.6);
          border-radius: 50%;
          color: #E6B325;
          background: #111111;
          font-size: 25px;
          cursor: pointer;
        }

        .team-modal-close:hover {
          color: #111111;
          background: #E6B325;
        }

        .team-modal-content {
          padding: 40px;
          text-align: center;
        }

        .team-modal-label {
          color: #E6B325;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .team-modal-avatar {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 90px;
          height: 90px;
          margin: 22px auto 15px;
          border: 2px solid #E6B325;
          border-radius: 50%;
          color: #E6B325;
          background: linear-gradient(145deg, #393939, #111111);
          font-size: 28px;
          font-weight: 800;
          box-shadow: 0 0 25px rgba(230, 179, 37, 0.15);
        }

        .team-modal-content h2 {
          color: #FAF9F6;
          font-size: 27px;
          font-weight: 800;
        }

        .team-modal-content h3 {
          margin-top: 7px;
          color: #E6B325;
          font-size: 14px;
        }

        .team-modal-line {
          width: 55px;
          height: 2px;
          margin: 20px auto;
          background: #E6B325;
        }

        .team-profile-details {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
          text-align: left;
        }

        .team-profile-details > div {
          display: flex;
          flex-direction: column;
          gap: 7px;
          min-width: 0;
          padding: 14px;
          border: 1px solid rgba(230, 179, 37, 0.25);
          border-radius: 9px;
          background: rgba(230, 179, 37, 0.05);
        }

        .team-profile-details span {
          color: #B6A26C;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .team-profile-details strong {
          color: #FAF9F6;
          font-size: 12px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        .team-modal-footer {
          margin-top: 25px;
          padding-top: 16px;
          border-top: 1px solid rgba(230, 179, 37, 0.25);
          color: #B6A26C;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        /* TABLET */

        @media (max-width: 900px) {
          .team-content-layout {
            grid-template-columns: 1fr;
            gap: 30px;
          }

          .team-filter-grid,
          .team-measurement-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .team-filter-heading {
            flex-direction: row;
            align-items: center;
            justify-content: space-between;
          }

          .team-vertical-window {
            height: 650px;
          }
        }

        /* MOBILE */

        @media (max-width: 600px) {
          .team-intro-section {
            padding: 38px 14px;
          }

          .team-intro-heading {
            margin-bottom: 25px;
          }

          .team-eyebrow {
            font-size: 9px;
            letter-spacing: 2px;
          }

          .team-intro-heading p {
            font-size: 11px;
            line-height: 1.7;
          }

          .team-filter-panel {
            padding: 17px;
          }

          .team-filter-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .team-filter-heading h3,
          .team-results-heading h3 {
            font-size: 17px;
          }

          .team-filter-grid,
          .team-measurement-grid {
            grid-template-columns: 1fr;
            gap: 13px;
          }

          .team-results-heading {
            align-items: flex-start;
            flex-direction: column;
            margin-bottom: 18px;
          }

          .team-vertical-window {
            height: 580px;
          }

          .team-carousel-card {
            max-width: 300px;
          }

          .team-vertical-group {
            gap: 20px;
          }

          .team-modal-content {
            padding: 35px 18px 25px;
          }

          .team-modal-content h2 {
            font-size: 23px;
          }

          .team-profile-details {
            gap: 8px;
          }

          .team-profile-details > div {
            padding: 11px;
          }

          .team-profile-details strong {
            font-size: 11px;
          }
        }

        /* REDUCED MOTION ACCESSIBILITY */

        @media (prefers-reduced-motion: reduce) {
          .team-vertical-track {
            animation: none !important;
          }

          .team-carousel-card {
            transition: none;
          }
        }

      `}</style>

    </section>
  );
}
