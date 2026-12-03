import { site } from "@/config/site";

export function DemoNotice() {
  return (
    <div className="bg-ink text-tile">
      <p className="container-page flex min-h-8 items-center justify-between gap-4 py-1.5 text-[0.75rem]">
        <span>
          <span className="sm:hidden">{site.demo.noticeShort}</span>
          <span className="hidden sm:inline">{site.demo.notice}</span>
        </span>
        <span className="hidden shrink-0 text-muted-inverse lg:inline">{site.location.city}</span>
      </p>
    </div>
  );
}
