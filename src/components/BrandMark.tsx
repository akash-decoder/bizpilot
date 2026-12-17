import Image from "next/image";

export default function BrandMark() {
  return (
    <Image
      src="/bizpilot-logo.webp"
      alt=""
      width={44}
      height={44}
      className="h-full w-full rounded-[inherit] object-contain"
      unoptimized
    />
  );
}

