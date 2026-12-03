import { site } from "@/config/site";

export function DemoNotice() {
  return (
    <div className="bg-ink text-ivory">
      <p className="container-taller flex min-h-8 items-center justify-between gap-4 py-1.5 font-mono text-[0.6875rem] tracking-[0.03em]">
        <span>
          <span className="sm:hidden">{site.demo.noticeShort}</span>
          <span className="hidden sm:inline">{site.demo.notice}</span>
        </span>
        <span className="hidden shrink-0 text-ivory/70 lg:inline">{site.location.city}</span>
      </p>
    </div>
  );
}
