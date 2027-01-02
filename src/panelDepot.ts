export interface PanelDepot {
  /** Move a parked node into a slot. Returns false when the name or slot is unavailable. */
  show(name: string, slot: Element | null | undefined): boolean;
  /** Return a node to the parking container when it is still inside the given slot. */
  hide(name: string, slot?: Element | null): boolean;
  /** Put every node back at its original position and remove the parking container. */
  restore(): void;
  /** Names recorded when the depot was created. */
  names(): string[];
}

interface Entry {
  node: Node;
  parent: Node;
  anchor: Comment;
}

/**
 * Park existing DOM nodes so a docking workspace can place them, then restore them.
 * Nodes stay connected, so existing element lookups and event handlers keep working.
 */
export function createPanelDepot(nodes: Record<string, Node | null | undefined>): PanelDepot {
  const entries = new Map<string, Entry>();
  const list = Object.entries(nodes || {});
  if (!list.length) throw new Error("Panel depot needs at least one node");
  const doc = list[0][1]?.ownerDocument;
  if (!doc) throw new Error("Panel depot nodes must belong to a document");
  const parking = doc.createElement("div");
  parking.hidden = true;
  parking.setAttribute("data-panel-depot", "");

  for (const [name, node] of list) {
    if (!name || !node || !node.parentNode) throw new Error("Panel depot node is unavailable: " + name);
    if (node.ownerDocument !== doc) throw new Error("Panel depot nodes must share one document");
    for (const entry of entries.values()) if (entry.node === node) throw new Error("Panel depot node is repeated: " + name);
    entries.set(name, {node, parent: node.parentNode, anchor: doc.createComment("panel-" + name)});
  }

  const host = list[0][1]!.parentNode!;
  host.insertBefore(parking, list[0][1]!);
  for (const {node, parent, anchor} of entries.values()) {
    parent.insertBefore(anchor, node);
    parking.appendChild(node);
  }

  let live = true;
  const depot: PanelDepot = {
    show(name, slot) {
      const entry = entries.get(name);
      if (!live || !entry || !slot || slot === parking || parking.contains(slot)) return false;
      slot.appendChild(entry.node);
      return true;
    },
    hide(name, slot) {
      const entry = entries.get(name);
      if (!live || !entry) return false;
      if (slot && entry.node.parentNode !== slot) return false;
      if (entry.node.parentNode === parking) return true;
      parking.appendChild(entry.node);
      return true;
    },
    restore() {
      if (!live) return;
      live = false;
      for (const {node, parent, anchor} of entries.values()) {
        if (anchor.parentNode) {
          anchor.parentNode.insertBefore(node, anchor);
          anchor.remove();
        } else if (parent) {
          parent.appendChild(node);
        }
      }
      parking.remove();
    },
    names() {
      return [...entries.keys()];
    },
  };
  return Object.freeze(depot);
}
