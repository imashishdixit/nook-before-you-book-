import Image from "next/image";
import urbanCompanyLogo from "../public/urban-company-logo.png";

export function PrototypeBrand() {
  return (
    <span className="prototype-brand">
      <Image
        src={urbanCompanyLogo}
        alt="Urban Company"
        sizes="(max-width: 600px) 124px, 156px"
        loading="eager"
      />
      <small>Independent prototype</small>
    </span>
  );
}
