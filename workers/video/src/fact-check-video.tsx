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
  hook: z.string().optional(),
  claimQuestion: z.string().optional(),
  verdictLabel: z.string().optional(),
  verdictSummary: z.string().optional(),
  verdictDetail: z.string().optional(),
  evidenceTakeaway: z.string().optional(),
  gradeLine: z.string().optional(),
  sourceLabel: z.string().optional(),
  sourceDetail: z.string().optional(),
  sourcePreview: z.string().optional(),
  safetyLine: z.string().optional(),
  finalTakeaway: z.string().optional(),
  claimUrl: z.string().url().optional(),
});

type FactCheckVideoProps = z.infer<typeof FactCheckVideoSchema>;

const clamp = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

const palette = {
  ink: "#111414",
  offWhite: "#f5f2ea",
  paper: "#fffdfa",
  muted: "#626a66",
  line: "#d8d5ca",
  green: "#20684d",
  amber: "#b46d14",
  red: "#9d2f25",
  blue: "#244d7c",
  graphite: "#252827",
};

const clean = (value: string | null | undefined, fallback = "") =>
  String(value ?? fallback)
    .replace(/\s+/g, " ")
    .trim();

const gradeColor = (grade: string) => {
  if (grade === "A" || grade === "B") return palette.green;
  if (grade === "C") return palette.amber;
  if (grade === "D" || grade === "R") return palette.blue;
  return palette.red;
};

const gradeWidth = (grade: string) => {
  if (grade === "A") return 94;
  if (grade === "B") return 78;
  if (grade === "C") return 58;
  if (grade === "D" || grade === "R") return 36;
  return 18;
};

const textSize = (value: string, large: number, medium: number, small: number, extraSmall = small) => {
  const length = clean(value).length;
  if (length > 220) return extraSmall;
  if (length > 138) return small;
  if (length > 82) return medium;
  return large;
};

const local = (frame: number, from: number) => Math.max(frame - from, 0);

const rise = (frame: number, from: number, fps: number, distance = 34) => {
  const p = interpolate(local(frame, from), [0, 0.55 * fps], [0, 1], {
    easing: Easing.out(Easing.cubic),
    ...clamp,
  });
  return {
    opacity: p,
    transform: `translateY(${interpolate(p, [0, 1], [distance, 0])}px)`,
  };
};

const draw = (frame: number, from: number, fps: number) =>
  interpolate(local(frame, from), [0, 0.7 * fps], [0, 1], {
    easing: Easing.out(Easing.cubic),
    ...clamp,
  });

const formatVerdict = (value: string) => clean(value).replaceAll("_", " ");

const SceneLabel = ({children, tone = palette.muted}: {children: string; tone?: string}) => (
  <div
    style={{
      color: tone,
      fontSize: 27,
      fontWeight: 780,
      textTransform: "uppercase",
      letterSpacing: 0,
    }}
  >
    {children}
  </div>
);

const GradeMark = ({grade}: {grade: string}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const tone = gradeColor(grade);
  const stamp = spring({
    frame: frame - 8,
    fps,
    config: {damping: 95, stiffness: 140, mass: 0.72},
  });
  const circle = draw(frame, 15, fps);
  const underline = draw(frame, 24, fps);
  const lean = interpolate(stamp, [0, 1], [-22, -9], clamp);

  return (
    <div
      style={{
        position: "relative",
        width: 172,
        height: 136,
        transform: `rotate(${lean}deg) scale(${interpolate(stamp, [0, 1], [1.28, 1], clamp)})`,
        opacity: interpolate(frame, [5, 14], [0, 1], clamp),
        filter: "drop-shadow(0 12px 0 rgba(17,20,20,0.08))",
      }}
    >
      <svg width="172" height="136" viewBox="0 0 172 136" style={{position: "absolute", inset: 0}}>
        <ellipse
          cx="86"
          cy="68"
          rx="70"
          ry="48"
          pathLength={1}
          fill="rgba(255,253,250,0.58)"
          stroke={tone}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={1}
          strokeDashoffset={1 - circle}
        />
        <path
          d="M42 105 C70 118, 110 119, 134 103"
          pathLength={1}
          fill="none"
          stroke={tone}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={1}
          strokeDashoffset={1 - underline}
        />
      </svg>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: tone,
          fontFamily: "Marker Felt, Bradley Hand, Chalkboard SE, Comic Sans MS, cursive",
          fontSize: 88,
          fontWeight: 900,
          lineHeight: 1,
        }}
      >
        {grade}
      </div>
    </div>
  );
};

const BrandBar = ({grade, brandName}: {grade: string; brandName: string}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const tone = gradeColor(grade);
  const slide = interpolate(frame, [0, 0.8 * fps], [-44, 0], {
    easing: Easing.out(Easing.cubic),
    ...clamp,
  });

  return (
    <div
      style={{
        position: "absolute",
        left: 92,
        right: 92,
        top: 142,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        transform: `translateY(${slide}px)`,
      }}
    >
      <div style={{display: "flex", alignItems: "center", gap: 18}}>
        <div style={{width: 15, height: 50, background: tone}} />
        <div style={{fontSize: 29, fontWeight: 820, color: palette.ink}}>{brandName}</div>
      </div>
      <GradeMark grade={grade} />
    </div>
  );
};

const Footer = ({claimUrl}: {claimUrl: string | undefined}) => (
  <div
    style={{
      position: "absolute",
      left: 92,
      right: 92,
      bottom: 360,
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      borderTop: `2px solid ${palette.line}`,
      paddingTop: 22,
      color: palette.muted,
      fontSize: 24,
      fontWeight: 660,
    }}
  >
    <span>Evidence, context, sources</span>
    <span>{claimUrl ? claimUrl.replace(/^https?:\/\//, "") : "peptidefactchecks.com"}</span>
  </div>
);

const EvidenceMeter = ({grade, detail}: {grade: string; detail: string}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const tone = gradeColor(grade);
  const progress = spring({
    frame: frame - 12,
    fps,
    durationInFrames: 0.95 * fps,
    config: {damping: 180, stiffness: 120},
  });

  return (
    <div style={{marginTop: 46}}>
      <div style={{display: "flex", justifyContent: "space-between", fontSize: 29, color: palette.muted}}>
        <span>Evidence strength</span>
        <span>Grade {grade}</span>
      </div>
      <div style={{height: 22, marginTop: 18, background: "#e5e0d3", overflow: "hidden"}}>
        <div
          style={{
            height: "100%",
            width: `${interpolate(progress, [0, 1], [0, gradeWidth(grade)])}%`,
            background: tone,
          }}
        />
      </div>
      <div
        style={{
          marginTop: 34,
          padding: "30px 34px",
          background: palette.paper,
          borderLeft: `10px solid ${tone}`,
          boxShadow: "0 14px 0 rgba(17,20,20,0.07)",
          fontSize: textSize(detail, 35, 32, 29, 27),
          lineHeight: 1.27,
          fontWeight: 650,
          color: palette.graphite,
          ...rise(frame, 34, fps),
        }}
      >
        {detail}
      </div>
    </div>
  );
};

export const FactCheckVideo = (props: FactCheckVideoProps) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const tone = gradeColor(props.grade);
  const hook = clean(props.hook, `${props.peptideName} claims need receipts.`);
  const claim = clean(props.claim);
  const claimQuestion = clean(
    props.claimQuestion,
    `So what does that mean? The real question is whether the exact claim matches the evidence.`,
  );
  const verdictLabel = clean(props.verdictLabel, formatVerdict(props.verdict));
  const verdictSummary = clean(props.verdictSummary, props.caveat);
  const verdictDetail = clean(props.verdictDetail, props.evidenceTakeaway || props.caveat);
  const sourceLabel = clean(props.sourceLabel, props.source);
  const sourcePreview = clean(props.sourcePreview, props.sourceDetail || props.caveat);
  const safetyLine = clean(props.safetyLine, "This is source context, not personal medical advice.");
  const finalTakeaway = clean(
    props.finalTakeaway,
    `${props.peptideName}: read the source trail, keep the claim narrow, and use evidence to make more informed decisions.`,
  );
  const cta = clean(props.cta, "Read the sources before you share the claim");
  const slowPan = interpolate(frame, [0, durationInFrames], [0, -110], clamp);
  const rail = interpolate(frame, [0, durationInFrames], [-130, 112], clamp);

  return (
    <AbsoluteFill
      style={{
        background: palette.offWhite,
        color: palette.ink,
        fontFamily:
          "Inter, Geist, Satoshi, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(17,20,20,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(17,20,20,0.06) 1px, transparent 1px)",
          backgroundSize: "80px 80px",
          transform: `translateY(${slowPan}px)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: 0,
          width: 32,
          background: tone,
          transform: `translateY(${rail}px)`,
        }}
      />
      <div style={{position: "absolute", inset: 58, border: `2px solid ${palette.line}`}} />
      <BrandBar brandName={props.brandName} grade={props.grade} />

      <Sequence from={0} durationInFrames={8 * fps} premountFor={fps}>
        <div style={{position: "absolute", left: 96, right: 96, top: 344}}>
          <div style={rise(frame, 4, fps)}>
            <SceneLabel tone={tone}>The claim people are repeating</SceneLabel>
          </div>
          <div
            style={{
              marginTop: 74,
              fontSize: textSize(hook, 84, 72, 62, 56),
              lineHeight: 0.99,
              fontWeight: 900,
              letterSpacing: 0,
              maxWidth: 880,
              ...rise(frame, 12, fps),
            }}
          >
            {hook}
          </div>
          <div
            style={{
              marginTop: 50,
              padding: "28px 32px",
              background: palette.paper,
              borderLeft: `12px solid ${tone}`,
              boxShadow: "0 14px 0 rgba(17,20,20,0.08)",
              fontSize: textSize(claim, 32, 29, 26, 24),
              lineHeight: 1.28,
              fontWeight: 690,
              color: palette.ink,
              ...rise(frame, 23, fps),
            }}
          >
            Claim: {claim}
          </div>
          <div
            style={{
              marginTop: 42,
              fontSize: textSize(claimQuestion, 45, 39, 34, 31),
              lineHeight: 1.16,
              fontWeight: 760,
              maxWidth: 870,
              color: palette.graphite,
              ...rise(frame, 34, fps),
            }}
          >
            {claimQuestion}
          </div>
        </div>
      </Sequence>

      <Sequence from={8 * fps} durationInFrames={8 * fps} premountFor={fps}>
        <div style={{position: "absolute", left: 96, right: 96, top: 350}}>
          <div style={rise(frame, 8 * fps + 3, fps)}>
            <SceneLabel tone={palette.muted}>The bottom line</SceneLabel>
          </div>
          <div
            style={{
              marginTop: 72,
              fontSize: textSize(verdictLabel, 98, 84, 74, 66),
              lineHeight: 0.96,
              fontWeight: 940,
              letterSpacing: 0,
              color: tone,
              maxWidth: 900,
              ...rise(frame, 8 * fps + 11, fps),
            }}
          >
            {verdictLabel}
          </div>
          <div
            style={{
              marginTop: 42,
              fontSize: textSize(verdictSummary, 44, 39, 34, 31),
              lineHeight: 1.18,
              fontWeight: 720,
              maxWidth: 870,
              ...rise(frame, 8 * fps + 22, fps),
            }}
          >
            {verdictSummary}
          </div>
          <EvidenceMeter grade={props.grade} detail={verdictDetail} />
        </div>
      </Sequence>

      <Sequence from={16 * fps} durationInFrames={8 * fps} premountFor={fps}>
        <div style={{position: "absolute", left: 96, right: 96, top: 350}}>
          <div style={rise(frame, 16 * fps + 2, fps)}>
            <SceneLabel tone={palette.muted}>What the source actually says</SceneLabel>
          </div>
          <div
            style={{
              marginTop: 72,
              background: palette.ink,
              color: palette.paper,
              padding: "50px 48px 48px",
              boxShadow: `-18px 18px 0 ${tone}`,
              transform: `scale(${interpolate(draw(frame, 16 * fps + 8, fps), [0, 1], [0.96, 1])})`,
              opacity: draw(frame, 16 * fps + 8, fps),
            }}
          >
            <div style={{fontSize: textSize(sourceLabel, 50, 43, 36, 32), lineHeight: 1.08, fontWeight: 880}}>
              {sourceLabel}
            </div>
            <div
              style={{
                marginTop: 32,
                fontSize: textSize(sourcePreview, 34, 31, 28, 25),
                lineHeight: 1.28,
                fontWeight: 580,
                color: "#dce2dd",
              }}
            >
              {sourcePreview}
            </div>
          </div>
        </div>
      </Sequence>

      <Sequence from={24 * fps} durationInFrames={6 * fps} premountFor={fps}>
        <div style={{position: "absolute", left: 96, right: 96, top: 382}}>
          <div
            style={{
              fontSize: textSize(cta, 82, 72, 62, 56),
              lineHeight: 0.99,
              fontWeight: 940,
              letterSpacing: 0,
              color: palette.ink,
              opacity: interpolate(frame, [24 * fps, 24.5 * fps], [0, 1], clamp),
              transform: `translateY(${interpolate(frame, [24 * fps, 24.5 * fps], [42, 0], clamp)}px)`,
            }}
          >
            {cta}
          </div>
          <div
            style={{
              marginTop: 44,
              width: `${interpolate(frame, [24.35 * fps, 25.15 * fps], [0, 100], clamp)}%`,
              height: 16,
              background: tone,
            }}
          />
          <div
            style={{
              marginTop: 46,
              padding: "36px 38px",
              background: palette.paper,
              borderTop: `9px solid ${tone}`,
              boxShadow: "0 16px 0 rgba(17,20,20,0.08)",
              fontSize: textSize(finalTakeaway, 38, 34, 30, 27),
              lineHeight: 1.25,
              color: palette.graphite,
              fontWeight: 690,
              opacity: interpolate(frame, [24.55 * fps, 25.2 * fps], [0, 1], clamp),
            }}
          >
            {finalTakeaway}
          </div>
          <div
            style={{
              marginTop: 32,
              fontSize: 30,
              lineHeight: 1.24,
              color: palette.muted,
              fontWeight: 680,
              opacity: interpolate(frame, [25 * fps, 25.6 * fps], [0, 1], clamp),
            }}
          >
            {safetyLine}
          </div>
        </div>
      </Sequence>

      <Footer claimUrl={props.claimUrl} />
    </AbsoluteFill>
  );
};
