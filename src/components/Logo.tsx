"use client";
import Image from "next/image";

export interface LogoProps {
  width?: number;
  height?: number;
  className?: string;
  priority?: boolean;
}

export default function Logo({ width = 170, height = 40, className, priority }: LogoProps) {
  return (
    <Image
      src="/logo.svg"
      alt="SarvaCart — Powered by Shiv Udyog Samuh"
      width={width}
      height={height}
      className={className}
      priority={priority}
    />
  );
}

export function LogoText() {
  return (
    <span className="flex items-center gap-1">
      <span className="text-[#FF6500] font-extrabold tracking-tight">Sarva</span>
      <span className="text-[#071A36] font-extrabold tracking-tight">Cart</span>
    </span>
  );
}
