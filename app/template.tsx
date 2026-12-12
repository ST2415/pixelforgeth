// A template remounts on every page change, so the "scene" animation plays each time.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="pf-scene">{children}</div>;
}
