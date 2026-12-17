
"use client";

import { useState } from "react";

const teamMembers = [
  {
    id: 1,
    number: "01",
    name: "Team Member 01",
    role: "Head of Security",
    description: "Leading our team with discipline, responsibility and professional security experience.",
  },
  {
    id: 2,
    number: "02",
    name: "Team Member 02",
    role: "VIP Protection",
    description: "Dedicated to professional personal protection and VIP security services.",
  },
  {
    id: 3,
    number: "03",
    name: "Team Member 03",
    role: "Elite Bouncer",
    description: "Providing dependable security with strength, awareness and discipline.",
  },
  {
    id: 4,
    number: "04",
    name: "Team Member 04",
    role: "Event Security",
    description: "Maintaining a safe and organised environment at every event.",
  },
  {
    id: 5,
    number: "05",
    name: "Team Member 05",
    role: "Lady Bouncer",
    description: "Professional security support with confidence and care.",
  },
  {
    id: 6,
    number: "06",
    name: "Team Member 06",
    role: "Personal Security",
    description: "Focused on individual safety, privacy and professional protection.",
  },
  {
    id: 7,
    number: "07",
    name: "Team Member 07",
    role: "Crowd Management",
    description: "Helping events remain organised, controlled and secure.",
  },
  {
    id: 8,
    number: "08",
    name: "Team Member 08",
    role: "Security Officer",
    description: "Committed to alertness, teamwork and reliable security service.",
  },
  {
    id: 9,
    number: "09",
    name: "Team Member 09",
    role: "Event Protection",
    description: "Supporting safe and smooth event experiences for every guest.",
  },
  {
    id: 10,
    number: "10",
    name: "Team Member 10",
    role: "Elite Security",
    description: "Bringing professionalism, discipline and dedication to every assignment.",
  },
];

export default function TeamIntroduction() {
  const [flippedId, setFlippedId] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [reverse, setReverse] = useState(false);

  const toggleFlip = (id: number) => {
    setFlippedId((current) => (current === id ? null : id));
  };

  return (
    <section
      id="team-introduction"
      className="team-intro-section relative overflow-hidden"
    >
      {/* Background lighting */}
      <div className="team-glow team-glow-one" />
      <div className="team-glow team-glow-two" />

      <div className="relative z-10 mx-auto w-full">
        {/* Heading */}
        <div className="team-intro-heading text-center">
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

        {/* Carousel */}
        <div className="team-carousel-shell">
          <div
            className={`team-marquee ${paused ? "is-paused" : ""} ${
              reverse ? "is-reversed" : ""
            }`}
          >
            <div className="team-track">
              {/* Original 10 cards */}
              <div className="team-card-group">
                {teamMembers.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    className="team-card"
                    onClick={() => toggleFlip(member.id)}
                    aria-label={`Flip ${member.name} profile`}
                    aria-pressed={flippedId === member.id}
                  >
                    <div
                      className={`team-card-inner ${
                        flippedId === member.id ? "is-flipped" : ""
                      }`}
                    >
                      {/* Front */}
                      <div className="team-card-face team-card-front">
                        <div className="team-card-border" />
                        <div className="team-card-shine" />

                        <span className="team-card-number">
                          {member.number}
                        </span>

                        <div className="team-card-image">
                          <span>{member.number}</span>
                          <small>TEAM PORTRAIT</small>
                        </div>

                        <div className="team-card-info">
                          <span className="team-card-label">
                            SALEM BOUNCERS
                          </span>
                          <h3>{member.name}</h3>
                          <p>{member.role}</p>
                        </div>

                        <span className="team-card-hint">
                          CLICK TO EXPLORE ↗
                        </span>
                      </div>

                      {/* Back */}
                      <div className="team-card-face team-card-back">
                        <div className="team-card-border" />
                        <span className="team-card-number">
                          {member.number}
                        </span>

                        <div className="team-back-content">
                          <span>MEET THE PROFESSIONAL</span>
                          <h3>{member.name}</h3>
                          <div className="team-back-line" />
                          <h4>{member.role}</h4>
                          <p>{member.description}</p>
                          <small>STRENGTH · DISCIPLINE · TRUST</small>
                        </div>

                        <span className="team-card-hint">
                          CLICK TO RETURN ↗
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              {/* Duplicate group for seamless looping */}
              <div className="team-card-group" aria-hidden="true">
                {teamMembers.map((member) => (
                  <div key={`duplicate-${member.id}`} className="team-card">
                    <div className="team-card-inner">
                      <div className="team-card-face team-card-front">
                        <div className="team-card-border" />
                        <div className="team-card-shine" />

                        <span className="team-card-number">
                          {member.number}
                        </span>

                        <div className="team-card-image">
                          <span>{member.number}</span>
                          <small>TEAM PORTRAIT</small>
                        </div>

                        <div className="team-card-info">
                          <span className="team-card-label">
                            SALEM BOUNCERS
                          </span>
                          <h3>{member.name}</h3>
                          <p>{member.role}</p>
                        </div>

                        <span className="team-card-hint">
                          TEAM PROFILE
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Carousel controls */}
        <div className="team-carousel-controls">
          <button
            type="button"
            onClick={() => setReverse((current) => !current)}
            aria-label="Change carousel direction"
          >
            <span className="team-arrow">←</span>
            <span>REVERSE</span>
          </button>

          <button
            type="button"
            className="team-play-button"
            onClick={() => setPaused((current) => !current)}
          >
            {paused ? "▶ PLAY" : "Ⅱ PAUSE"}
          </button>

          <button
            type="button"
            onClick={() => setReverse((current) => !current)}
            aria-label="Move carousel left"
          >
            <span>NEXT</span>
            <span className="team-arrow">→</span>
          </button>
        </div>
      </div>

      <style jsx>{`
        .team-intro-section {
          background:
            radial-gradient(ellipse at 50% 48%, #29251b 0%, transparent 48%),
            linear-gradient(135deg, #111111 0%, #202020 48%, #111111 100%);
          padding: 42px 0 34px;
          color: #faf9f6;
          isolation: isolate;
        }

        .team-glow {
          position: absolute;
          width: 380px;
          height: 380px;
          border-radius: 50%;
          filter: blur(100px);
          pointer-events: none;
          opacity: 0.13;
          z-index: -1;
          background: #e6b325;
        }

        .team-glow-one {
          top: 15%;
          left: -180px;
        }

        .team-glow-two {
          right: -180px;
          bottom: 0;
        }

        .team-intro-heading {
          padding: 0 20px;
          margin-bottom: 26px;
        }

        .team-eyebrow {
          color: #e6b325;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 4px;
        }

        .team-intro-heading h2 {
          margin-top: 10px;
          font-size: clamp(27px, 4vw, 43px);
          line-height: 1.15;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .team-intro-heading h2 span {
          color: #e6b325;
        }

        .team-intro-heading p {
          margin-top: 9px;
          color: #bdbdbd;
          font-size: 13px;
          letter-spacing: 0.5px;
        }

        .team-heading-line {
          width: 65px;
          height: 2px;
          margin: 17px auto 0;
          background: linear-gradient(90deg, transparent, #e6b325, transparent);
        }

        .team-carousel-shell {
          width: 100%;
          overflow: hidden;
          padding: 8px 0 18px;
          perspective: 1200px;
        }

        .team-marquee {
          width: 100%;
          overflow: hidden;
        }

        .team-track {
          display: flex;
          width: max-content;
          gap: 22px;
          animation: team-scroll 65s linear infinite;
          will-change: transform;
        }

        .team-marquee.is-paused .team-track {
          animation-play-state: paused;
        }

        .team-marquee.is-reversed .team-track {
          animation-direction: reverse;
        }

        .team-card-group {
          display: flex;
          flex: 0 0 auto;
          align-items: center;
          gap: 22px;
        }

        .team-card {
          position: relative;
          display: block;
          flex: 0 0 250px;
          width: 250px;
          height: 500px;
          padding: 0;
          border: 0;
          border-radius: 17px;
          background: transparent;
          text-align: left;
          cursor: pointer;
          perspective: 1200px;
          -webkit-tap-highlight-color: transparent;
        }

        .team-card-inner {
          position: relative;
          width: 100%;
          height: 100%;
          border-radius: 17px;
          transform-style: preserve-3d;
          transition: transform 850ms cubic-bezier(0.2, 0.75, 0.2, 1);
        }

        .team-card-inner.is-flipped {
          transform: rotateY(180deg);
        }

        .team-card-face {
          position: absolute;
          inset: 0;
          overflow: hidden;
          border: 1px solid rgba(230, 179, 37, 0.8);
          border-radius: 17px;
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
          box-shadow:
            0 12px 35px rgba(0, 0, 0, 0.4),
            inset 0 0 22px rgba(230, 179, 37, 0.07);
        }

        .team-card-front {
          background:
            linear-gradient(145deg, rgba(255, 255, 255, 0.12), transparent 35%),
            linear-gradient(160deg, #393939, #171717 70%, #252016);
        }

        .team-card-border {
          position: absolute;
          inset: 7px;
          border: 1px solid rgba(230, 179, 37, 0.3);
          border-radius: 12px;
          pointer-events: none;
        }

        .team-card-shine {
          position: absolute;
          top: -30%;
          left: -90%;
          width: 65%;
          height: 160%;
          transform: rotate(22deg);
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 255, 255, 0.22),
            transparent
          );
          transition: left 900ms ease;
          pointer-events: none;
        }

        .team-card:hover .team-card-shine {
          left: 140%;
        }

        .team-card-number {
          position: absolute;
          top: 19px;
          left: 19px;
          z-index: 2;
          color: #e6b325;
          font-size: 18px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .team-card-image {
          position: absolute;
          inset: 54px 14px 125px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(230, 179, 37, 0.25);
          border-radius: 10px;
          background:
            radial-gradient(circle at 50% 35%, #555044, transparent 55%),
            linear-gradient(145deg, #303030, #141414);
        }

        .team-card-image span {
          color: rgba(230, 179, 37, 0.65);
          font-size: 64px;
          font-weight: 900;
        }

        .team-card-image small {
          margin-top: 5px;
          color: #b9b2a0;
          font-size: 9px;
          letter-spacing: 3px;
        }

        .team-card-info {
          position: absolute;
          right: 18px;
          bottom: 55px;
          left: 18px;
        }

        .team-card-label {
          color: #e6b325;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 2px;
        }

        .team-card-info h3 {
          margin-top: 8px;
          color: #faf9f6;
          font-size: 20px;
          font-weight: 800;
          line-height: 1.2;
        }

        .team-card-info p {
          margin-top: 7px;
          color: #d2bd80;
          font-size: 12px;
          letter-spacing: 1px;
        }

        .team-card-hint {
          position: absolute;
          right: 18px;
          bottom: 19px;
          left: 18px;
          color: #b6a26c;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 1.5px;
        }

        .team-card-back {
          transform: rotateY(180deg);
          background:
            radial-gradient(circle at 50% 20%, rgba(230, 179, 37, 0.18), transparent 42%),
            linear-gradient(145deg, #303030, #111111);
        }

        .team-back-content {
          position: absolute;
          top: 50%;
          left: 23px;
          right: 23px;
          transform: translateY(-50%);
          text-align: center;
        }

        .team-back-content > span {
          color: #e6b325;
          font-size: 9px;
          letter-spacing: 2px;
        }

        .team-back-content h3 {
          margin-top: 17px;
          color: #faf9f6;
          font-size: 23px;
          font-weight: 800;
        }

        .team-back-line {
          width: 45px;
          height: 2px;
          margin: 16px auto;
          background: #e6b325;
        }

        .team-back-content h4 {
          color: #e6b325;
          font-size: 13px;
          letter-spacing: 1px;
        }

        .team-back-content p {
          margin-top: 18px;
          color: #d0d0d0;
          font-size: 12px;
          line-height: 1.8;
        }

        .team-back-content small {
          display: block;
          margin-top: 25px;
          color: #a99b73;
          font-size: 8px;
          letter-spacing: 1.5px;
        }

        .team-carousel-controls {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 25px;
          padding: 5px 16px 0;
        }

        .team-carousel-controls button {
          display: flex;
          align-items: center;
          gap: 9px;
          color: #e6b325;
          background: transparent;
          border: 1px solid rgba(230, 179, 37, 0.35);
          border-radius: 30px;
          padding: 10px 16px;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1.5px;
          transition: all 250ms ease;
          cursor: pointer;
        }

        .team-carousel-controls button:hover {
          color: #111;
          background: #e6b325;
          box-shadow: 0 0 20px rgba(230, 179, 37, 0.25);
        }

        .team-carousel-controls .team-play-button {
          min-width: 105px;
          justify-content: center;
          background: rgba(230, 179, 37, 0.1);
        }

        .team-arrow {
          font-size: 17px;
        }

        @keyframes team-scroll {
          from {
            transform: translateX(0);
          }
          to {
            transform: translateX(-50%);
          }
        }

        @media (max-width: 640px) {
          .team-intro-section {
            padding: 32px 0 27px;
          }

          .team-intro-heading {
            margin-bottom: 20px;
          }

          .team-eyebrow {
            font-size: 9px;
            letter-spacing: 2px;
          }

          .team-intro-heading p {
            font-size: 11px;
          }

          .team-card {
            flex-basis: 220px;
            width: 220px;
            height: 440px;
          }

          .team-track,
          .team-card-group {
            gap: 15px;
          }

          .team-carousel-controls {
            gap: 8px;
          }

          .team-carousel-controls button {
            padding: 9px 11px;
            font-size: 9px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .team-track {
            animation-duration: 120s;
          }

          .team-card-inner {
            transition-duration: 200ms;
          }
        }
      `}</style>
    </section>
  );
}
