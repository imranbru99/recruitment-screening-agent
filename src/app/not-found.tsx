import type { Metadata } from "next";
import { StatusScreen } from "@/components/status-screen";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <StatusScreen
      code="404"
      title="That page is not on the desk."
      body="The link may be old, or the role may have been closed. Head home or sign in and check your applications."
    />
  );
}
