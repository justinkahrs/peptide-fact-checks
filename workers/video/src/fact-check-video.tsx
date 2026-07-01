import {AbsoluteFill, Easing, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig} from "remotion";
import {z} from "zod";

export const FactCheckVideoSchema = z.object({
  brandName: z.string(),
  peptideName: z.string(),
  claim: z.string(),
  verdict: z.string(),
  grade: z.string(),
  caveat: z.string(),
  source: z.string(),
  cta: z.string(),
});

type FactCheckVideoProps = z.infer<typeof FactCheckVideoSchema>;

const clamp = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

const gradeColor = (grade: string) => {
  if (grade === "A" || grade === "B") return "#2f6f55";
  if (grade === "C") return "#9a6a1f";
  if (grade === "D") return "#5a625c";
  return "#8a2d2d";
};

const KineticLine = ({text, delay = 0}: {text: string; delay?: number}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const localFrame = Math.max(frame - delay, 0);
  const reveal = interpolate(localFrame, [0, 0.75 * fps], [0, 1], clamp);

  return (
    <div
      style={{
        opacity: reveal,
        transform: `translateY(${interpolate(reveal, [0, 1], [42, 0])}px)`,
      }}
    >
      {text}
    </div>
  );
};

const EvidenceMeter = ({grade}: {grade: string}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const progress = spring({
    frame,
    fps,
    durationInFrames: fps,
    config: {damping: 200},
  });

  return (
    <div style={{marginTop: 48}}>
      <div style={{display: "flex", justifyContent: "space-between", fontSize: 28, color: "#66706a"}}>
        <span>Evidence grade</span>
        <span>{grade}</span>
      </div>
      <div style={{height: 16, marginTop: 18, background: "#e6ebe4", overflow: "hidden"}}>
        <div
          style={{
            height: "100%",
            width: `${interpolate(progress, [0, 1], [0, grade === "A" ? 96 : grade === "B" ? 78 : grade === "C" ? 56 : 34])}%`,
            background: gradeColor(grade),
          }}
        />
      </div>
    </div>
  );
};

export const FactCheckVideo = (props: FactCheckVideoProps) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const gradeTone = gradeColor(props.grade);
  const slowPan = interpolate(frame, [0, durationInFrames], [0, -140], clamp);
  const outro = interpolate(frame, [durationInFrames - 2.5 * fps, durationInFrames - fps], [0, 1], clamp);

  return (
    <AbsoluteFill
      style={{
        background: "#f7f8f4",
        color: "#161a18",
        fontFamily:
          "Geist, Satoshi, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(22,26,24,0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(22,26,24,0.055) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          transform: `translateY(${slowPan}px)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: -120,
          top: 220,
          width: 420,
          height: 1120,
          background: "#dbe9df",
          transform: `rotate(-8deg) translateX(${interpolate(frame, [0, durationInFrames], [0, 80])}px)`,
        }}
      />
      <div style={{position: "absolute", inset: 72, border: "2px solid #dfe5df"}} />

      <Sequence from={0} durationInFrames={7 * fps} premountFor={fps}>
        <div style={{position: "absolute", inset: 112}}>
          <div style={{display: "flex", justifyContent: "space-between", alignItems: "center"}}>
            <div style={{fontSize: 30, letterSpacing: 4, textTransform: "uppercase", color: "#2f6f55"}}>
              {props.brandName}
            </div>
            <div style={{border: `3px solid ${gradeTone}`, padding: "18px 24px", fontSize: 52, fontWeight: 800}}>
              {props.grade}
            </div>
          </div>
          <div style={{marginTop: 220, fontSize: 86, lineHeight: 0.98, fontWeight: 760, letterSpacing: -3}}>
            <KineticLine text={`Is ${props.peptideName}`} />
            <KineticLine text="actually supported?" delay={12} />
          </div>
          <div style={{marginTop: 52, maxWidth: 790, fontSize: 34, lineHeight: 1.35, color: "#4f5a54"}}>
            <KineticLine text={props.claim} delay={24} />
          </div>
        </div>
      </Sequence>

      <Sequence from={7 * fps} durationInFrames={10 * fps} premountFor={fps}>
        <div style={{position: "absolute", inset: 112}}>
          <div style={{fontSize: 30, letterSpacing: 4, textTransform: "uppercase", color: "#66706a"}}>
            Evidence check
          </div>
          <div style={{marginTop: 120, fontSize: 72, lineHeight: 1.05, fontWeight: 750, letterSpacing: -2}}>
            <KineticLine text={props.verdict} />
          </div>
          <EvidenceMeter grade={props.grade} />
          <div style={{marginTop: 92, borderTop: "2px solid #dfe5df", paddingTop: 42, fontSize: 34, lineHeight: 1.45, color: "#4f5a54"}}>
            <KineticLine text={props.caveat} delay={10} />
          </div>
        </div>
      </Sequence>

      <Sequence from={17 * fps} durationInFrames={9 * fps} premountFor={fps}>
        <div style={{position: "absolute", inset: 112}}>
          <div style={{fontSize: 30, letterSpacing: 4, textTransform: "uppercase", color: "#66706a"}}>
            Source-grounded
          </div>
          <div
            style={{
              marginTop: 132,
              border: "2px solid #dfe5df",
              background: "rgba(255,255,255,0.86)",
              padding: 48,
            }}
          >
            <div style={{fontSize: 30, color: "#66706a"}}>Primary source</div>
            <div style={{marginTop: 24, fontSize: 58, lineHeight: 1.05, fontWeight: 720, letterSpacing: -1}}>
              {props.source}
            </div>
          </div>
          <div style={{marginTop: 72, fontSize: 40, lineHeight: 1.32, color: "#4f5a54"}}>
            No dosing guidance. No self-administration instructions. No fake certainty.
          </div>
        </div>
      </Sequence>

      <Sequence from={26 * fps} durationInFrames={4 * fps} premountFor={fps}>
        <div
          style={{
            position: "absolute",
            inset: 112,
            opacity: interpolate(outro, [0, 1], [1, 0.2], {
              easing: Easing.inOut(Easing.quad),
              ...clamp,
            }),
          }}
        >
          <div style={{fontSize: 92, lineHeight: 0.96, fontWeight: 780, letterSpacing: -3}}>
            {props.cta}
          </div>
          <div style={{marginTop: 58, fontSize: 34, color: "#66706a"}}>
            peptidefactchecks.com
          </div>
        </div>
      </Sequence>
    </AbsoluteFill>
  );
};

