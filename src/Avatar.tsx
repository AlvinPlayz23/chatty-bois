interface AvatarProps {
  name: string;
  color: string;
  size?: number;
}

export function Avatar({ name, color, size = 40 }: AvatarProps) {
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const fontSize = size < 32 ? size * 0.38 : size * 0.36;

  return (
    <div
      className="rounded-full flex items-center justify-center flex-shrink-0 font-semibold select-none"
      style={{
        width: size,
        height: size,
        background: color + "22",
        border: `1.5px solid ${color}44`,
        color: color,
        fontSize,
        fontFamily: "'Syne', sans-serif",
      }}
    >
      {initials}
    </div>
  );
}
