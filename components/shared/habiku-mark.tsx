type HabikuMarkProps = {
  size?: number;
  className?: string;
  title?: string;
};

export function HabikuMark({ size = 24, className, title }: HabikuMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
    >
      {title ? <title>{title}</title> : null}
      <path
        d="M20.2 42.2h23.6c1.6 0 2.8 1.4 2.5 3l-1.8 9.4A4.4 4.4 0 0 1 40.2 58H23.8a4.4 4.4 0 0 1-4.3-3.4l-1.8-9.4c-.3-1.6.9-3 2.5-3Z"
        fill="currentColor"
      />
      <path
        d="M17.4 38.4h29.2c1.7 0 3 1.3 3 3v1.2c0 .9-.7 1.6-1.6 1.6H16c-.9 0-1.6-.7-1.6-1.6v-1.2c0-1.7 1.3-3 3-3Z"
        fill="currentColor"
      />
      <path
        d="M29.6 39.6c.3-7.2 1.2-12.6 3.2-17.4.6-1.5 2.6-1.5 3.2.1 2 4.8 2.8 10.2 2.8 17.3h-9.2Z"
        fill="currentColor"
      />
      <path
        d="M31.6 26.8C23.8 28.6 14.2 24.4 10.6 15.8c8.2-2.6 16.6.4 21.4 8.2.8 1.3.6 2.6-.4 2.8Z"
        fill="currentColor"
      />
      <path
        d="M34.2 23.2c4.2-9.2 14.2-15.2 23.8-13.6-1.6 9.4-9.4 16.6-19 18.2-2 .3-4.2-1.2-4.8-4.6Z"
        fill="currentColor"
      />
    </svg>
  );
}
