import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Arij's mark (from "Frame 2147217096.svg", cropped to the four shapes), fixed top-left.
 * Its center sits near LOGO_CENTER (32px), where the intro triangle lands; as the
 * triangle blurs out at the end of the handoff, the mark sharpens in from blur.
 */
export function SiteLogo({ visible }: { visible: boolean }) {
  return (
    <Link
      href="/"
      aria-label="Arij Ben Hammadi, home"
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      className={cn(
        "site-header-item fixed top-3 left-4 z-30 block rounded-sm p-2 mix-blend-difference transition-[opacity,filter,scale] duration-500 ease-out motion-reduce:transition-opacity sm:top-4 sm:left-8",
        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white",
        visible
          ? "scale-100 opacity-100 blur-none"
          : "pointer-events-none scale-90 opacity-0 blur-sm",
      )}
    >
      <LogoMark className="h-7 w-auto fill-white" />
    </Link>
  );
}

/** The mark's four shapes (SVG path data, in LOGO_VIEWBOX), shared with the hero's particle cube */
export const LOGO_VIEWBOX = [2020, 838, 2928, 3440] as const;
export const LOGO_PATHS: readonly string[] = [
  "M2113.78 843.111C2200.93 840.85 2289.89 842.758 2377.25 842.654C2677.14 842.301 2977.05 843.141 3276.95 842.5C3334.43 839.407 3386.51 863.728 3381.17 937.974C3352.12 1342.45 3205.1 1686.57 2938.44 1966.16C2806.57 2100.26 2630.63 2220.25 2461.17 2282.77C2373.89 2314.96 2142.26 2381.09 2056.64 2352.86C2039.75 2335.88 2025.63 2312.21 2024.97 2286.69C2023.45 2227.36 2024.17 2165.12 2024.17 2105.76L2024.18 1735.9L2024.22 1209.45C2024.23 1119.15 2023.68 1028.77 2024.73 938.487C2025.63 860.276 2047.4 847.87 2113.78 843.111Z",
  "M2087.4 2528.31C2188.18 2519.94 2397.18 2577.8 2499.12 2611.69C2525.2 2620.36 2633.36 2672.39 2661 2687.43C3033.14 2889.7 3319.25 3256.24 3454.99 3704.64C3481.58 3790.28 3557.48 4152.08 3526.96 4221.48C3515.86 4246.73 3495.22 4261.2 3472.51 4269.54C3444.31 4276.05 3352.36 4273.54 3317.16 4273.44L3025.83 4273.25L2419.39 4273.31C2319.13 4273.35 2218.81 4273.8 2118.56 4273.28C2085.35 4273.41 2036.54 4259.17 2030.57 4214.1C2021.06 4142.32 2024.67 4060.19 2024.69 3987.22L2024.82 3592.07L2024.72 2956.94C2024.64 2846.04 2023.97 2734.31 2025.33 2623.39C2025.91 2576.06 2046.14 2539.46 2087.4 2528.31Z",
  "M4881.61 4273.18C4780.83 4281.56 4571.83 4223.69 4469.9 4189.8C4443.81 4181.14 4335.66 4129.1 4308.01 4114.06C3935.87 3911.8 3649.77 3545.26 3514.02 3096.85C3487.44 3011.22 3411.53 2649.41 3442.05 2580.02C3453.15 2554.76 3473.8 2540.29 3496.5 2531.95C3524.71 2525.44 3616.65 2527.95 3651.86 2528.05L3943.18 2528.24L4549.62 2528.18C4649.88 2528.15 4750.2 2527.7 4850.46 2528.21C4883.67 2528.08 4932.48 2542.32 4938.45 2587.39C4947.96 2659.18 4944.34 2741.3 4944.33 2814.27L4944.19 3209.42L4944.29 3844.56C4944.37 3955.45 4945.05 4067.18 4943.69 4178.11C4943.1 4225.43 4922.88 4262.03 4881.61 4273.18Z",
  "M4069.2 848.935C4483.55 792.892 4865.17 1082.62 4922.5 1496.8C4979.84 1910.99 4691.29 2293.49 4277.28 2352.12C3861.46 2411 3476.91 2120.9 3419.31 1704.9C3361.72 1288.89 3653.01 905.235 4069.2 848.935Z",
];

/** Arij's four-shape mark on its own (decorative). Used by the header logo and Let's talk. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox={LOGO_VIEWBOX.join(" ")} className={className} aria-hidden="true">
      {LOGO_PATHS.map((d) => (
        <path key={d.slice(0, 24)} d={d} />
      ))}
    </svg>
  );
}
