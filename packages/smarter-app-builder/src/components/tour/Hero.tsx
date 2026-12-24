/**
 * The picture on the first page of App Builder's introduction: a conversation flows through Smarter's infinity sign, and
 * comes out as an application, piece by piece.
 */
import { gettext } from "@smarter/common";

const LOOP =
  "M480 190 C 520 130, 560 105, 605 105 C 655 105, 690 143, 690 190 C 690 237, 655 275, 605 275 C 560 275, 520 250, 480 190 C 440 130, 400 105, 355 105 C 305 105, 270 143, 270 190 C 270 237, 305 275, 355 275 C 400 275, 440 250, 480 190 Z";

/** The sparks that travel around the loop: when each starts, in seconds, and its color. */
const SPARKS = [
  { delay: 0, color: "#ffd166" },
  { delay: -1.5, color: "#ffffff" },
  { delay: -3, color: "#ff8a5c" },
  { delay: -4.5, color: "#7cd4ff" },
];

interface Bubble {
  y: number;
  isPerson: boolean;
  text: string;
}

interface Part {
  x: number;
  y: number;
  color: string;
  icon: string;
  label: string;
}

/** The conversation, from top to bottom. */
function bubbles(): Bubble[] {
  return [
    { y: 58, isPerson: true, text: gettext("People call our clinic all night.") },
    { y: 150, isPerson: false, text: gettext("What should it never answer?") },
    { y: 242, isPerson: true, text: gettext("Doses. That takes a vet.") },
  ];
}

/** The parts of the application. */
function parts(): Part[] {
  return [
    { x: 742, y: 102, color: "#ff7a4d", icon: "bi-chat-square-heart", label: gettext("Assistant") },
    { x: 836, y: 102, color: "#ffc24d", icon: "bi-database", label: gettext("Knowledge") },
    { x: 742, y: 196, color: "#73c991", icon: "bi-shield-check", label: gettext("Guardrails") },
    { x: 836, y: 196, color: "#4daafc", icon: "bi-globe2", label: gettext("Web page") },
  ];
}

export function Hero() {
  return (
    <svg
      className="smarter-app-builder-hero"
      viewBox="0 0 960 380"
      role="img"
      aria-label={gettext("A conversation flows through Smarter, and comes out as a complete application.")}
    >
      <defs>
        <linearGradient id="smarter-app-builder-loop" x1="0" x2="1">
          <stop offset="0" stopColor="#ff5733" />
          <stop offset="0.55" stopColor="#ff9d3c" />
          <stop offset="1" stopColor="#ffd04d" />
        </linearGradient>
        <radialGradient id="smarter-app-builder-glow">
          <stop offset="0" stopColor="#ff7a3c" stopOpacity="0.42" />
          <stop offset="1" stopColor="#ff7a3c" stopOpacity="0" />
        </radialGradient>
        <pattern id="smarter-app-builder-dots" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill="#ffffff" opacity="0.09" />
        </pattern>
        <filter id="smarter-app-builder-blur" x="-30%" y="-60%" width="160%" height="220%">
          <feGaussianBlur stdDeviation="11" />
        </filter>
      </defs>
      <rect width="960" height="380" fill="url(#smarter-app-builder-dots)" />
      <ellipse cx="480" cy="190" rx="330" ry="180" fill="url(#smarter-app-builder-glow)" />

      {/* what joins the conversation to the loop, and the loop to the application. */}
      <g className="smarter-app-builder-hero-flow" fill="none" strokeWidth="2">
        <path d="M232 92 C 262 92, 262 140, 288 146" stroke="#ff5733" />
        <path d="M232 184 H 268" stroke="#ff5733" />
        <path d="M232 276 C 262 276, 262 240, 288 234" stroke="#ff5733" />
        <path d="M676 146 C 700 140, 704 142, 728 142" stroke="#ffd04d" />
        <path d="M676 234 C 700 240, 704 236, 728 236" stroke="#ffd04d" />
      </g>

      <path
        d={LOOP}
        fill="none"
        stroke="#ff8a3c"
        strokeWidth="26"
        opacity="0.55"
        filter="url(#smarter-app-builder-blur)"
      />
      <path d={LOOP} fill="none" stroke="url(#smarter-app-builder-loop)" strokeWidth="24" strokeLinejoin="round" />
      <path d={LOOP} fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.35" />
      {SPARKS.map(({ delay, color }) => (
        <circle
          key={color}
          className="smarter-app-builder-hero-spark"
          r="6"
          fill={color}
          style={{ offsetPath: `path("${LOOP}")`, animationDelay: `${delay}s` }}
        />
      ))}

      {bubbles().map(({ y, isPerson, text }) => (
        <foreignObject key={y} x={isPerson ? 14 : 34} y={y} width="198" height="72">
          <div className={`smarter-app-builder-hero-bubble${isPerson ? " smarter-app-builder-hero-person" : ""}`}>
            {text}
          </div>
        </foreignObject>
      ))}

      {/* the application's window, with its parts. */}
      <rect x="728" y="54" width="204" height="246" rx="14" fill="#1b1d20" stroke="#45484d" />
      <path d="M728 86 H932" stroke="#45484d" />
      <circle cx="746" cy="70" r="4" fill="#ff5f57" />
      <circle cx="760" cy="70" r="4" fill="#febc2e" />
      <circle cx="774" cy="70" r="4" fill="#28c840" />
      {parts().map(({ x, y, color, icon, label }, index) => (
        <foreignObject key={icon} x={x} y={y} width="82" height="82">
          <div
            className="smarter-app-builder-hero-part"
            style={{ borderColor: color, animationDelay: `${0.35 + index * 0.25}s` }}
          >
            <i className={`bi ${icon}`} style={{ color }} aria-hidden="true" />
            {label}
          </div>
        </foreignObject>
      ))}

      <g className="smarter-app-builder-hero-captions" textAnchor="middle">
        <text x="118" y="350">
          {gettext("Your words")}
        </text>
        <text x="480" y="350">
          {gettext("App Builder")}
        </text>
        <text x="830" y="350">
          {gettext("Your app")}
        </text>
      </g>
    </svg>
  );
}
