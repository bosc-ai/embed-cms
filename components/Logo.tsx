export default function Logo({
  size = 28,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <img
      src="/logo.png"
      width={size}
      height={size}
      className={`${className} rounded-full`}
      alt="EmbedCMS"
    />
  );
}
