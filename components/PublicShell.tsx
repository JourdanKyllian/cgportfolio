"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

interface PublicShellProps {
  readonly children: React.ReactNode;
  readonly footerSettings?: {
    readonly phone: string;
    readonly email: string;
    readonly socialLinks: Record<string, string | null | undefined>;
  };
}

export function PublicShell({ children, footerSettings }: PublicShellProps) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  const [prevPath, setPrevPath] = useState(pathname);
  const [transitionId, setTransitionId] = useState(0);

  if (pathname !== prevPath) {
    setPrevPath(pathname);
    setTransitionId((n) => n + 1);
  }

  if (isAdmin) {
    return <div className="cg-admin-scope contents">{children}</div>;
  }

  return (
    <>
      <Header />
      <main
        key={pathname}
        className={transitionId > 0 ? "animate-page-enter flex-1" : "flex-1"}
      >
        {children}
      </main>
      <Footer
        phone={footerSettings?.phone}
        email={footerSettings?.email}
        socialLinks={footerSettings?.socialLinks}
      />
    </>
  );
}
