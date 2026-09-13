import { brandLogos } from "@/lib/brandAssets";
import { cn } from "@/lib/utils";

type BrandWordmarkProps = {
  className?: string;
  imageClassName?: string;
  alt?: string;
};

export function BrandWordmark({
  className,
  imageClassName,
  alt = "شعار أجزخانة",
}: BrandWordmarkProps) {
  return (
    <picture className={cn("site-logo-wrap", className)}>
      <img
        src={brandLogos.wordmarkLight}
        alt={alt}
        className={cn("site-logo logo-light object-contain object-right", imageClassName)}
      />
      <img
        src={brandLogos.wordmarkDark}
        alt=""
        className={cn("site-logo logo-dark hidden object-contain object-right", imageClassName)}
      />
    </picture>
  );
}
