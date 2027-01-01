"use client";

import Link, { type LinkProps } from "next/link";
import type { AnchorHTMLAttributes, ReactNode, Ref } from "react";
import { useTransitionRouter } from "./TransitionProvider";

export { useTransitionRouter } from "./TransitionProvider";

type AnchorProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps>;

export type TransitionLinkProps = LinkProps & AnchorProps & { children?: ReactNode; ref?: Ref<HTMLAnchorElement> };

/** Link di Next con la transizione di neve. */
export function TransitionLink({ href, onNavigate, ...rest }: TransitionLinkProps) {
  const navigate = useTransitionRouter();

  return (
    <Link
      href={href}
      // onNavigate scatta solo per i clic semplici: nuove schede e scorciatoie restano al browser.
      onNavigate={(event) => {
        let prevented = false;
        onNavigate?.({
          preventDefault: () => {
            prevented = true;
            event.preventDefault();
          },
        });
        if (prevented || typeof href !== "string") {
          return;
        }
        event.preventDefault();
        navigate(href);
      }}
      {...rest}
    />
  );
}
