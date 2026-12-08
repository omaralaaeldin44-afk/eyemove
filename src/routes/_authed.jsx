import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { RouteTransition } from "@/components/layout/RouteTransition";

export const Route = createFileRoute("/_authed")({
  ssr: false,
  component: AuthedLayout,
});

function AuthedLayout() {
  return (
    <AppShell>
      <RouteTransition>
        <Outlet />
      </RouteTransition>
    </AppShell>
  );
}