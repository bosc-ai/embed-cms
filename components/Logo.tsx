export default function Logo({
  size = 28,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      className={className}
      role="img"
      aria-label="EmbedCMS"
    >
      <circle cx="256" cy="256" r="244" fill="#22a45d" stroke="#ffffff" strokeWidth="12" />
      <g fill="none" stroke="#ffffff" strokeLinecap="round" strokeLinejoin="round">
        <g strokeWidth="36">
          <polyline points="208,192 140,256 208,320" />
          <polyline points="304,192 372,256 304,320" />
          <line x1="232" y1="340" x2="280" y2="172" />
        </g>
        <g strokeWidth="18">
          <line x1="96" y1="222" x2="124" y2="222" />
          <line x1="72" y1="256" x2="124" y2="256" />
          <line x1="96" y1="290" x2="124" y2="290" />
          <line x1="388" y1="222" x2="416" y2="222" />
          <line x1="388" y1="256" x2="440" y2="256" />
          <line x1="388" y1="290" x2="416" y2="290" />
        </g>
      </g>
    </svg>
  );
}
