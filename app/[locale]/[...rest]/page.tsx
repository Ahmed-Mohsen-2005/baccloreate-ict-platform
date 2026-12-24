import { notFound } from "next/navigation";

/** Any address no route matches: show our own not-found page, in the visitor's language. */
export default function Unknown() {
  notFound();
}
