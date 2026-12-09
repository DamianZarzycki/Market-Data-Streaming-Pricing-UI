import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "./mockups.css";
import { LIVE_LONG_ID, STRATEGIES, WARMING_UP_ID, type Strategy } from "./data";
import { MockShell } from "./MockShell";
import { StrategiesWorkspace } from "./StrategiesWorkspace";
import { SelectedStrategyDrawer, ServiceInfoDrawer } from "./StrategyDrawers";
import { CreateStrategyModal, EditStrategyModal, ReplayModal } from "./StrategyModals";

function byId(strategyId: string): Strategy {
  const strategy = STRATEGIES.find((item) => item.strategy_id === strategyId);
  if (!strategy) throw new Error(`Unknown mock strategy ${strategyId}`);
  return strategy;
}

const liveLong = byId(LIVE_LONG_ID);
const warmingUp = byId(WARMING_UP_ID);

function selectedPage(strategy: Strategy, overlay?: ReactNode) {
  return (
    <MockShell overlay={overlay}>
      <StrategiesWorkspace
        selectedId={strategy.strategy_id}
        drawer={<SelectedStrategyDrawer strategy={strategy} />}
      />
    </MockShell>
  );
}

const FRAMES: Record<string, { name: string; render: () => ReactNode }> = {
  "full-page": {
    name: "Strategies — Full Page",
    render: () => selectedPage(liveLong),
  },
  "no-selection": {
    name: "Strategies — No Selection",
    render: () => (
      <MockShell>
        <StrategiesWorkspace selectedId={null} drawer={<ServiceInfoDrawer />} />
      </MockShell>
    ),
  },
  "warming-up": {
    name: "Strategies — Warming Up",
    render: () => selectedPage(warmingUp),
  },
  "modal-create": {
    name: "Strategies — Modal: Create",
    render: () => (
      <MockShell overlay={<CreateStrategyModal />}>
        <StrategiesWorkspace selectedId={null} drawer={<ServiceInfoDrawer />} />
      </MockShell>
    ),
  },
  "modal-edit-locked": {
    name: "Strategies — Modal: Edit (LIVE LONG)",
    render: () => selectedPage(liveLong, <EditStrategyModal strategy={liveLong} />),
  },
  "modal-replay": {
    name: "Strategies — Modal: Replay",
    render: () => selectedPage(liveLong, <ReplayModal strategy={liveLong} />),
  },
};

function FrameIndex() {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-3 p-8">
      <h1 className="text-lg font-semibold">Strategies wireframes</h1>
      <p className="text-sm text-text-muted">
        Each link renders one 1440×900 frame for capture into Figma.
      </p>
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
        {Object.entries(FRAMES).map(([key, frame]) => (
          <li key={key}>
            <a className="text-accent hover:underline" href={`?frame=${key}`}>
              {frame.name}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

const frameKey = new URLSearchParams(window.location.search).get("frame");
const frame = frameKey ? FRAMES[frameKey] : undefined;

if (frame) {
  document.title = frame.name;
  document.documentElement.classList.add("frame-page");
}

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Root element #root not found");

createRoot(rootElement).render(frame ? frame.render() : <FrameIndex />);
