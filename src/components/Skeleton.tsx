"use client";

export function Skeleton({ className = "", ...props }: { className?: string; [key: string]: any }) {
  return (
    <div
      className={`animate-pulse bg-slate-200 rounded-md ${className}`}
      {...props}
    />
  );
}

export default Skeleton;
