import type { PuppetId } from "@/lib/babel";

<<<<<<< HEAD
export type RigMotionState =
  | "idle"
  | "walking"
  | "wave"
  | "tilt"
  | "jump"
  | "celebrate";
=======
export type RigMotionState = "idle" | "walking" | "wave" | "tilt" | "jump";
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11

interface PuppetAvatarProps {
  puppet: PuppetId;
  accentColor?: string;
  size?: number;
  className?: string;
}

export function PuppetAvatar({
  puppet,
  accentColor = "var(--noir-gold)",
  size = 64,
  className,
}: PuppetAvatarProps) {
  return (
    <svg
      viewBox="0 0 90 142"
      width={size}
      height={Math.round(size * 1.56)}
      className={className}
      aria-hidden="true"
    >
      <PuppetFigure puppet={puppet} accentColor={accentColor} motionState="idle" />
    </svg>
  );
}

<<<<<<< HEAD
export function PuppetHeadAvatar({
  puppet,
  accentColor = "var(--noir-gold)",
  size = 30,
  className,
}: PuppetAvatarProps) {
  return (
    <svg
      viewBox="18 0 54 46"
      width={size}
      height={Math.round(size * 0.85)}
      className={className}
      aria-hidden="true"
    >
      <g strokeLinecap="round" strokeLinejoin="round">
        <HeadByPuppet puppet={puppet} accentColor={accentColor} />
      </g>
    </svg>
  );
}

export function CelebratingPuppetAvatar({
  puppet,
  accentColor = "var(--noir-gold)",
  size = 160,
  className,
}: PuppetAvatarProps) {
  return (
    <svg
      viewBox="-22 -28 134 178"
      width={size}
      height={Math.round(size * 1.33)}
      className={className}
      aria-hidden="true"
    >
      <PuppetFigure puppet={puppet} accentColor={accentColor} motionState="celebrate" />
    </svg>
  );
}

=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
interface PuppetFigureProps {
  puppet: PuppetId;
  accentColor?: string;
  motionState?: RigMotionState;
  facing?: "left" | "right";
  phaseOffsetSec?: number;
}

const INK_STROKE = "var(--foreground)";
const BODY_FILL = "var(--background)";

/**
 * Articulated Plug-&-Play-inspired hand-drawn ink figure on a dark ground.
 * Every limb pivots from its anatomical joint via nested translate(<pivot>) groups
 * so walking, breathing, and gestures stay fluid and grounded across browsers.
 */
export function PuppetFigure({
  puppet,
  accentColor = "var(--noir-gold)",
  motionState = "idle",
  facing = "right",
  phaseOffsetSec = 0,
}: PuppetFigureProps) {
  const delayStyle =
    motionState === "idle" && phaseOffsetSec > 0
      ? { animationDelay: `-${phaseOffsetSec.toFixed(2)}s` }
      : undefined;

  const flipTransform = facing === "left" ? "translate(90, 0) scale(-1, 1)" : undefined;

  return (
    <g
      className={`rig-state-${motionState}`}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Signature Plug-&-Play grounded ink floor smear */}
      <g transform="translate(45, 133)">
        <g className="rig-shadow" style={{ transformOrigin: "0 0" }}>
          <path
            d="M -32 1 C -21 -2.5, 16 -2.2, 33 0.6 C 24 4.2, -18 4.4, -32 1 Z"
            fill="var(--foreground)"
            fillOpacity="0.16"
          />
          <path
            d="M -22 0.8 C -11 -1, 11 -0.8, 22 0.8"
            fill="none"
            stroke="var(--foreground)"
            strokeOpacity="0.38"
            strokeWidth="2.2"
          />
        </g>
      </g>

      <g transform={flipTransform}>
        <g className="rig-root">
          {/* Articulated Legs */}
          <g transform="translate(45, 132)">
            <g className="rig-legs" style={{ transformOrigin: "0 0" }}>
              <g transform="translate(-45, -132)">
                {/* Left Leg (back hip) */}
                <g transform="translate(38, 82)">
                  <g className="rig-leg-l" style={{ transformOrigin: "0 0" }}>
                    <path
                      d="M -4 -1 C -5 9, -4.5 17, -3 25 L 3.8 25 C 4.5 16, 4.8 8, 4 -1 Z"
                      fill={BODY_FILL}
                      stroke={INK_STROKE}
                      strokeWidth="2.1"
                    />
                    <path d="M -2.2 22 Q 0.4 23.8 2.8 22" fill="none" stroke={INK_STROKE} strokeWidth="1.2" opacity="0.65" />
                    {/* Left Shin & Foot */}
                    <g transform="translate(0, 24)">
                      <g className="rig-shin-l" style={{ transformOrigin: "0 0" }}>
                        <path
                          d="M -3 0 C -3.4 9, -2.5 18, -1.8 24.5 L -4.2 26.2 C -4.6 27.6, 2.2 27.8, 4.6 26.8 C 5.8 26.1, 3.2 24.6, 2.2 24 C 2.4 17, 3.2 8, 3.4 0 Z"
                          fill={BODY_FILL}
                          stroke={INK_STROKE}
                          strokeWidth="2.1"
                        />
                      </g>
                    </g>
                  </g>
                </g>

                {/* Right Leg (front hip) */}
                <g transform="translate(52, 82)">
                  <g className="rig-leg-r" style={{ transformOrigin: "0 0" }}>
                    <path
                      d="M -4 -1 C -4.6 9, -4 17, -3.2 25 L 3.4 25 C 4.8 16, 5.2 8, 4.2 -1 Z"
                      fill={BODY_FILL}
                      stroke={INK_STROKE}
                      strokeWidth="2.1"
                    />
                    <path d="M -2.2 22 Q 0.4 23.8 2.6 22" fill="none" stroke={INK_STROKE} strokeWidth="1.2" opacity="0.65" />
                    {/* Right Shin & Foot */}
                    <g transform="translate(0, 24)">
                      <g className="rig-shin-r" style={{ transformOrigin: "0 0" }}>
                        <path
                          d="M -3.1 0 C -3.2 9, -2.2 18, -1.8 24.5 L -2.6 26.3 C -1.4 27.7, 5.6 27.7, 6.8 26.3 C 7.2 25.4, 4.2 24.4, 2.4 24 C 2.6 17, 3.5 8, 3.3 0 Z"
                          fill={BODY_FILL}
                          stroke={INK_STROKE}
                          strokeWidth="2.1"
                        />
                      </g>
                    </g>
                  </g>
                </g>
              </g>
            </g>
          </g>

          {/* Upper body pivoting gently at waist */}
          <g transform="translate(45, 83)">
            <g
              className="rig-upper"
              style={{ transformOrigin: "0 0", ...delayStyle }}
            >
              <g transform="translate(-45, -83)">
                {/* Left (Back) Arm */}
                <g transform="translate(31, 48)">
                  <g
                    className="rig-arm-l"
                    style={{ transformOrigin: "0 0", ...delayStyle }}
                  >
                    <path
                      d="M 1 -2 C -4.5 3, -6.8 13, -6.2 21 C -6.8 29, -5.8 36, -4.6 40.5 C -3.6 42.8, -0.5 42.2, 0.2 39.2 C 0.8 34, 0.6 27, 1.4 21 C 2.2 14, 3.6 7, 4.5 1 Z"
                      fill={BODY_FILL}
                      stroke={INK_STROKE}
                      strokeWidth="2.1"
                    />
                  </g>
                </g>

                {/* Slender Hand-Drawn Torso (character-tailored silhouette) */}
                <TorsoByPuppet puppet={puppet} accentColor={accentColor} />

                {/* Articulated Head & Neck */}
                <g transform="translate(45, 42)">
                  <g
                    className="rig-head"
                    style={{ transformOrigin: "0 0", ...delayStyle }}
                  >
                    <g transform="translate(-45, -42)">
                      <HeadByPuppet puppet={puppet} accentColor={accentColor} />
                    </g>
                  </g>
                </g>

                {/* Right (Front) Arm with Elbow Forearm Joint */}
                <g transform="translate(59, 48)">
                  <g
                    className="rig-arm-r"
                    style={{ transformOrigin: "0 0", ...delayStyle }}
                  >
                    {/* Upper arm */}
                    <path
                      d="M -3.5 0 C -2.8 7, -1.2 14, 0.4 20.5 L 5.8 19.6 C 6.4 11.5, 4.8 3, -0.2 -2 Z"
                      fill={BODY_FILL}
                      stroke={INK_STROKE}
                      strokeWidth="2.1"
                    />
                    {/* Forearm & hand pivoting at elbow */}
                    <g transform="translate(3.2, 19.5)">
                      <g className="rig-forearm-r" style={{ transformOrigin: "0 0" }}>
                        <path
                          d="M -2.6 0 C -2.4 7, -1.6 14.5, -0.5 19.8 C 0.4 22.8, 3.8 22.4, 4.2 19.2 C 4.5 14, 3.8 7, 2.8 0 Z"
                          fill={BODY_FILL}
                          stroke={INK_STROKE}
                          strokeWidth="2.1"
                        />
                        {puppet === "dama" && (
                          <g transform="translate(2.5, 19)">
                            <path
                              d="M 0 0 L 13 -7 A 14 14 0 0 1 11 9 Z"
                              fill={BODY_FILL}
                              stroke={accentColor}
                              strokeWidth="1.6"
                            />
                            <line x1="0" y1="0" x2="12" y2="1" stroke={INK_STROKE} strokeWidth="0.9" opacity="0.7" />
                          </g>
                        )}
                      </g>
                    </g>
                  </g>
                </g>
              </g>
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}

function TorsoByPuppet({
  puppet,
  accentColor,
}: {
  puppet: PuppetId;
  accentColor: string;
}) {
  if (puppet === "dama") {
    return (
      <g>
        <path
          d="M 32 45 C 36 42, 54 42, 58 45 C 60 54, 57 64, 59 83 C 62 92, 65 98, 66 102 C 52 104.5, 38 104.5, 24 102 C 25 97, 29 91, 31 83 C 33 64, 30 54, 32 45 Z"
          fill={BODY_FILL}
          stroke={INK_STROKE}
          strokeWidth="2.1"
        />
        <path d="M 38 45 Q 45 52 52 45" fill="none" stroke={accentColor} strokeWidth="1.8" />
        <path d="M 35 79 Q 45 81.5 55 79" fill="none" stroke={INK_STROKE} strokeWidth="1.2" opacity="0.55" />
      </g>
    );
  }

  if (puppet === "corvo") {
    return (
      <g>
        <path
          d="M 29 45 C 35 41.5, 55 41.5, 61 45 C 62.5 57, 60.5 71, 63 89 L 47 85 L 45 81 L 43 85 L 27 89 C 29.5 71, 27.5 57, 29 45 Z"
          fill={BODY_FILL}
          stroke={INK_STROKE}
          strokeWidth="2.1"
        />
        {/* Sketchy high lapel & accent clasp */}
        <path d="M 36 44 L 45 58 L 54 44" fill="none" stroke={INK_STROKE} strokeWidth="1.6" />
        <circle cx="45" cy="54" r="2.2" fill={accentColor} />
      </g>
    );
  }

  if (puppet === "relojoeiro") {
    return (
      <g>
        <path
          d="M 30 45 C 36 42, 54 42, 60 45 C 61 57, 58.5 71, 57.5 84 C 52 85.8, 38 85.8, 32.5 84 C 31.5 71, 29 57, 30 45 Z"
          fill={BODY_FILL}
          stroke={INK_STROKE}
          strokeWidth="2.1"
        />
        {/* Waistcoat line + hand-sketched gear ring */}
        <path d="M 39 44 L 45 55 L 51 44" fill="none" stroke={INK_STROKE} strokeWidth="1.4" />
        <line x1="45" y1="55" x2="45" y2="83" stroke={INK_STROKE} strokeWidth="1.2" opacity="0.65" />
        <circle cx="51.5" cy="65" r="4.2" fill="none" stroke={accentColor} strokeWidth="1.5" strokeDasharray="2.2 1.6" />
      </g>
    );
  }

<<<<<<< HEAD
=======
  if (puppet === "frankenstein") {
    return (
      <g>
        {/* Broad blocky coat with jagged hem */}
        <path
          d="M 27 45 C 34 41.5, 56 41.5, 63 45 L 62 85 L 54 83.5 L 49.5 86 L 41 83.8 L 35.5 86 L 28 84 Z"
          fill={BODY_FILL}
          stroke={INK_STROKE}
          strokeWidth="2.1"
        />
        {/* Subtle torso color wash & stitched jacket seam */}
        <path d="M 35 44 L 45 55 L 55 44" fill="none" stroke={INK_STROKE} strokeWidth="1.6" />
        <line x1="45" y1="55" x2="45" y2="84" stroke={INK_STROKE} strokeWidth="1.3" opacity="0.7" />
        <circle cx="45" cy="62" r="1.8" fill={accentColor} />
        <circle cx="45" cy="72" r="1.8" fill={accentColor} />
        {/* Chest stitched scar accent */}
        <path d="M 49 61 L 56 65" fill="none" stroke={accentColor} strokeWidth="1.5" />
        <path
          d="M 50.8 59.8 L 49.4 62.6 M 53.6 61.4 L 52.2 64.2 M 55.8 63.1 L 54.4 65.8"
          fill="none"
          stroke={accentColor}
          strokeWidth="1.2"
        />
      </g>
    );
  }

>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
  /* pierrot */
  return (
    <g>
      <path
        d="M 30 45 C 36 42, 54 42, 60 45 C 61.5 57, 59 71, 58 84 C 52 86, 38 86, 32 84 C 31 71, 28.5 57, 30 45 Z"
        fill={BODY_FILL}
        stroke={INK_STROKE}
        strokeWidth="2.1"
      />
      {/* Minimalist hand-drawn collar ruffle & ink dots */}
      <path
        d="M 31 45 Q 35 51 39 47 Q 45 52 51 47 Q 55 51 59 45"
        fill="none"
        stroke={accentColor}
        strokeWidth="1.8"
      />
      <circle cx="45" cy="60" r="2.1" fill={INK_STROKE} />
      <circle cx="45" cy="70" r="2.1" fill={INK_STROKE} />
    </g>
  );
}

function HeadByPuppet({
  puppet,
  accentColor,
}: {
  puppet: PuppetId;
  accentColor: string;
}) {
  if (puppet === "pierrot") {
    return (
      <g>
        {/* Neck */}
        <path d="M 41 37 L 41 43 M 49 37 L 49 43" stroke={INK_STROKE} strokeWidth="2" />
        {/* Organic head */}
        <path
          d="M 35 30 C 34.5 22, 55.5 22, 55 30 C 55.2 38, 49.5 40.5, 45 40.5 C 40.5 40.5, 34.8 38, 35 30 Z"
          fill={BODY_FILL}
          stroke={INK_STROKE}
          strokeWidth="2.1"
        />
        {/* Sketchy tilted cone hat */}
        <path
          d="M 34 25 L 43.5 3.5 L 55.5 25 C 49 23.5, 40 23.5, 34 25 Z"
          fill={BODY_FILL}
          stroke={INK_STROKE}
          strokeWidth="2.1"
        />
        <circle cx="43.5" cy="4.2" r="2.2" fill={accentColor} />
        {/* Minimalist face + teardrop */}
        <circle cx="42" cy="30.5" r="1.4" fill={INK_STROKE} />
        <circle cx="49.5" cy="30.5" r="1.4" fill={INK_STROKE} />
        <path d="M 49.5 33.4 C 50.8 35.3, 50.8 36.4, 49.5 36.8 C 48.2 36.4, 48.2 35.3, 49.5 33.4 Z" fill={accentColor} />
        <path d="M 43 36 Q 46 37.2 48.5 35.8" fill="none" stroke={INK_STROKE} strokeWidth="1.3" />
      </g>
    );
  }

  if (puppet === "corvo") {
    return (
      <g>
        <path d="M 41 37 L 41 43 M 49 37 L 49 43" stroke={INK_STROKE} strokeWidth="2" />
        {/* Bird-mask profile head */}
        <path
          d="M 36 31 C 35.5 22.5, 53 22, 54 29.5 L 67 34.5 L 53.5 37.5 C 51 40.5, 36.5 40, 36 31 Z"
          fill={BODY_FILL}
          stroke={INK_STROKE}
          strokeWidth="2.1"
        />
        <circle cx="48.5" cy="29.5" r="1.8" fill={accentColor} />
        {/* Crooked top hat */}
        <path
          d="M 31 24 L 58 22.5 M 36 23.5 L 34.5 7 L 53 6 L 52.5 22.8"
          fill={BODY_FILL}
          stroke={INK_STROKE}
          strokeWidth="2.1"
        />
        <line x1="35.6" y1="19.5" x2="52.6" y2="18.6" stroke={accentColor} strokeWidth="2.2" />
      </g>
    );
  }

  if (puppet === "dama") {
    return (
      <g>
        <path d="M 42 37 L 42 43 M 48 37 L 48 43" stroke={INK_STROKE} strokeWidth="2" />
        {/* Head */}
        <path
          d="M 36.5 30 C 36.5 22, 53.5 22, 53.5 30 C 53.5 37.5, 49.5 40.5, 45 40.5 C 40.5 40.5, 36.5 37.5, 36.5 30 Z"
          fill={BODY_FILL}
          stroke={INK_STROKE}
          strokeWidth="2.1"
        />
        {/* Wide minimalist noir brimmed hat */}
        <path
          d="M 22 24.5 Q 45 20.5 68 25.5 Q 45 27.5 22 24.5 Z"
          fill={BODY_FILL}
          stroke={INK_STROKE}
          strokeWidth="2"
        />
        <path
          d="M 35 23.5 C 36.5 14, 53.5 14, 55 23.5"
          fill={BODY_FILL}
          stroke={INK_STROKE}
          strokeWidth="2"
        />
        <line x1="35.5" y1="22" x2="54.5" y2="22" stroke={accentColor} strokeWidth="2" />
        {/* Delicate veil line & eyes */}
        <path d="M 36.5 27 Q 45 31 53.5 27" fill="none" stroke={INK_STROKE} strokeWidth="1" strokeDasharray="2 2" opacity="0.7" />
        <circle cx="42.2" cy="31" r="1.2" fill={INK_STROKE} />
        <circle cx="49" cy="31" r="1.2" fill={INK_STROKE} />
        <path d="M 43.5 36 Q 45.8 37 48 36" fill="none" stroke={accentColor} strokeWidth="1.5" />
      </g>
    );
  }

<<<<<<< HEAD
=======
  if (puppet === "frankenstein") {
    return (
      <g>
        {/* Thick neck */}
        <path d="M 39.5 36.5 L 39.5 43 M 50.5 36.5 L 50.5 43" stroke={INK_STROKE} strokeWidth="2.1" />
        {/* Classic neck bolts */}
        <line x1="34" y1="39.2" x2="39.5" y2="39.2" stroke={accentColor} strokeWidth="2.2" />
        <rect
          x="31.8"
          y="36.8"
          width="2.6"
          height="4.8"
          rx="0.6"
          fill={accentColor}
          stroke={INK_STROKE}
          strokeWidth="1.1"
        />
        <line x1="50.5" y1="39.2" x2="56" y2="39.2" stroke={accentColor} strokeWidth="2.2" />
        <rect
          x="55.6"
          y="36.8"
          width="2.6"
          height="4.8"
          rx="0.6"
          fill={accentColor}
          stroke={INK_STROKE}
          strokeWidth="1.1"
        />
        {/* Classic flat-top square monster head */}
        <path
          d="M 33.5 14 L 56.5 14 L 55.5 36.5 C 54 39.8, 36 39.8, 34.5 36.5 Z"
          fill={BODY_FILL}
          stroke={INK_STROKE}
          strokeWidth="2.1"
        />
        {/* Subtle green/accent skin tint */}
        <path
          d="M 34.5 19 L 55.5 19 L 54.6 35.8 C 53.3 38.6, 36.7 38.6, 35.4 35.8 Z"
          fill={accentColor}
          fillOpacity="0.18"
        />
        {/* Jagged classic bangs hairline */}
        <path
          d="M 33.8 18.8 L 37.5 16.4 L 41 19.6 L 45.2 16 L 49.5 19.6 L 53 16.4 L 56.2 18.8"
          fill="none"
          stroke={INK_STROKE}
          strokeWidth="1.8"
        />
        {/* Stitched forehead scar */}
        <path d="M 36.8 21.2 L 43 24.4" fill="none" stroke={accentColor} strokeWidth="1.6" />
        <path
          d="M 38.4 20 L 37.2 22.8 M 40.8 21.2 L 39.6 24 M 42.8 22.4 L 41.6 25"
          fill="none"
          stroke={accentColor}
          strokeWidth="1.2"
        />
        {/* Heavy brow ridge & sunken eyes */}
        <path d="M 37.8 25.8 Q 45 27.2 52.2 25.8" fill="none" stroke={INK_STROKE} strokeWidth="1.9" />
        <circle cx="41" cy="29.2" r="1.4" fill={INK_STROKE} />
        <circle cx="49" cy="29.2" r="1.4" fill={INK_STROKE} />
        {/* Stitched grim mouth */}
        <path d="M 39.5 34.6 L 50.5 34.6" fill="none" stroke={INK_STROKE} strokeWidth="1.5" />
        <path
          d="M 42 33.4 L 42 35.8 M 45 33.4 L 45 35.8 M 48 33.4 L 48 35.8"
          fill="none"
          stroke={accentColor}
          strokeWidth="1.15"
        />
      </g>
    );
  }

>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
  /* relojoeiro */
  return (
    <g>
      <path d="M 41 37 L 41 43 M 49 37 L 49 43" stroke={INK_STROKE} strokeWidth="2" />
      <path
        d="M 35 30.5 C 35 22, 55 22, 55 30.5 C 55 38, 50 40.5, 45 40.5 C 40 40.5, 35 38, 35 30.5 Z"
        fill={BODY_FILL}
        stroke={INK_STROKE}
        strokeWidth="2.1"
      />
      {/* Bowler hat */}
      <path
        d="M 35.5 24 C 35.5 11.5, 54.5 11.5, 54.5 24"
        fill={BODY_FILL}
        stroke={INK_STROKE}
        strokeWidth="2.1"
      />
      <path d="M 30 24.5 Q 45 22.8 60 24.5" fill="none" stroke={INK_STROKE} strokeWidth="2.2" />
      <line x1="36" y1="22" x2="54" y2="22" stroke={accentColor} strokeWidth="2" />
      {/* Eye, monocle & chain */}
      <circle cx="41.5" cy="30.5" r="1.3" fill={INK_STROKE} />
      <circle cx="49.5" cy="30.5" r="3.4" fill="none" stroke={accentColor} strokeWidth="1.7" />
      <path d="M 52.8 32 Q 55 37 54 43" fill="none" stroke={accentColor} strokeWidth="1" opacity="0.8" />
      <path d="M 40.5 35.8 Q 43 34 45.5 35.6 Q 48 34 50.5 35.8" fill="none" stroke={INK_STROKE} strokeWidth="1.5" />
    </g>
  );
}