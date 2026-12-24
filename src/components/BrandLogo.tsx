type BrandLogoProps = {
  /** Where the logo should take the visitor. Defaults to the landing page. */
  href?: string;
  /** Use the browser's native hash navigation instead of the client router. */
  native?: boolean;
};

export function BrandLogo(props: BrandLogoProps) {
  return (
    <a
      class="brand"
      href={props.href ?? "/"}
      target={props.native ? "_self" : undefined}
      aria-label="Enjoy English Club 樱教爱教育"
    >
      <svg class="brand-mark" viewBox="0 0 210 140" aria-hidden="true">
        <defs>
          <pattern id="brand-stripe" width="10" height="10" patternUnits="userSpaceOnUse">
            <rect width="10" height="7" fill="#c5963d" />
          </pattern>
        </defs>
        <path
          fill="#cf9f4d"
          d="M0 70 40 2H122L132 20 92 90H56L44 69H80L106 23H52L25 70 52 117H106L146 49 158 70 119 138H40Z"
        />
        <path fill="url(#brand-stripe)" d="M131 2H171L210 70 171 138H130L170 70Z" />
      </svg>
      <span class="brand-copy">
        <span class="brand-name" lang="en">
          enjoy english club
        </span>
        <small class="brand-tagline" lang="zh-CN">
          樱 教 爱 教 育
        </small>
      </span>
    </a>
  );
}
