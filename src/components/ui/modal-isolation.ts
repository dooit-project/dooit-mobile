/** Shared leases keep overlapping modal cleanups from restoring another owner's inert state. */
const leases = new WeakMap<HTMLElement, { original: boolean; owners: number }>();

export function acquireInertElements(elements: Iterable<HTMLElement>): () => void {
  const owned = [...new Set(elements)];
  for (const element of owned) {
    const lease = leases.get(element) ?? { original: element.inert, owners: 0 };
    lease.owners += 1;
    leases.set(element, lease);
    element.inert = true;
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    for (const element of owned) {
      const lease = leases.get(element)!;
      lease.owners -= 1;
      if (lease.owners === 0) {
        element.inert = lease.original;
        leases.delete(element);
      }
    }
  };
}

export function isolateModal(dialog: HTMLElement): () => void {
  const siblings: HTMLElement[] = [];
  for (let node: HTMLElement | null = dialog; node?.parentElement; node = node.parentElement) {
    for (const child of node.parentElement.children) {
      if (child !== node && child instanceof HTMLElement) siblings.push(child);
    }
  }
  return acquireInertElements(siblings);
}
