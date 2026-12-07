"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import "./floating-admin-toolbar.css";

type Point = { x: number; y: number };
type Edge = "left" | "right" | "top" | "bottom";
type Preference = { x: number; y: number; collapsed: boolean; edge?: Edge };

const STORAGE_KEY = "meraj-admin-dock";
const MARGIN = 8;
const SNAP_DISTANCE = 64;

function bounds(element: HTMLElement) {
  const rect = element.getBoundingClientRect();
  return { maxX: Math.max(MARGIN, window.innerWidth - rect.width - MARGIN), maxY: Math.max(MARGIN, window.innerHeight - rect.height - MARGIN) };
}

function clamp(point: Point, element: HTMLElement): Point {
  const { maxX, maxY } = bounds(element);
  return { x: Math.max(MARGIN, Math.min(maxX, point.x)), y: Math.max(MARGIN, Math.min(maxY, point.y)) };
}

function nearestEdge(point: Point, element: HTMLElement): { edge: Edge; distance: number } {
  const { maxX, maxY } = bounds(element);
  return ([{ edge: "left", distance: point.x - MARGIN }, { edge: "right", distance: maxX - point.x }, { edge: "top", distance: point.y - MARGIN }, { edge: "bottom", distance: maxY - point.y }] as const).reduce((best, item) => item.distance < best.distance ? item : best);
}

function alignEdge(point: Point, element: HTMLElement, edge: Edge): Point {
  const bounded = clamp(point, element), { maxX, maxY } = bounds(element);
  if (edge === "left") bounded.x = MARGIN;
  if (edge === "right") bounded.x = maxX;
  if (edge === "top") bounded.y = MARGIN;
  if (edge === "bottom") bounded.y = maxY;
  return bounded;
}

export function FloatingAdminToolbar({ children, interactionActive = false }: { children: ReactNode; interactionActive?: boolean }) {
  const dockRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerId: number; startX: number; startY: number; origin: Point; moved: boolean } | null>(null);
  const positionRef = useRef<Point>({ x: MARGIN, y: 100 });
  const edgeRef = useRef<Edge | undefined>(undefined);
  const [position, setPosition] = useState<Point>({ x: MARGIN, y: 100 });
  const [collapsed, setCollapsed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [ready, setReady] = useState(false);

  function updatePosition(point: Point) { positionRef.current = point; setPosition(point); }
  function persist(point: Point, isCollapsed: boolean, edge?: Edge) {
    const element = dockRef.current;
    if (!element) return;
    const { maxX, maxY } = bounds(element);
    const preference: Preference = { x: maxX > MARGIN ? (point.x - MARGIN) / (maxX - MARGIN) : 0, y: maxY > MARGIN ? (point.y - MARGIN) / (maxY - MARGIN) : 0, collapsed: isCollapsed, edge };
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(preference)); } catch { /* The dock remains usable if storage is unavailable. */ }
  }

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const element = dockRef.current;
      if (!element) return;
      let preference: Preference | undefined;
      try {
        const stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null");
        if (stored && Number.isFinite(stored.x) && Number.isFinite(stored.y) && typeof stored.collapsed === "boolean") preference = stored;
      } catch { /* Start at the default position. */ }
      const { maxX, maxY } = bounds(element);
      const point = preference ? { x: MARGIN + Math.max(0, Math.min(1, preference.x)) * (maxX - MARGIN), y: MARGIN + Math.max(0, Math.min(1, preference.y)) * (maxY - MARGIN) } : { x: maxX, y: Math.min(maxY, 100) };
      const edge = preference && ["left", "right", "top", "bottom"].includes(preference.edge ?? "") ? preference.edge : undefined;
      edgeRef.current = edge;
      updatePosition(edge ? alignEdge(point, element, edge) : clamp(point, element));
      setCollapsed(preference?.collapsed ?? false);
      setReady(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const element = dockRef.current;
    if (!element) return;
    const adjust = () => {
      if (dragRef.current) return;
      const next = edgeRef.current ? alignEdge(positionRef.current, element, edgeRef.current) : clamp(positionRef.current, element);
      updatePosition(next);
    };
    const observer = new ResizeObserver(adjust);
    observer.observe(element);
    window.addEventListener("resize", adjust);
    adjust();
    return () => { observer.disconnect(); window.removeEventListener("resize", adjust); };
  }, [ready, collapsed]);

  function collapse() {
    const element = dockRef.current;
    if (!element) return;
    const edge = nearestEdge(positionRef.current, element).edge;
    edgeRef.current = edge;
    const next = alignEdge(positionRef.current, element, edge);
    updatePosition(next); setCollapsed(true); persist(next, true, edge);
  }

  useEffect(() => {
    if (!ready || collapsed || interactionActive) return;
    const outside = (event: globalThis.PointerEvent) => {
      if (event.target instanceof Element && event.target.closest(".hero-edit-indicator, .selected-work-edit, .featured-story-edit, [role='dialog']")) return;
      if (event.target instanceof Node && !dockRef.current?.contains(event.target) && !dragRef.current) collapse();
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  });

  function expand() {
    const element = dockRef.current;
    if (!element) return;
    setCollapsed(false); persist(positionRef.current, false, edgeRef.current);
  }

  function beginDrag(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || dragRef.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, origin: positionRef.current, moved: false };
    edgeRef.current = undefined;
    setDragging(true);
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current, element = dockRef.current;
    if (!drag || !element || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
    updatePosition(clamp({ x: drag.origin.x + dx, y: drag.origin.y + dy }, element));
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current, element = dockRef.current;
    if (!drag || !element || drag.pointerId !== event.pointerId) return;
    dragRef.current = null; setDragging(false);
    const nearest = nearestEdge(positionRef.current, element);
    const edge = collapsed || nearest.distance <= SNAP_DISTANCE ? nearest.edge : undefined;
    edgeRef.current = edge;
    const next = edge ? alignEdge(positionRef.current, element, edge) : clamp(positionRef.current, element);
    updatePosition(next); persist(next, collapsed, edge);
    if (collapsed && !drag.moved && event.type !== "pointercancel") { setCollapsed(false); persist(next, false, edge); }
  }

  function moveWithKeyboard(event: KeyboardEvent<HTMLButtonElement>) {
    const directions: Record<string, Point> = { ArrowLeft: { x: -24, y: 0 }, ArrowRight: { x: 24, y: 0 }, ArrowUp: { x: 0, y: -24 }, ArrowDown: { x: 0, y: 24 } };
    const direction = directions[event.key], element = dockRef.current;
    if (!direction || !element) return;
    event.preventDefault();
    let next = clamp({ x: positionRef.current.x + direction.x, y: positionRef.current.y + direction.y }, element);
    const edge = collapsed ? nearestEdge(next, element).edge : undefined;
    edgeRef.current = edge;
    if (edge) next = alignEdge(next, element, edge);
    updatePosition(next); persist(next, collapsed, edge);
  }

  return <div ref={dockRef} data-lenis-prevent className={`floating-admin-toolbar${collapsed ? " is-collapsed" : ""}${dragging ? " is-dragging" : ""}`} style={{ transform: `translate3d(${position.x}px, ${position.y}px, 0)`, visibility: ready ? "visible" : "hidden" }} role="region" aria-label="Website editing controls">
    <button className="floating-admin-toolbar__drag" type="button" aria-label={collapsed ? "Open or move editing controls; use arrow keys to reposition" : "Move editing controls; use arrow keys to reposition"} title="Drag to move" onPointerDown={beginDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onKeyDown={moveWithKeyboard} onClick={(event) => { if (event.detail === 0 && collapsed) expand(); }}>⠿</button>
    {collapsed ? <button className="floating-admin-toolbar__expand" type="button" aria-expanded="false" onClick={expand}><span>CMS</span><span className="floating-admin-toolbar__hint">Edit controls</span></button> : <><div className="floating-admin-toolbar__content">{children}</div><button className="floating-admin-toolbar__collapse" type="button" aria-label="Collapse editing controls" aria-expanded="true" onClick={collapse}>−</button></>}
  </div>;
}
